import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import path from 'node:path';

import { repoRoot } from './repo';

/**
 * Keep `.claude/skills` pointing at the shared `.agents/skills`.
 * Git on Windows checks a symlink out as a plain file when the user lacks the
 * privilege; this repairs it with a directory junction, which needs no admin.
 */
export function repairSkillsLink(repo: string): 'ok' | 'symlink' | 'junction' {
  const link = path.join(repo, '.claude/skills');
  const target = path.join(repo, '.agents/skills');
  mkdirSync(path.dirname(link), { recursive: true });

  if (existsSync(link)) {
    const stat = lstatSync(link);
    if (stat.isSymbolicLink() || stat.isDirectory()) {
      return 'ok';
    }
    rmSync(link);
  }

  if (process.platform === 'win32') {
    execFileSync('cmd', ['/c', 'mklink', '/J', link, target], {
      stdio: 'inherit',
    });
    return 'junction';
  }
  symlinkSync(path.relative(path.dirname(link), target), link, 'dir');
  return 'symlink';
}

if (import.meta.main) {
  const repo = repoRoot();
  console.log(`.claude/skills: ${repairSkillsLink(repo)}`);
}
