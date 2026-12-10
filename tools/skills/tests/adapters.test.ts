import { describe, expect, test } from 'bun:test';

import { renderAdapters } from '../src/adapters';

describe('renderAdapters', () => {
  const files = renderAdapters({ version: '1.2.3' });

  test('renders a Claude Code plugin manifest', () => {
    const plugin = JSON.parse(files['.claude-plugin/plugin.json'] ?? '{}');
    expect(plugin.name).toBe('discord-selfbot');
    expect(plugin.version).toBe('1.2.3');
    expect(plugin.description).toBeTruthy();
  });

  test('renders a marketplace that points at the repository root', () => {
    const marketplace = JSON.parse(
      files['.claude-plugin/marketplace.json'] ?? '{}'
    );
    expect(marketplace.plugins).toHaveLength(1);
    expect(marketplace.plugins[0].source).toBe('./');
    expect(marketplace.plugins[0].name).toBe('discord-selfbot');
  });

  test('renders an always-apply Cursor rule', () => {
    const rule = files['.cursor/rules/discord-selfbot.mdc'] ?? '';
    expect(rule).toContain('alwaysApply: true');
    expect(rule).toContain('AGENTS.md');
  });
});
