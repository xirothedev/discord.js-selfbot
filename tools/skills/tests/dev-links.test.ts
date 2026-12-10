import { afterEach, describe, expect, test } from 'bun:test';
import { lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { repairSkillsLink } from '../src/dev-links';
import { cleanupFixtures, fixture } from './helpers';

afterEach(cleanupFixtures);

describe('repairSkillsLink', () => {
  test('creates the shared link and leaves it alone afterwards', () => {
    const root = fixture();
    mkdirSync(path.join(root, '.agents/skills'), { recursive: true });

    expect(repairSkillsLink(root)).toBe('symlink');
    expect(lstatSync(path.join(root, '.claude/skills')).isSymbolicLink()).toBe(
      true
    );
    expect(repairSkillsLink(root)).toBe('ok');
  });

  test('replaces a plain file left by a Windows checkout', () => {
    const root = fixture();
    mkdirSync(path.join(root, '.agents/skills'), { recursive: true });
    mkdirSync(path.join(root, '.claude'), { recursive: true });
    writeFileSync(path.join(root, '.claude/skills'), '../.agents/skills');

    expect(repairSkillsLink(root)).toBe('symlink');
    expect(lstatSync(path.join(root, '.claude/skills')).isSymbolicLink()).toBe(
      true
    );
  });
});
