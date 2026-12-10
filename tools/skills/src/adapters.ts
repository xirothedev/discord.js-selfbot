import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { repoRoot } from './repo';

export interface AdapterInput {
  version: string;
}

export const PLUGIN_MANIFEST = '.claude-plugin/plugin.json';
export const MARKETPLACE = '.claude-plugin/marketplace.json';
export const CURSOR_RULE = '.cursor/rules/discord-selfbot.mdc';

const HOMEPAGE = 'https://xirothedev.github.io/discord.js-selfbot/';
const REPOSITORY = 'https://github.com/xirothedev/discord.js-selfbot';

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

/**
 * Render the native adapters from the one source of truth.
 * Every adapter is thin: it packages the root `skills/` tree or points at it.
 */
export function renderAdapters({
  version,
}: AdapterInput): Record<string, string> {
  return {
    [MARKETPLACE]: json({
      name: 'xirothedev',
      owner: { name: 'xirothedev' },
      plugins: [{ name: 'discord-selfbot', source: './' }],
    }),
    [PLUGIN_MANIFEST]: json({
      author: { name: 'xirothedev' },
      description: 'Version-matched docs and skills for @discord-selfbot/core.',
      displayName: '@discord-selfbot/core',
      homepage: HOMEPAGE,
      license: 'GPL-3.0-only',
      name: 'discord-selfbot',
      repository: REPOSITORY,
      version,
    }),
    [CURSOR_RULE]: `---
description: @discord-selfbot/core project instructions
alwaysApply: true
---

This repository builds @discord-selfbot/core. Read \`AGENTS.md\` before changing anything. The public API index is \`packages/discord-ts-selfbot/docs/llms.txt\`. Contributor skills live in \`.agents/skills/\`.
`,
  };
}

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const SEMVER = /^\d+\.\d+\.\d+/u;

/** Check the adapters against the invariants their native formats require. */
export function validateAdapters(files: Record<string, string>): string[] {
  const errors: string[] = [];

  const parse = (key: string): Record<string, unknown> | undefined => {
    const raw = files[key];
    if (raw === undefined) {
      errors.push(`${key}: missing`);
      return;
    }
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      errors.push(`${key}: invalid JSON`);
    }
  };

  const plugin = parse(PLUGIN_MANIFEST);
  const marketplace = parse(MARKETPLACE);

  if (plugin) {
    const { description, homepage, name, version } = plugin;
    if (typeof name !== 'string' || !KEBAB.test(name)) {
      errors.push(`${PLUGIN_MANIFEST}: name must be kebab-case`);
    }
    if (typeof version !== 'string' || !SEMVER.test(version)) {
      errors.push(`${PLUGIN_MANIFEST}: version is required`);
    }
    if (typeof description !== 'string' || !description) {
      errors.push(`${PLUGIN_MANIFEST}: description is required`);
    }
    if (typeof homepage === 'string' && !URL.canParse(homepage)) {
      errors.push(`${PLUGIN_MANIFEST}: homepage must be a URL`);
    }
  }

  if (marketplace) {
    const entries = Array.isArray(marketplace.plugins)
      ? marketplace.plugins
      : [];
    if (!entries.length) {
      errors.push(`${MARKETPLACE}: at least one plugin entry is required`);
    }
    for (const entry of entries) {
      const value =
        typeof entry === 'object' && entry !== null
          ? (entry as Record<string, unknown>)
          : {};
      if (plugin && value.name !== plugin.name) {
        errors.push(
          `${MARKETPLACE}: entry name "${String(value.name)}" must match the plugin name`
        );
      }
      if (value.source !== './') {
        errors.push(`${MARKETPLACE}: entry source must be "./"`);
      }
    }
  }

  return errors;
}

if (import.meta.main) {
  const repo = repoRoot();
  const { version } = JSON.parse(
    readFileSync(
      path.join(repo, 'packages/discord-ts-selfbot/package.json'),
      'utf-8'
    )
  ) as { version: string };
  const files = renderAdapters({ version });
  for (const [relative, content] of Object.entries(files)) {
    const file = path.join(repo, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  console.log(`Wrote ${Object.keys(files).length} adapter files`);
}
