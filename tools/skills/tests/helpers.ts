import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const roots: string[] = [];

export function fixture(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'skills-test-'));
  roots.push(root);
  return root;
}

export function write(root: string, relative: string, content: string): void {
  const file = path.join(root, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

export function cleanupFixtures(): void {
  for (const root of roots.splice(0)) {
    rmSync(root, { force: true, recursive: true });
  }
}
