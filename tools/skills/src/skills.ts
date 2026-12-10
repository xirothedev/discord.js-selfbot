import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface Skill {
  /** Absolute skill directory. */
  dir: string;
  /** Absolute path of SKILL.md. */
  file: string;
  /** Directory name, which the frontmatter name must match. */
  name: string;
  description: string;
  frontmatter: Record<string, string>;
  body: string;
}

export const DESCRIPTION_LIMIT = 1024;

export interface ValidateOptions {
  /** When set, installed docs references are checked against this tree. */
  docsRoot?: string;
}

const DOCS_REF =
  /node_modules\/@discord-selfbot\/core\/docs\/(?<file>[^\s`)\]]+)/gu;

/** Case-exact existence: macOS filesystems match `Learn` to `learn` otherwise. */
function existsExact(root: string, relative: string): boolean {
  let current = root;
  for (const segment of relative.split('/')) {
    if (!segment) {
      continue;
    }
    let entries: string[];
    try {
      entries = readdirSync(current);
    } catch {
      return false;
    }
    if (!entries.includes(segment)) {
      return false;
    }
    current = path.join(current, segment);
  }
  return existsSync(current);
}

export function parseFrontmatter(source: string): {
  frontmatter: Record<string, string>;
  body: string;
} {
  const lines = source.split(/\r?\n/u);
  if (lines[0]?.trim() !== '---') {
    return { body: source, frontmatter: {} };
  }
  const end = lines.indexOf('---', 1);
  if (end === -1) {
    return { body: source, frontmatter: {} };
  }
  const frontmatter: Record<string, string> = {};
  for (const line of lines.slice(1, end)) {
    const colon = line.indexOf(':');
    if (colon <= 0) {
      continue;
    }
    const key = line.slice(0, colon).trim();
    const value = line
      .slice(colon + 1)
      .trim()
      .replace(/^(?<quote>['"])(?<value>.*)\k<quote>$/u, '$<value>');
    if (key) {
      frontmatter[key] = value;
    }
  }
  return { body: lines.slice(end + 1).join('\n'), frontmatter };
}

export function readSkills(root: string): Skill[] {
  if (!existsSync(root)) {
    return [];
  }
  const skills: Skill[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const dir = path.join(root, entry.name);
    const file = path.join(dir, 'SKILL.md');
    if (!existsSync(file)) {
      continue;
    }
    const { frontmatter, body } = parseFrontmatter(readFileSync(file, 'utf-8'));
    skills.push({
      body,
      description: frontmatter.description ?? '',
      dir,
      file,
      frontmatter,
      name: frontmatter.name || entry.name,
    });
  }
  return skills.toSorted((left, right) => left.name.localeCompare(right.name));
}

const LINK = /\]\((?<target>[^)\s]+)\)/gu;

function brokenLinks(skill: Skill): string[] {
  const broken: string[] = [];
  for (const match of skill.body.matchAll(LINK)) {
    const { target } = match.groups ?? {};
    if (!target || /^(?:https?:|mailto:|#)/u.test(target)) {
      continue;
    }
    if (target.startsWith('node_modules/')) {
      continue;
    }
    const [file] = target.split('#');
    if (file && !existsSync(path.resolve(skill.dir, file))) {
      broken.push(file);
    }
  }
  return broken;
}

export function validateSkills(
  root: string,
  options: ValidateOptions = {}
): string[] {
  const errors: string[] = [];
  if (!existsSync(root)) {
    return [`${root}: skills directory not found`];
  }
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (
      entry.isDirectory() &&
      !existsSync(path.join(root, entry.name, 'SKILL.md'))
    ) {
      errors.push(`${entry.name}: missing SKILL.md`);
    }
  }
  for (const skill of readSkills(root)) {
    const label = path.basename(skill.dir);
    if (!skill.frontmatter.name) {
      errors.push(`${label}: name is required`);
    } else if (skill.frontmatter.name !== label) {
      errors.push(
        `${label}: name "${skill.frontmatter.name}" does not match directory "${label}"`
      );
    }
    if (!skill.description) {
      errors.push(`${label}: description is required`);
    } else if (skill.description.length > DESCRIPTION_LIMIT) {
      errors.push(
        `${label}: description is ${skill.description.length} characters; the limit is ${DESCRIPTION_LIMIT}`
      );
    }
    for (const target of brokenLinks(skill)) {
      errors.push(`${label}: broken link ${target}`);
    }
    if (options.docsRoot) {
      for (const match of skill.body.matchAll(DOCS_REF)) {
        const { file } = match.groups ?? {};
        if (file && !existsExact(options.docsRoot, file)) {
          errors.push(`${label}: missing docs page ${file}`);
        }
      }
    }
  }
  return errors;
}
