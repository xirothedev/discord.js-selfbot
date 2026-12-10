import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { compareTree, readTree } from '../src/tree';

const roots: string[] = [];

function fixture(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'skills-tree-'));
  roots.push(root);
  return root;
}

function write(root: string, relative: string, content: string): void {
  const file = path.join(root, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { force: true, recursive: true });
  }
});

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
