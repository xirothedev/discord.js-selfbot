import {
  api,
  array,
  load,
  object,
  output,
  pages,
  repository,
  save,
  statePath,
  summary,
  text,
  work,
} from './io';
import {
  actionable,
  deduplicate,
  fingerprint,
  issueBody,
  labels,
  plan,
  readContract,
} from './issues';
import { report, sha, snapshot, state } from './model';

export async function issue(number: number) {
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new Error('Invalid issue number');
  }
  const result = object(await api(`issues/${number}`));
  if (
    result.pull_request ||
    result.state !== 'open' ||
    object(result.user).login !== 'github-actions[bot]'
  ) {
    throw new Error(
      'Expected an open API watch issue created by GitHub Actions'
    );
  }
  const contract = readContract(text(result.body));
  const input = snapshot({
    base: contract.base,
    evidence: contract.evidence,
    incidents: [],
    next: { scannedAt: null, sources: {}, version: 1 },
    previous: { scannedAt: null, sources: {}, version: 1 },
    version: 1,
  });
  const { changes } = report(
    { changes: [contract.change], ignored: [] },
    input
  );
  const [parsed] = changes;
  if (
    !parsed ||
    !actionable(parsed) ||
    !parsed.ready ||
    !text(result.body).includes(
      `<!-- discord-api-watch:v1:${fingerprint(parsed)} -->`
    )
  ) {
    throw new Error('Issue does not contain a complete, actionable contract');
  }
  return {
    base: input.base,
    body: text(result.body),
    change: parsed,
    title: text(result.title),
  };
}

export async function openPr(number: number) {
  const [owner] = repository().split('/');
  const pulls = array(
    await api(
      `pulls?state=open&head=${owner}:agent/issue-${number}-discord-api`
    )
  );
  return pulls.length ? object(pulls[0]) : undefined;
}

async function ensureLabels(names: string[]) {
  const currentLabels = await pages('labels');
  const present = new Set(currentLabels.map((item) => text(item.name)));
  await Promise.all(
    names
      .filter((name) => !present.has(name))
      .map((name) =>
        api('labels', 'POST', {
          color: name.endsWith('breaking') ? 'b60205' : '1d76db',
          description: 'Discord API watch automation',
          name,
        })
      )
  );
}

async function checkpoint(next: unknown, previous: unknown) {
  const current = object(await api(`contents/${statePath}?ref=main`));
  const old = state(
    JSON.parse(
      Buffer.from(
        text(current.content).replaceAll('\n', ''),
        'base64'
      ).toString()
    )
  );
  if (JSON.stringify(old) !== JSON.stringify(previous)) {
    throw new Error(
      'Checkpoint changed during scan; rerun safely instead of overwriting it'
    );
  }
  await api(`contents/${statePath}`, 'PUT', {
    branch: 'main',
    content: Buffer.from(`${JSON.stringify(next, null, 2)}\n`).toString(
      'base64'
    ),
    message: 'chore(api-watch): advance source checkpoints [skip ci]',
    sha: text(current.sha),
  });
}

