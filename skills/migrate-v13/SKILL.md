---
name: migrate-v13
description: Move a project from discord.js-selfbot-v13 to @discord-selfbot/core with the codemod. Use only when the user asks to upgrade or migrate an existing selfbot project.
disable-model-invocation: true
---

# Migrate from v13

Drive the codemod. Never hand-edit the renamed surface.

## 1. Prepare

- Confirm the project depends on `discord.js-selfbot-v13` and works before the upgrade.
- Commit or stash the project so the diff is reviewable.
- Read `node_modules/@discord-selfbot/core/docs/guides/migration-v13.md`.

## 2. Run the codemod

- Install `@discord-selfbot/codemod` in the project.
- Run its CLI over the project source.
- Read the upgrade report: files changed, per-rule counts, and migration markers.

## 3. Resolve markers

- Each `TODO(codemod)` names the rule that produced it. Resolve it with the user; do not guess.
- Check each renamed option against the bundled docs.

## 4. Verify

- Run the project's type check and tests.
- Run the codemod a second time; it must change nothing.

## Done when

- No import of the v13 package remains.
- No unresolved migration marker remains, or each one is listed for the user.
- A second run is a no-op.