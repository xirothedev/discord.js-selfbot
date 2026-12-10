import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { renderAdapters } from './adapters';
import { skillFiles } from './package-skills';
import { validateSkills } from './skills';
import { compareTree, readTree } from './tree';

/** Every generated skill artifact must match its source, and every skill must be well formed. */
export function checkRepository(repo: string): string[] {
  const packageRoot = path.join(repo, 'packages/discord-ts-selfbot');
  const packageSkills = path.join(packageRoot, 'skills');

  const errors = [
    ...validateSkills(packageSkills),
    ...validateSkills(path.join(repo, '.agents/skills')),
    ...compareTree(
      skillFiles(packageSkills),
      readTree(path.join(repo, 'skills')),
      'skills'
    ),
  ];

  const { version } = JSON.parse(
    readFileSync(path.join(packageRoot, 'package.json'), 'utf-8')
  ) as { version: string };
  for (const [relative, content] of Object.entries(
    renderAdapters({ version })
  )) {
    const file = path.join(repo, relative);
    if (!existsSync(file)) {
      errors.push(`adapters: missing ${relative}`);
    } else if (readFileSync(file, 'utf-8') !== content) {
      errors.push(`adapters: stale ${relative}`);
    }
  }
  return errors;
}

if (import.meta.main) {
  const repo = path.resolve(import.meta.dir, '../../..');
  const errors = checkRepository(repo);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('skills: ok');
}