export async function publishScan(dryRun: boolean) {
  const input = snapshot(await load(`${work}/snapshot.json`));
  const result = report(await load(`${work}/report.json`), input);
  const allIssues = await pages('issues?state=all');
  const existing = allIssues
    .filter((item) => object(item.user).login === 'github-actions[bot]')
    .map((item) => ({
      body: typeof item.body === 'string' ? item.body : '',
    }));
  const selected = plan(deduplicate(result.changes, existing));
  const drafts = selected.map(({ change, automatic }) => ({
    automatic,
    body: issueBody(change, input),
    labels: labels(change, automatic),
    title: `[Discord API/${change.impact}] ${change.title}`,
  }));
  await save(`${work}/planned-issues.json`, drafts);
  await summary(
    `API watch: ${input.evidence.length} evidence fragments; ${drafts.length} new issues; ${drafts.filter((item) => item.automatic).length} automatic implementations; ${result.changes.filter((item) => !actionable(item)).length + result.ignored.length} informational groups; ${input.incidents.length} status incidents (context only).`
  );
  if (dryRun) {
    await output('issues', []);
    return;
  }
  await ensureLabels([...new Set(drafts.flatMap((item) => item.labels))]);
  // Sequential creation keeps API abuse limits low and makes interrupted scans replayable.
  const created: number[] = [];
  for await (const draft of drafts) {
    const published = object(
      await api('issues', 'POST', {
        body: draft.body,
        labels: draft.labels,
        title: draft.title,
      })
    );
    if (draft.automatic) {
      created.push(Number(published.number));
    }
  }
  await checkpoint(input.next, input.previous);
  // Include fully published, unclaimed issues from an interrupted prior scan.
  const queued = await pages('issues?state=open&labels=ready-for-agent');
  const pending = queued
    .filter(
      (item) =>
        object(item.user).login === 'github-actions[bot]' &&
        typeof item.body === 'string' &&
        item.body.includes('<!-- discord-api-watch:v1:')
    )
    .map((item) => Number(item.number));
  const candidates = [...new Set([...created, ...pending])];
  const checked = await Promise.all(
    candidates.map(async (number) =>
      (await openPr(number)) ? undefined : number
    )
  );
  const available = checked
    .filter((number): number is number => number !== undefined)
    .slice(0, 10);
  await output('issues', available);
}

export async function retry(number: number, dryRun: boolean) {
  await issue(number);
  await output('issues', dryRun || (await openPr(number)) ? [] : [number]);
}

export async function comment(number: number, message: string) {
  const marker = '<!-- discord-api-watch-result -->';
  const comments = await pages(`issues/${number}/comments`);
  const existing = comments.find(
    (item) =>
      object(item.user).login === 'github-actions[bot]' &&
      typeof item.body === 'string' &&
      item.body.includes(marker)
  );
  const body = `${marker}\n${message}`;
  await api(
    existing ? `issues/comments/${existing.id}` : `issues/${number}/comments`,
    existing ? 'PATCH' : 'POST',
    { body }
  );
}

export async function outcome(
  number: number,
  passed: boolean,
  commit?: string
) {
  await issue(number);
  const runUrl = `https://github.com/${repository()}/actions/runs/${text(process.env.GITHUB_RUN_ID)}`;
  if (!passed) {
    await ensureLabels(['ready-for-human']);
    await api(`issues/${number}`, 'PATCH', {
      labels: [
        ...array(object(await api(`issues/${number}`)).labels)
          .map((value) => text(object(value).name))
          .filter((name) => name !== 'ready-for-agent'),
        'ready-for-human',
      ],
    });
    await comment(
      number,
      `Implementation or a required gate failed. No PR was opened.\n\n[Full gate logs](${runUrl}). Candidate branch, when created: \`agent/issue-${number}-discord-api\`. Retry this issue with workflow_dispatch after reviewing the failure.`
    );
    return;
  }
  const candidate = sha(commit);
  const branch = `agent/issue-${number}-discord-api`;
  const current = object(await api(`git/ref/heads/${branch}`));
  if (object(current.object).sha !== candidate) {
    throw new Error('Candidate branch moved after verification');
  }
  const details = await issue(number);
  const existing = await openPr(number);
  const pr =
    existing ??
    object(
      await api('pulls', 'POST', {
        base: 'main',
        body: `Closes #${number}\n\n${details.change.summary}\n\nAll reusable CI gates passed uncached on commit ${candidate}. [Verification logs](${runUrl}).\n\nEvidence and expected behavior are recorded in the issue. Harness tests validate that documented contract; live Discord verification is not claimed.\n\n<!-- discord-api-watch-pr:${number} -->`,
        draft: false,
        head: branch,
        title: `${details.change.impact === 'breaking' ? 'fix' : 'feat'}(api): ${details.change.title}`,
      })
    );
  await comment(
    number,
    `Ready for review: ${text(pr.html_url)}\n\nAll required gates passed on ${candidate}. [Verification logs](${runUrl}). Merge and release require a maintainer.`
  );
}
