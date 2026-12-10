import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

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

if (import.meta.main) {
  const repo = path.resolve(import.meta.dir, '../../..');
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
