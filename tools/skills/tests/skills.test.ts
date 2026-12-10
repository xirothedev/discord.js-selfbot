import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { readSkills, validateSkills } from '../src/skills';

const roots: string[] = [];

function fixture(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'skills-check-'));
  roots.push(root);
  return root;
}

function writeSkill(
  root: string,
  dir: string,
  frontmatter: string,
  body = ''
): void {
  const skillDir = path.join(root, dir);
  mkdirSync(skillDir, { recursive: true });
  writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    `---\n${frontmatter}\n---\n\n${body}`
  );
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { force: true, recursive: true });
  }
});

const valid =
  'name: alpha\ndescription: Do alpha things. Use when the user asks for alpha.';

describe('validateSkills', () => {
  test('accepts a well-formed skill', () => {
    const root = fixture();
    writeSkill(root, 'alpha', valid);
    expect(validateSkills(root)).toEqual([]);
  });

  test('rejects a missing description', () => {
    const root = fixture();
    writeSkill(root, 'alpha', 'name: alpha');
    const errors = validateSkills(root).join('\n');
    expect(errors).toContain('description');
  });

  test('rejects a name that does not match the directory', () => {
    const root = fixture();
    writeSkill(root, 'alpha', 'name: beta\ndescription: Beta.');
    const errors = validateSkills(root).join('\n');
    expect(errors).toContain('beta');
    expect(errors).toContain('alpha');
  });

  test('rejects a description over 1024 characters', () => {
    const root = fixture();
    writeSkill(root, 'alpha', `name: alpha\ndescription: ${'x'.repeat(1025)}`);
    expect(validateSkills(root).join('\n')).toContain('1024');
  });

  test('rejects a broken relative link', () => {
    const root = fixture();
    writeSkill(root, 'alpha', valid, 'See [the guide](../docs/guide.md).');
    expect(validateSkills(root).join('\n')).toContain('../docs/guide.md');
  });

  test('accepts an existing relative link and ignores web links', () => {
    const root = fixture();
    writeSkill(
      root,
      'alpha',
      valid,
      'See [the guide](references/guide.md), [web](https://example.com), and [a section](#steps).'
    );
    mkdirSync(path.join(root, 'alpha', 'references'), { recursive: true });
    writeFileSync(
      path.join(root, 'alpha', 'references', 'guide.md'),
      '# Guide\n'
    );
    expect(validateSkills(root)).toEqual([]);
  });
});

describe('readSkills', () => {
  test('returns each skill with its name and description', () => {
    const root = fixture();
    writeSkill(root, 'alpha', valid);
    const skills = readSkills(root);
    expect(skills.map((skill) => skill.name)).toEqual(['alpha']);
    expect(skills[0]?.description).toContain('alpha');
  });
});
