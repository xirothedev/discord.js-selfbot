import { describe, expect, test } from 'bun:test';
import { fragments, previewExtras } from '../src/collect';
import { mapLimit, token } from '../src/io';
import { report } from '../src/model';
import type { Snapshot } from '../src/model';
import { after, before, fixture } from './fixtures';

describe('bounded collection', () => {
  test('mapLimit preserves order and never exceeds the concurrency bound', async () => {
    let active = 0;
    let peak = 0;
    const results = await mapLimit([1, 2, 3, 4, 5, 6], 2, async (value) => {
      active++;
      peak = Math.max(peak, active);
      await Bun.sleep(value % 3);
      active--;
      return value * 10;
    });
    expect(results).toEqual([10, 20, 30, 40, 50, 60]);
    expect(peak).toBeLessThanOrEqual(2);
  });

  test('preview spec diff keeps only operations and schemas absent from stable', () => {
    const stable = {
      components: { schemas: { Message: {} } },
      paths: { '/a': {} },
    };
    const diff = [
      { after: 1, before: null, path: ['paths', '/a'] },
      { after: 2, before: null, path: ['paths', '/b'] },
      { after: 3, before: null, path: ['components', 'schemas', 'Message'] },
      { after: 4, before: null, path: ['components', 'schemas', 'Actor'] },
      { after: 'x', before: 'y', path: ['info'] },
    ]
      .map((line) => JSON.stringify(line))
      .join('\n');
    const kept = previewExtras(stable, diff).split('\n').filter(Boolean);
    expect(kept).toHaveLength(3);
    expect(kept.join('\n')).toContain('/b');
    expect(kept.join('\n')).toContain('Actor');
    expect(kept.join('\n')).not.toContain('/a');
  });
});

describe('report size and duplication guards', () => {
  test('rejects evidence cited twice inside one entry', () => {
    const { input, item } = fixture();
    const duplicated = [...item.evidence, ...item.evidence];
    expect(() =>
      report(
        { changes: [{ ...item, evidence: duplicated }], ignored: [] },
        input
      )
    ).toThrow('twice');
  });

  test('rejects a change whose cited evidence exceeds the issue cap', () => {
    const evidence = fragments(
      'docs',
      before,
      after,
      'developers/x.mdx',
      'x'.repeat(60_000)
    );
    const input: Snapshot = {
      base: before,
      evidence,
      incidents: [],
      next: { scannedAt: null, sources: { docs: after }, version: 1 },
      previous: { scannedAt: null, sources: {}, version: 1 },
      version: 1,
    };
    const { item } = fixture();
    const oversized = {
      ...item,
      evidence: evidence.map((fragment) => fragment.id),
    };
    expect(() => report({ changes: [oversized], ignored: [] }, input)).toThrow(
      '48000'
    );
  });
});

describe('GitHub token resolution', () => {
  test('falls back to GITHUB_TOKEN when GH_TOKEN is unset', () => {
    const savedGh = process.env.GH_TOKEN;
    const savedGithub = process.env.GITHUB_TOKEN;
    delete process.env.GH_TOKEN;
    process.env.GITHUB_TOKEN = 'fallback-token';
    try {
      expect(token()).toBe('fallback-token');
    } finally {
      if (savedGh === undefined) {
        delete process.env.GH_TOKEN;
      } else {
        process.env.GH_TOKEN = savedGh;
      }
      if (savedGithub === undefined) {
        delete process.env.GITHUB_TOKEN;
      } else {
        process.env.GITHUB_TOKEN = savedGithub;
      }
    }
  });
});
