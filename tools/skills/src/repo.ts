import path from 'node:path';

/** Repository root, resolved from a file under tools/skills/src. */
export function repoRoot(): string {
  return path.resolve(import.meta.dir, '../../..');
}
