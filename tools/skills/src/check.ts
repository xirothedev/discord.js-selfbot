import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { renderAdapters, validateAdapters } from './adapters';
import { skillFiles } from './package-skills';
import { repoRoot } from './repo';
import { validateSkills } from './skills';
import { compareTree, readTree } from './tree';

/** Every generated skill artifact must match its source, and every skill must be well formed. */
export function checkRepository(repo: string): string[] {
  const packageRoot = path.join(repo, 'packages/discord-ts-selfbot');
  const packageSkills = path.join(packageRoot, 'skills');

  const errors = [
    ...validateSkills(packageSkills, {
      docsRoot: path.join(packageRoot, 'docs'),
    }),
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
  const committed: Record<string, string> = {};
  for (const [relative, content] of Object.entries(
    renderAdapters({ version })
  )) {
    const file = path.join(repo, relative);
    if (!existsSync(file)) {
      errors.push(`adapters: missing ${relative}`);
      continue;
    }
    const actual = readFileSync(file, 'utf-8');
    committed[relative] = actual;
    if (actual !== content) {
      errors.push(`adapters: stale ${relative}`);
    }
  }
  errors.push(...validateAdapters(committed));
  return errors;
}

if (import.meta.main) {
  const repo = repoRoot();
  const errors = checkRepository(repo);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('skills: ok');
}
