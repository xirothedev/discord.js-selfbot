import { assertEvidenceBudget } from './budget';
import { array, hash, object, strings, text } from './io';

export const sources = [
  {
    branch: 'main',
    key: 'docs',
    prefix: /^(?:developers|docs)\/.*\.(?:md|mdx|json)$/u,
    repo: 'discord/discord-api-docs',
    unofficial: false,
  },
  {
    branch: 'main',
    key: 'spec',
    prefix: /^specs\/openapi(?:_preview)?\.json$/u,
    repo: 'discord/discord-api-spec',
    unofficial: false,
  },
  {
    branch: 'master',
    key: 'food',
    prefix: /^pages\/.*\.mdx?$/u,
    repo: 'discord-userdoccers/discord-userdoccers',
    unofficial: true,
  },
  {
    branch: 'main',
    key: 'types',
    prefix: /^(?:rest|gateway|payloads|rpc|voice)\/.*\.ts$|^CHANGELOG\.md$/u,
    repo: 'discordjs/discord-api-types',
    unofficial: false,
  },
  {
    branch: 'main',
    key: 'upstream',
    prefix: /^packages\/[^/]+\/CHANGELOG\.md$/u,
    repo: 'discordjs/discord.js',
    unofficial: false,
  },
];

export interface State {
  version: 1;
  sources: Record<string, string>;
  scannedAt: string | null;
}
export interface Evidence {
  part: number;
  id: string;
  source: string;
  from: string;
  to: string;
  path: string;
  url: string;
  content: string;
}
export interface Snapshot {
  version: 1;
  base: string;
  previous: State;
  next: State;
  evidence: Evidence[];
  incidents: unknown[];
}
export interface Change {
  identity: string;
  title: string;
  impact: 'breaking' | 'support' | 'informational';
  audience: 'user' | 'shared' | 'bot';
  surface: 'rest' | 'gateway' | 'client';
  summary: string;
  evidence: string[];
  targets: string[];
  work: string[];
  excluded: string[];
  acceptance: string[];
  ready: boolean;
  reason: string;
}
export interface Report {
  changes: Change[];
  ignored: { evidence: string[]; reason: string }[];
}

export function sha(value: unknown) {
  const result = text(value);
  if (!/^[a-f0-9]{40}$/u.test(result)) {
    throw new Error('Expected a full commit SHA');
  }
  return result;
}

export function state(input: unknown): State {
  const data = object(input);
  if (data.version !== 1) {
    throw new Error('Unsupported checkpoint version');
  }
  const checkpoints = Object.fromEntries(
    Object.entries(object(data.sources)).map(([key, value]) => {
      if (!sources.some((source) => source.key === key)) {
        throw new Error(`Unknown source: ${key}`);
      }
      return [key, sha(value)];
    })
  );
  if (
    data.scannedAt !== null &&
    (typeof data.scannedAt !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/u.test(data.scannedAt))
  ) {
    throw new Error('Invalid checkpoint date');
  }
  return { scannedAt: data.scannedAt, sources: checkpoints, version: 1 };
}

export function evidenceId(
  source: string,
  path: string,
  content: string,
  part = 0
) {
  return hash(`${source}\n${path}\n${part}\n${content}`);
}

