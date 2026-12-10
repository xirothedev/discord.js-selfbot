import { afterEach, describe, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { packageSkills } from '../src/package-skills';

const roots: string[] = [];

function fixture(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'skills-package-'));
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

describe('packageSkills', () => {
  test('copies skill files and leaves evals behind', () => {
    const root = fixture();
    const source = path.join(root, 'source');
    const target = path.join(root, 'target');
    write(source, 'alpha/SKILL.md', '# Alpha\n');
    write(source, 'alpha/references/guide.md', '# Guide\n');
    write(source, 'alpha/evals/evals.json', '{}\n');

    packageSkills(source, target);

    expect(readFileSync(path.join(target, 'alpha/SKILL.md'), 'utf-8')).toBe(
      '# Alpha\n'
    );
    expect(existsSync(path.join(target, 'alpha/references/guide.md'))).toBe(
      true
    );
    expect(existsSync(path.join(target, 'alpha/evals'))).toBe(false);
  });

  test('prunes skills that no longer exist in the source', () => {
    const root = fixture();
    const source = path.join(root, 'source');
    const target = path.join(root, 'target');
    write(source, 'alpha/SKILL.md', '# Alpha\n');
    write(target, 'beta/SKILL.md', '# Beta\n');

    packageSkills(source, target);

    expect(existsSync(path.join(target, 'beta'))).toBe(false);
    expect(existsSync(path.join(target, 'alpha/SKILL.md'))).toBe(true);
  });
});
