import { fragments } from '../src/collect';
import type { Change, Snapshot } from '../src/model';

export const before = '1'.repeat(40);
export const after = '2'.repeat(40);
export const change: Change = {
  acceptance: ['Assert actor mapping with a Gateway fixture.'],
  audience: 'shared',
  evidence: [],
  excluded: ['Unrelated event changes.'],
  identity: 'gateway:message-create:actor-added',
  impact: 'support',
  ready: true,
  reason: 'Explicit source contract and isolated mapping.',
  summary: 'MESSAGE_CREATE gains an actor field.',
  surface: 'gateway',
  targets: ['packages/discord-ts-selfbot/src/structures/Message.ts'],
  title: 'Support message actor',
  work: ['Map the actor field.'],
};

export function fixture(source = 'docs') {
  const evidence = fragments(
    source,
    before,
    after,
    source === 'food'
      ? 'pages/gateway/gateway-events.mdx'
      : 'developers/events/gateway-events.mdx',
    '+ actor: optional actor data'
  );
  const input: Snapshot = {
    base: before,
    evidence,
    incidents: [],
    next: {
      scannedAt: '2026-12-06T02:00:00.000Z',
      sources: { [source]: after },
      version: 1,
    },
    previous: { scannedAt: null, sources: {}, version: 1 },
    version: 1,
  };
  const item = { ...change, evidence: evidence.map((fragment) => fragment.id) };
  return { input, item, report: { changes: [item], ignored: [] } };
}
