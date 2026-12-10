import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Read a directory as POSIX-relative path -> UTF-8 content. */
export function readTree(root: string): Map<string, string> {
  const files = new Map<string, string>();
  if (!existsSync(root)) {
    return files;
  }
  const walk = (dir: string, prefix: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, relative);
      } else {
        files.set(relative, readFileSync(full, 'utf-8'));
      }
    }
  };
  walk(root, '');
  return files;
}

/** Compare an expected tree with a committed one, path by path. */
export function compareTree(
  expected: Map<string, string>,
  actual: Map<string, string>,
  label: string
): string[] {
  const errors: string[] = [];
  for (const [relative, content] of expected) {
    const found = actual.get(relative);
    if (found === undefined) {
      errors.push(`${label}: missing ${relative}`);
    } else if (found !== content) {
      errors.push(`${label}: stale ${relative}`);
    }
  }
  for (const relative of actual.keys()) {
    if (!expected.has(relative)) {
      errors.push(`${label}: unexpected ${relative}`);
    }
  }
  return errors.toSorted();
}
