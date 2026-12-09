import { hash, text } from './io';
import { sources } from './model';
import type { Change, Evidence, Snapshot } from './model';

export const fingerprint = (change: Change) => hash(change.identity);
export const marker = (change: Change) =>
  `<!-- discord-api-watch:v1:${fingerprint(change)} -->`;
export const evidenceMarker = (id: string) =>
  `<!-- discord-api-evidence:${id} -->`;
export const actionable = (change: Change) =>
  change.impact !== 'informational' && change.audience !== 'bot';
const safe = (value: string) => value.replaceAll('<!--', '&lt;!--');
const list = (items: string[]) =>
  items.map((value) => `- ${safe(value)}`).join('\n');

export function deduplicate(changes: Change[], existing: { body: string }[]) {
  const covered = existing.map((issue) => issue.body).join('\n');
  return changes.filter((change) => !covered.includes(marker(change)));
}

export function plan(changes: Change[], limit = 10) {
  if (!Number.isInteger(limit) || limit < 0 || limit > 10) {
    throw new Error('Implementation limit must be 0..10');
  }
  const sorted = changes
    .filter(actionable)
    .toSorted(
      (left, right) =>
        Number(right.impact === 'breaking') -
          Number(left.impact === 'breaking') ||
        left.identity.localeCompare(right.identity)
    );
  let selected = 0;
  return sorted.map((change) => ({
    automatic: change.ready && selected++ < limit,
    change,
  }));
}

export function labels(change: Change, automatic: boolean) {
  return [
    `api-change:${change.impact}`,
    `api-surface:${change.surface}`,
    automatic ? 'ready-for-agent' : 'needs-triage',
  ];
}

export function issueBody(change: Change, input: Snapshot) {
  const evidence = change.evidence.map((id) => {
    const item = input.evidence.find((candidate) => candidate.id === id);
    if (!item) {
      throw new Error('Missing issue evidence');
    }
    return item;
  });
  const unofficial = evidence.some(
    (item) => sources.find((source) => source.key === item.source)?.unofficial
  );
  const contract = JSON.stringify({
    base: input.base,
    change,
    evidence,
  }).replaceAll('<', String.raw`\u003c`);
  const body = `${marker(change)}
${change.evidence.map(evidenceMarker).join('\n')}

## API change
${safe(change.summary)}

Impact: **${change.impact}**. Audience: **${change.audience}**. Surface: **${change.surface}**.

## Sources
${evidence.map((item) => `- [${item.source}: ${item.path}](${item.url}) — ${item.from} → ${item.to}`).join('\n')}
${unofficial ? '\n**Unofficial evidence:** Discord Userdoccers describes a reverse-engineered contract. Harness fixtures test our implementation against that contract; they do not verify live Discord behavior.\n' : ''}

## Affected library surface
${list(change.targets)}

## Proposed work
${list(change.work)}

## Out of scope
${list(change.excluded)}

## Acceptance criteria
${list(change.acceptance)}
- Add a focused REST/Gateway harness regression test for changed behavior.
- All jobs in the reusable CI workflow must pass on the exact candidate commit, with cache bypassed.
- Update agent docs for public API changes and add a changeset for user-visible changes.
- Open one ready-for-review PR with Closes #<this issue>; merge and release remain manual.

## Readiness
${safe(change.reason)}

<!-- discord-api-watch-data
${contract}
-->`;
  if (body.length > 62_000) {
    throw new Error(
      'Issue exceeds safe body size; split the API change before publication'
    );
  }
  return body;
}

export function readContract(body: string) {
  const startMarker = '<!-- discord-api-watch-data\n';
  const start = body.lastIndexOf(startMarker);
  if (start === -1 || !body.endsWith('\n-->')) {
    throw new Error('Issue is not an API watch issue');
  }
  return JSON.parse(text(body.slice(start + startMarker.length, -4))) as {
    change: Change;
    base: string;
    evidence: Evidence[];
  };
}
