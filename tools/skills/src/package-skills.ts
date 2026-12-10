import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { repoRoot } from './repo';
import { readTree } from './tree';

/** Directories that never leave the source tree. */
const EXCLUDED = new Set(['evals']);

/** Every shippable skill file, relative to the skills root. */
export function skillFiles(source: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const [relative, content] of readTree(source)) {
    if (!relative.split('/').some((segment) => EXCLUDED.has(segment))) {
      files.set(relative, content);
    }
  }
  return files;
}

/**
 * Mirror the package skills into the repo-level tree the Skills CLI reads.
 * The target is generated: it is replaced on every run.
 */
export function packageSkills(source: string, target: string): string[] {
  rmSync(target, { force: true, recursive: true });
  const files = skillFiles(source);
  for (const [relative, content] of files) {
    const file = path.join(target, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return [...files.keys()].toSorted();
}

if (import.meta.main) {
  const repo = repoRoot();
  const files = packageSkills(
    path.join(repo, 'packages/discord-ts-selfbot/skills'),
    path.join(repo, 'skills')
  );
  console.log(`Packaged ${files.length} skill files into skills/`);
}
