---
name: implement-api-change
description: Implement one Discord API change in this repository, from an api-watch finding to code, docs, tests, and a changeset. Use when a Discord API update needs implementing or when working an api-watch issue.
---

# Implement an API change

One change, through every layer that must agree.

## 1. Get the evidence

- Read the api-watch finding in `.api-watch/` or the fully specified issue.
- Check the current surface: grep the export, the manager, and the entity schema.

## 2. Read before writing

- `packages/discord-ts-selfbot/docs/llms.txt` and the page for the task.
- `packages/discord-ts-selfbot/src/packages/README.md` for deep-module boundaries.
- `GLOSSARY.md` for the canonical terms.

## 3. Change the code

- Keep the public surface consistent with `typings/index.d.ts` and the entity schema.
- Add or update the test in `packages/discord-ts-selfbot/tests/` at the public seam.
- Never add `@ts-ignore`, `eslint-disable`, or `oxlint-disable`.

## 4. Regenerate and verify

- `bun run schema:generate`
- `bun run docs:api`
- `bun run docs:agent`
- `bun test packages/discord-ts-selfbot/tests/<file>`
- `bun run fmt && bun run lint`

## 5. Record it

- Add a changeset with `bun run changeset`.
- Commit the code, the docs, and the changeset together.

## Done when

- The change is implemented, tested, documented, and in a changeset.
- `bun run docs:agent:check` and the full test suite pass.