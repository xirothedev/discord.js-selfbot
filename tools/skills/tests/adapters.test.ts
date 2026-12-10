import { describe, expect, test } from 'bun:test';

import { renderAdapters, validateAdapters } from '../src/adapters';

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

describe('validateAdapters', () => {
  test('accepts what renderAdapters produces', () => {
    expect(validateAdapters(renderAdapters({ version: '1.2.3' }))).toEqual([]);
  });

  test('rejects a marketplace entry that names another plugin', () => {
    const files = renderAdapters({ version: '1.2.3' });
    const marketplace = JSON.parse(
      files['.claude-plugin/marketplace.json'] ?? '{}'
    );
    marketplace.plugins[0].name = 'other';
    files['.claude-plugin/marketplace.json'] = JSON.stringify(marketplace);
    expect(validateAdapters(files).join('\n')).toContain('other');
  });

  test('rejects a marketplace source that is not the repository root', () => {
    const files = renderAdapters({ version: '1.2.3' });
    const marketplace = JSON.parse(
      files['.claude-plugin/marketplace.json'] ?? '{}'
    );
    marketplace.plugins[0].source = './plugin';
    files['.claude-plugin/marketplace.json'] = JSON.stringify(marketplace);
    expect(validateAdapters(files).join('\n')).toContain('source');
  });

  test('rejects invalid JSON', () => {
    const files = renderAdapters({ version: '1.2.3' });
    files['.claude-plugin/plugin.json'] = '{';
    expect(validateAdapters(files).join('\n')).toContain(
      '.claude-plugin/plugin.json'
    );
  });
});
