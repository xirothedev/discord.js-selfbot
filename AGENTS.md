# @discord-selfbot/core monorepo

Bun workspaces + Turborepo. **Bun-first development; the published library supports Bun and Node >= 22** (ADR 0013). The library lives in `packages/discord-ts-selfbot`.

## Layout

```
/
├── packages/
│   ├── discord-ts-selfbot/   # published library (src, typings, examples)
│   ├── codemod/              # @discord-selfbot/codemod: v13→v14 upgrader (jscodeshift)
│   └── test-harness/        # private fake Discord HTTP + WS server (TDD seam S1)
├── apps/
│   ├── docs/                # Fumadocs documentation site (static Next.js)
│   ├── examples-js/         # runnable JavaScript examples
│   └── examples-ts/         # runnable TypeScript examples
├── examples/               # ports of real v13 projects (workspace)
├── tools/
│   └── parity/              # private differential harness vs discord.js@14.28.1
├── turbo.json
└── bunfig.toml
```

<!-- BEGIN:discord-selfbot-core-agent-rules -->

## @discord-selfbot/core: read docs before coding

Before you change the public API, read `packages/discord-ts-selfbot/docs/llms.txt` and the page for the task. Run `bun run docs:agent` after the change; `bun run docs:agent:check` fails when the committed corpus is stale.

The corpus source is `apps/docs/scripts/agent/api.json` plus the Markdown under `apps/docs/content/docs`.

Skills are the action layer: shipped skills live in `packages/discord-ts-selfbot/skills/`, contributor skills in `.agents/skills/`. Run `bun run skills:check` after changing either.

<!-- END:discord-selfbot-core-agent-rules -->

## Commands (run from root)

- `bun install` — install all workspaces
- `bun run check` — type check (turbo)
- `bun run lint` — lint the whole repo with Bun and Ultracite Oxlint
- `bun run lint:packages` — lint each workspace with turbo
- `bun run fmt` — format the whole repo with Bun's native formatter
- `bun run fmt:check` — check formatting
- `bun run fmt:packages` — format each workspace with turbo
- `bun run fmt:check:packages` — check each workspace format with turbo
- `bun run test` — tests (turbo)
- `bun run build` — build (turbo)
- `bun run docs` — build the docs site (turbo)
- `bun run docs:dev` — run the docs site locally
- `bun run docs:api` — regenerate the API reference from source and typings
- `bun run docs:agent` — regenerate the agent docs corpus
- `bun run docs:agent:check` — check the committed agent docs corpus
- `bun run docs:snippets` — type-check the full example snippets
- `bun run skills:package` / `skills:adapters` / `skills:check` — regenerate and check the agent skills
- `bun run dev:links` — repair the `.claude/skills` symlink
- `bun run lint:boundaries` — deep-module boundary check
- `bun run bench` — Node API vs Bun API benchmarks; see `tools/bench/README.md`
- `bun run codemod` — run the v13→v14 codemod CLI; see `docs/agents/upgrade-user-project.md`

## Docs deployment

`apps/docs` is a static export deployed to GitHub Pages by `.github/workflows/docs-deploy.yml` (it uploads `apps/docs/out`). GitHub Pages cannot run a Next.js server, so do not enable `experimental.goRoutes` or add `route.go`/`proxy.go` handlers under `apps/docs`: Next.js rejects them with `output: "export"` (`route.go` and `proxy.go` do not support `output: "export"`).

## Lint and format

- One root `oxlint.config.ts` holds the Ultracite preset. It adds the Next.js and React presets for `apps/docs`.
- One root `.oxfmtrc.json` holds the formatter settings. Do not add a `oxfmt.config.*` file or the `oxfmt` package.
- Fix findings in code. Do not add `oxlint-disable`, `eslint-disable`, `@ts-ignore`, or `@ts-expect-error` comments.
- `packages/discord-ts-selfbot/typings/**` and the generated schema types are ignored. `bun run schema:check` and `bun run docs:agent:check` keep them current.
- The only lint and format tools are `bun lint` and `bun fmt`. Do not add ESLint, Prettier, or per-app config files.

## Documentation

Docs follow the perfect-docs structure: quick starts per mode, Learn, Guides, and the generated API reference. A fact lives in one home; other pages link to it. Never edit the generated MDX under `apps/docs/content/docs/api` or the shipped corpus under `packages/discord-ts-selfbot/docs`.

After a change that touches the public surface or the docs: `bun run docs:api`, `bun run docs:agent`, then `bun run docs`. Read `docs/agents/documentation.md` before moving pages or adding MDX components.

## Issue tracker

Issues live in the repo's GitHub Issues (uses the `gh` CLI). See `docs/agents/issue-tracker.md`.

## Triage labels

Default canonical triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

## Domain docs

Single-context layout (one `GLOSSARY.md` + `DESIGN.md` + `docs/adr/` at repo root). See `docs/agents/domain.md`.

## Upgrading user projects

Migrating a user project from `discord.js-selfbot-v13` goes through the codemod, never hand edits. See `docs/agents/upgrade-user-project.md`.

Packages are deep modules: see `packages/discord-ts-selfbot/src/packages/README.md` before adding or importing one.
