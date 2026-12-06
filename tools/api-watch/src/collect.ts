import { mkdir } from 'node:fs/promises';
import {
  array,
  initialize,
  load,
  mapLimit,
  object,
  output,
  request,
  run,
  save,
  statePath,
  text,
  work,
} from './io';
import { evidenceId, evidenceUrl, sha, sources, state } from './model';
import type { Evidence, Snapshot } from './model';

type Source = (typeof sources)[number];

export function fragments(
  source: string,
  from: string,
  to: string,
  path: string,
  content: string
): Evidence[] {
  const parts: Evidence[] = [];
  for (let offset = 0; offset < content.length; offset += 12_000) {
    const part = content.slice(offset, offset + 12_000);
    parts.push({
      content: part,
      from,
      id: evidenceId(source, path, part, offset / 12_000),
      part: offset / 12_000,
      path,
      source,
      to,
      url: evidenceUrl(
        source,
        content.includes('deleted file mode') ? from : to,
        path
      ),
    });
  }
  return parts;
}

export function specDiff(before: unknown, after: unknown) {
  const changes: string[] = [];
  const visit = (left: unknown, right: unknown, path: string[]) => {
    if (JSON.stringify(left) === JSON.stringify(right)) {
      return;
    }
    if (
      left &&
      right &&
      typeof left === 'object' &&
      typeof right === 'object' &&
      !Array.isArray(left) &&
      !Array.isArray(right)
    ) {
      for (const key of new Set([
        ...Object.keys(left),
        ...Object.keys(right),
      ])) {
        visit(object(left)[key], object(right)[key], [...path, key]);
      }
    } else {
      changes.push(
        JSON.stringify({ after: right ?? null, before: left ?? null, path })
      );
    }
  };
  visit(object(before), object(after), []);
  return changes.join('\n');
}

export function previewExtras(stable: unknown, diff: string) {
  const stablePaths = new Set(Object.keys(object(object(stable).paths ?? {})));
  const stableSchemas = new Set(
    Object.keys(object(object(object(stable).components ?? {}).schemas ?? {}))
  );
  return diff
    .split('\n')
    .filter(Boolean)
    .filter((line) => {
      const entry = object(JSON.parse(line) as unknown);
      const path = array(entry.path).map(String);
      if (path[0] === 'paths') {
        return !stablePaths.has(path[1]);
      }
      if (path[0] === 'components') {
        return path[1] === 'schemas' && !stableSchemas.has(path[2]);
      }
      return true;
    })
    .join('\n');
}

async function releases(
  source: Source,
  since: string,
  to: string,
  page = 1
): Promise<Evidence[]> {
  const batch = array(
    await request(
      `https://api.github.com/repos/${source.repo}/releases?per_page=100&page=${page}`
    )
  ).map(object);
  const recent = batch.filter(
    (item) =>
      !item.draft &&
      typeof item.published_at === 'string' &&
      item.published_at >= since
  );
  const evidence = recent.flatMap((item) =>
    fragments(
      source.key,
      to,
      to,
      `@release/${text(item.tag_name)}`,
      JSON.stringify({
        body: item.body,
        release: text(item.tag_name),
        url: text(item.html_url),
      })
    )
  );
  // Fetch every page: publication order need not match tag creation order.
  return batch.length === 100
    ? [...evidence, ...(await releases(source, since, to, page + 1))]
    : evidence;
}

