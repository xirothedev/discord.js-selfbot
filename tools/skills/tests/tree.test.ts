import { afterEach, describe, expect, test } from 'bun:test';
import { rmSync } from 'node:fs';
import path from 'node:path';

import { compareTree, readTree } from '../src/tree';
import { cleanupFixtures, fixture, write } from './helpers';

afterEach(cleanupFixtures);

describe('compareTree', () => {
  test('returns no errors for identical trees', () => {
    const root = fixture();
    write(root, 'a/SKILL.md', 'A');
    expect(compareTree(readTree(root), readTree(root), 'skills')).toEqual([]);
  });

  test('reports missing, unexpected, and stale files', () => {
    const root = fixture();
    write(root, 'a/SKILL.md', 'A');
    write(root, 'b/SKILL.md', 'B');
    const expected = readTree(root);
    write(root, 'a/SKILL.md', 'changed');
    write(root, 'c/SKILL.md', 'C');
    rmSync(path.join(root, 'b'), { force: true, recursive: true });

    const errors = compareTree(expected, readTree(root), 'skills').join('\n');
    expect(errors).toContain('missing b/SKILL.md');
    expect(errors).toContain('unexpected c/SKILL.md');
    expect(errors).toContain('stale a/SKILL.md');
  });
});