export function evidenceUrl(source: string, commit: string, path: string) {
  const config = sources.find((item) => item.key === source);
  if (!config) {
    throw new Error('Unknown evidence source');
  }
  if (path.startsWith('@release/')) {
    return `https://github.com/${config.repo}/releases/tag/${encodeURIComponent(path.slice(9))}`;
  }
  return `https://github.com/${config.repo}/blob/${sha(commit)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

export function snapshot(input: unknown): Snapshot {
  const data = object(input);
  if (data.version !== 1) {
    throw new Error('Unsupported snapshot');
  }
  const evidence = array(data.evidence).map((value) => {
    const item = object(value);
    const source = text(item.source);
    const path = text(item.path);
    const content = text(item.content);
    const to = sha(item.to);
    const from = sha(item.from);
    if (path.includes('..') || path.startsWith('/')) {
      throw new Error('Unsafe evidence path');
    }
    const part = Number(item.part);
    if (!Number.isSafeInteger(part) || part < 0) {
      throw new Error('Invalid evidence fragment index');
    }
    const id = evidenceId(source, path, content, part);
    if (
      item.id !== id ||
      ![
        evidenceUrl(source, to, path),
        evidenceUrl(source, from, path),
      ].includes(text(item.url))
    ) {
      throw new Error('Invalid evidence provenance');
    }
    return { content, from, id, part, path, source, to, url: text(item.url) };
  });
  return {
    base: sha(data.base),
    evidence,
    incidents: array(data.incidents),
    next: state(data.next),
    previous: state(data.previous),
    version: 1,
  };
}

export function allowedPath(path: string) {
  const parts = path.split('/');
  const blocked = parts.some(
    (part) =>
      part.startsWith('.env') ||
      part === 'AGENTS.md' ||
      part.startsWith('tsconfig') ||
      part === 'bunfig.toml' ||
      part === '..' ||
      part === '.git'
  );
  if (blocked || path.startsWith('/')) {
    return false;
  }
  if (path.endsWith('package.json')) {
    return [
      'package.json',
      'packages/discord-ts-selfbot/package.json',
      'packages/test-harness/package.json',
    ].includes(path);
  }
  if (path.startsWith('apps/docs/scripts/agent/')) {
    return path === 'apps/docs/scripts/agent/api.json';
  }
  if (path.startsWith('.changeset/')) {
    return /^\.changeset\/[a-z0-9-]+\.md$/u.test(path);
  }
  return (
    /^(?:packages\/(?:discord-ts-selfbot|test-harness)\/|apps\/(?:docs\/(?:content|scripts\/agent)|examples-js|examples-ts)\/|\.changeset\/)[\w./-]+$/u.test(
      path
    ) || path === 'bun.lock'
  );
}

function change(value: unknown): Change {
  const item = object(value);
  const identity = text(item.identity);
  const impact = text(item.impact);
  const audience = text(item.audience);
  const surface = text(item.surface);
  if (!/^[a-z0-9][a-z0-9:._/-]{4,180}$/u.test(identity)) {
    throw new Error('Invalid semantic identity');
  }
  if (
    impact !== 'breaking' &&
    impact !== 'support' &&
    impact !== 'informational'
  ) {
    throw new Error('Invalid impact');
  }
  if (audience !== 'user' && audience !== 'shared' && audience !== 'bot') {
    throw new Error('Invalid audience');
  }
  if (surface !== 'rest' && surface !== 'gateway' && surface !== 'client') {
    throw new Error('Invalid surface');
  }
  if (typeof item.ready !== 'boolean') {
    throw new TypeError('Missing readiness');
  }
  const targets = strings(item.targets);
  if (targets.some((path) => !allowedPath(path))) {
    throw new Error('Target outside implementation scope');
  }
  const result: Change = {
    acceptance: strings(item.acceptance),
    audience,
    evidence: strings(item.evidence),
    excluded: strings(item.excluded),
    identity,
    impact,
    ready: item.ready,
    reason: text(item.reason),
    summary: text(item.summary),
    surface,
    targets,
    title: text(item.title),
    work: strings(item.work),
  };
  if (
    result.title.length > 180 ||
    result.summary.length > 12_000 ||
    result.evidence.length === 0
  ) {
    throw new Error('Invalid change size or evidence');
  }
  if (
    result.ready &&
    [targets, result.work, result.excluded, result.acceptance].some(
      (items) => items.length === 0
    )
  ) {
    throw new Error('Ready change lacks an implementation contract');
  }
  return result;
}

export function report(raw: unknown, input: Snapshot): Report {
  const data = object(raw);
  const changes = array(data.changes).map(change);
  const ignored = array(data.ignored).map((value) => {
    const item = object(value);
    return { evidence: strings(item.evidence), reason: text(item.reason) };
  });
  const ids = new Set(input.evidence.map((item) => item.id));
  const covered = new Set(
    [...changes, ...ignored].flatMap((item) => item.evidence)
  );
  if (
    [...covered].some((id) => !ids.has(id)) ||
    [...ids].some((id) => !covered.has(id))
  ) {
    throw new Error('Report omits evidence or cites unknown evidence');
  }
  assertEvidenceBudget(changes, ignored, input);

  if (new Set(changes.map((item) => item.identity)).size !== changes.length) {
    throw new Error('Duplicate API change identity');
  }
  return { changes, ignored };
}