async function collectSource(
  source: Source,
  checkpoint: string | undefined,
  since: string
) {
  const remote = `https://github.com/${source.repo}.git`;
  const listing = await run([
    'git',
    'ls-remote',
    remote,
    `refs/heads/${source.branch}`,
  ]);
  const [headValue] = listing.split(/\s+/u);
  const head = sha(headValue);
  let base = checkpoint;
  if (!base) {
    const older = array(
      await request(
        `https://api.github.com/repos/${source.repo}/commits?sha=${source.branch}&until=${encodeURIComponent(since)}&per_page=1`
      )
    );
    base = older.length ? sha(object(older[0]).sha) : undefined;
  }
  const directory = `${work}/repos/${source.key}`;
  await mkdir(directory, { recursive: true });
  await run(['git', 'init', '--quiet', directory]);
  await run(['git', 'config', 'remote.origin.url', remote], directory);
  await run(['git', 'config', 'remote.origin.promisor', 'true'], directory);
  await run(
    [
      'git',
      'fetch',
      '--quiet',
      '--filter=blob:none',
      '--no-tags',
      '--depth=1',
      'origin',
      ...new Set([head, ...(base ? [base] : [])]),
    ],
    directory
  );
  base ??= await run(
    ['git', 'hash-object', '-w', '-t', 'tree', '/dev/null'],
    directory
  );
  const from = sha(base);
  const changedNames = await run(
    ['git', 'diff', '--name-status', '-M', from, head],
    directory
  );
  const paths = changedNames
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t').at(-1) ?? '')
    .filter((path) => source.prefix.test(path));
  const changed = await mapLimit(paths, 8, async (path) => {
    let content = await run(
      [
        'git',
        'diff',
        '--no-ext-diff',
        '--no-textconv',
        '--unified=5',
        from,
        head,
        '--',
        path,
      ],
      directory
    );
    if (
      source.key === 'spec' &&
      !content.includes('deleted file') &&
      !content.includes('new file')
    ) {
      const [before, after] = await Promise.all([
        run(['git', 'show', `${from}:${path}`], directory),
        run(['git', 'show', `${head}:${path}`], directory),
      ]);
      content = specDiff(JSON.parse(before), JSON.parse(after));
      if (path.endsWith('_preview.json')) {
        const stableAfter = JSON.parse(
          await run(['git', 'show', `${head}:specs/openapi.json`], directory)
        ) as unknown;
        content = previewExtras(stableAfter, content);
      }
    }
    return fragments(source.key, from, head, path, content);
  });
  const releaseEvidence = ['types', 'upstream'].includes(source.key)
    ? await releases(source, since, head)
    : [];
  return {
    evidence: [...changed.flat(), ...releaseEvidence],
    head,
    key: source.key,
  };
}

export async function collect() {
  await initialize();
  const started = new Date().toISOString();
  const previous = state(await load(statePath));
  // Git parses relative cutoffs; dates below are UTC wire serialization only.
  const cutoff = await run([
    'git',
    'rev-parse',
    `--since=${process.env.SINCE || '30.days.ago'}`,
  ]);
  const bootstrap = new Date(Number(cutoff.split('=')[1]) * 1000).toISOString();
  const since = process.env.SINCE
    ? bootstrap
    : (previous.scannedAt ?? bootstrap);
  const results = await Promise.all(
    sources.map((source) =>
      collectSource(
        source,
        process.env.SINCE ? undefined : previous.sources[source.key],
        since
      )
    )
  );
  const incidentData = object(
    await request('https://discordstatus.com/api/v2/incidents.json')
  );
  const incidents = array(incidentData.incidents)
    .map(object)
    .filter((item) => text(item.updated_at) >= since);
  const evidence = [
    ...new Map(
      results.flatMap((item) => item.evidence).map((item) => [item.id, item])
    ).values(),
  ];
  const input: Snapshot = {
    base: sha(await run(['git', 'rev-parse', 'HEAD'])),
    evidence,
    incidents,
    next: {
      scannedAt: started,
      sources: Object.fromEntries(results.map((item) => [item.key, item.head])),
      version: 1,
    },
    previous,
    version: 1,
  };
  await save(`${work}/snapshot.json`, input);
  await output('has_changes', evidence.length > 0 ? 'true' : 'false');
  if (!evidence.length) {
    await save(`${work}/report.json`, { changes: [], ignored: [] });
  }
  console.log(
    `Collected ${evidence.length} complete evidence fragments across ${sources.length} sources; ${incidents.length} incidents are context only.`
  );
}
