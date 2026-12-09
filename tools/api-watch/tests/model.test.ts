import { describe, expect, test } from 'bun:test';
import { fragments, specDiff } from '../src/collect';
import {
  deduplicate,
  issueBody,
  marker,
  plan,
  readContract,
} from '../src/issues';
import { allowedPath, report, snapshot, state } from '../src/model';
import { scope } from '../src/worker';
import { after, before, fixture } from './fixtures';

describe('complete source coverage', () => {
  test('splits large diffs without losing any content', () => {
    const content = 'x'.repeat(30_001);
    const parts = fragments(
      'docs',
      before,
      after,
      'developers/reference.mdx',
      content
    );
    expect(parts).toHaveLength(3);
    expect(parts.map((item) => item.content).join('')).toBe(content);
    expect(new Set(parts.map((item) => item.id)).size).toBe(3);
  });
  test('OpenAPI diff includes removals, preview fields, and nested schema changes', () => {
    const diff = specDiff(
      {
        components: { schemas: { Message: { required: ['id'] } } },
        paths: { '/old': { get: {} } },
      },
      {
        components: { schemas: { Message: { required: ['id', 'actor'] } } },
        paths: { '/new': { post: {} } },
      }
    );
    expect(diff).toContain('/old');
    expect(diff).toContain('/new');
    expect(diff).toContain('actor');
    expect(specDiff({ one: 1, two: 2 }, { one: 1, two: 2 })).toBe('');
  });
  test('cannot silently omit evidence or invent its source', () => {
    const { input, item } = fixture();
    expect(() => report({ changes: [], ignored: [] }, input)).toThrow('omits');
    expect(() =>
      report(
        { changes: [{ ...item, evidence: ['invented'] }], ignored: [] },
        input
      )
    ).toThrow('unknown');
    expect(
      report(
        {
          changes: [],
          ignored: [
            { evidence: item.evidence, reason: 'Already implemented.' },
          ],
        },
        input
      ).ignored[0]?.reason
    ).toBe('Already implemented.');
  });
  test('rejects tampered evidence and unknown checkpoint sources', () => {
    const { input } = fixture();
    expect(() =>
      snapshot({
        ...input,
        evidence: [{ ...input.evidence[0], url: 'https://attacker.test' }],
      })
    ).toThrow('provenance');
    expect(() =>
      snapshot({
        ...input,
        evidence: [{ ...input.evidence[0], content: 'forged' }],
      })
    ).toThrow('provenance');
    expect(() =>
      state({ scannedAt: null, sources: { attacker: after }, version: 1 })
    ).toThrow('Unknown source');
    expect(() => state({ scannedAt: null, sources: {}, version: 2 })).toThrow(
      'version'
    );
  });
  test('readiness requires concrete scope and acceptance criteria', () => {
    const { input, item } = fixture();
    expect(() =>
      report({ changes: [{ ...item, acceptance: [] }], ignored: [] }, input)
    ).toThrow('contract');
    expect(() =>
      report(
        {
          changes: [{ ...item, targets: ['.github/workflows/release.yml'] }],
          ignored: [],
        },
        input
      )
    ).toThrow('scope');
    expect(() => report({ changes: [item, item], ignored: [] }, input)).toThrow(
      'Duplicate'
    );
  });
});

describe('independent issues and deduplication', () => {
  test('one semantic change seen in multiple sources remains one issue', () => {
    const { input, item } = fixture();
    const corroborated = { ...item, evidence: ['different-source-fragment'] };
    expect(
      deduplicate([corroborated], [{ body: issueBody(item, input) }])
    ).toEqual([]);
  });
  test('independent changes sharing a diff fragment are not lost', () => {
    const { item } = fixture();
    const separate = { ...item, identity: 'gateway:message-create:poll-added' };
    expect(deduplicate([separate], [{ body: marker(item) }])).toEqual([
      separate,
    ]);
  });
  test('prioritizes breaking changes, caps automatic work, and keeps overflow issues', () => {
    const { item } = fixture();
    const changes = Array.from({ length: 12 }, (unused, index) => ({
      ...item,
      identity: `rest:messages:field-${index}`,
    }));
    changes.push({
      ...item,
      identity: 'gateway:breaking:removed',
      impact: 'breaking',
    });
    const planned = plan(changes);
    expect(planned).toHaveLength(13);
    expect(planned[0]?.change.impact).toBe('breaking');
    expect(planned.filter((candidate) => candidate.automatic)).toHaveLength(10);
    expect(planned.filter((candidate) => !candidate.automatic)).toHaveLength(3);
  });
  test('informational and bot-only entries never produce implementation issues', () => {
    const { item } = fixture();
    expect(
      plan([
        { ...item, impact: 'informational' },
        { ...item, audience: 'bot' },
      ])
    ).toEqual([]);
    expect(plan([{ ...item, ready: false }])[0]?.automatic).toBe(false);
    expect(() => plan([item], 11)).toThrow('0..10');
  });
  test('unofficial evidence remains explicit and source excerpts cannot break the contract marker', () => {
    const { item, input } = fixture('food');
    const body = issueBody(
      { ...item, summary: 'Text containing --> and <html>.' },
      input
    );
    expect(body).toContain('Unofficial evidence');
    expect(body).toContain('do not verify live Discord');
    expect(readContract(body).change.summary).toBe(
      'Text containing --> and <html>.'
    );
  });
});

describe('candidate scope', () => {
  test.each([
    '../secrets',
    '.github/workflows/ci.yml',
    'tools/api-watch/src/cli.ts',
    '/private/key',
    'packages/discord-ts-selfbot/../../.git/config',
  ])('rejects protected target %s', (path) => {
    expect(allowedPath(path)).toBe(false);
    expect(() => scope([path])).toThrow('scope');
  });
  test('behavior changes require a changed regression test', () => {
    const source = 'packages/discord-ts-selfbot/src/structures/Message.ts';
    expect(() => scope([source])).toThrow('regression');
    expect(() =>
      scope([source, 'packages/discord-ts-selfbot/tests/message.test.ts'])
    ).not.toThrow();
    expect(() => scope([])).toThrow('No implementation');
  });
});
