# Skills and agent adapters

Status: shipped 2026-12-10 in `07e9add2`. The decisions are recorded in ADR 0015 and the workflow in `docs/agents/skills.md`.

The package already ships version-matched agent docs (ADR 0005). This plan adds reusable skills and the per-agent packaging around them.

## Principles

- Docs carry knowledge; skills carry actions. Bundled docs measure better than skills for knowledge, so a skill never restates a docs page.
- One home per fact. A skill's prose lives in `packages/discord-ts-selfbot/skills/<name>/SKILL.md`; the docs it needs are linked from `docs/`.
- Generated, never hand-edited: the root `skills/` copy and every native adapter are outputs of scripts in `tools/skills/`.
- A native adapter exists only for a format that can be validated mechanically.
- The Skills CLI is the default adapter: it installs into each agent's native skills directory (Claude Code `.claude/skills/`; Cursor, Antigravity, Gemini CLI, OpenCode, Codex `.agents/skills/`; and so on).

## End-state tree

```
/
├── .agents/skills/                     # contributor skills, repo-local
│   └── implement-api-change/
├── .claude/skills -> ../.agents/skills  # symlink for Claude Code
├── .claude-plugin/                     # generated Claude Code plugin
│   ├── marketplace.json
│   └── plugin.json
├── .cursor/rules/                      # generated Cursor rule
│   └── discord-selfbot.mdc
├── skills/                             # generated copy for `npx skills add`
├── packages/discord-ts-selfbot/
│   ├── docs/                           # generated agent corpus (existing)
│   └── skills/                         # hand-written source of truth
│       ├── init/
│       │   ├── SKILL.md
│       │   └── evals/
│       ├── migrate-v13/
│       └── troubleshoot/
└── tools/skills/
    ├── adapters.ts
    ├── package-skills.ts
    └── check.ts
```

## Inventory

### Shipped skills (consumer-facing)

| Skill | Invocation | What it does | Docs it links |
| --- | --- | --- | --- |
| `init` | model | Set up `@discord-selfbot/core` in a project: verify the install, create the first client, add the `AGENTS.md` block. | `quick-start/client`, `learn/the-client` |
| `migrate-v13` | explicit only | Drive the codemod over a user project, read the upgrade report, resolve migration markers with the user. | `guides/migration-v13` |
| `troubleshoot` | model | Diagnose login, gateway, rate-limit, and proxy failures from the error. | `guides/errors`, `guides/rate-limits`, `guides/proxies`, `guides/client-events`, `guides/voice`, `learn/running-a-selfbot` |

Each lives at `packages/discord-ts-selfbot/skills/<name>/SKILL.md`. Add `references/` only for a branch that needs it.

`migrate-v13` sets `disable-model-invocation: true`: it rewrites user code and must never fire on its own.

### Contributor skills (repo-local)

| Skill | Home | What it does |
| --- | --- | --- |
| `implement-api-change` | `.agents/skills/implement-api-change/` | api-watch finding -> implementation -> `bun run docs:agent` -> tests -> changeset |

`.claude/skills` symlinks to `.agents/skills` so Claude Code sees the same files.

### Native adapters

| Agent | Adapter | Contents |
| --- | --- | --- |
| Claude Code | `.claude-plugin/plugin.json` + `marketplace.json` | The three skills, bundled as a plugin |
| Cursor | `.cursor/rules/discord-selfbot.mdc` | One always-apply pointer rule |
| Antigravity | Deferred | Read `antigravity.google/docs/plugins/` and `/build-plugins/` in a browser first |
| Gemini CLI | Deferred | Superseded by Antigravity CLI for the unpaid tier |
| Codex, Copilot | Deferred | Plugin formats unverified |
| Every other agent | Skills CLI | No adapter |

Every adapter points at the docs index in one line and packages the skills; no adapter copies docs prose.

### Scripts and checks

| Script | Purpose |
| --- | --- |
| `tools/skills/package-skills.ts` | Copy the package skills to the root `skills/` tree |
| `tools/skills/adapters.ts` | Generate the Claude plugin manifests and the Cursor rule from one matrix |
| `tools/skills/check.ts` | Frontmatter valid (`name` matches directory, `description` <= 1024 chars), relative links resolve, generated trees match their sources |
| `bun run dev:links` | Repair `.claude/skills` when Windows checked it out as a plain file (directory junction, no admin) |

`skills:check` joins the package `check` script and CI. The generated trees are committed, like the agent corpus.

### Evals

Follow Anthropic's loop (agentskills.io, `skill-creator` in `anthropics/skills`):

- `evals/evals.json` per skill: realistic prompt, expected output, input files, assertions added after the first run.
- `evals/queries.json` per model-invoked skill: about 20 trigger queries, 8-10 positive and 8-10 near-miss negative, 3 runs each, trigger rate above 0.5, train/validation split 60/40.
- Output-quality runs compare `with_skill` and `without_skill` (or the previous skill), grade assertions with evidence, and aggregate a benchmark. They need a model, so they run by hand, never in CI.
- Workspace output is gitignored. Evals never ship in the npm package.

The full procedure is written down in `docs/agents/skills.md`.

### Docs changes

| File | Change |
| --- | --- |
| `packages/discord-ts-selfbot/docs/llms.txt` (generated) | Add a Skills section |
| `AGENTS.md` block (generated) | Mention the skills and `npx skills sync` |
| `apps/docs/content/docs/agents.mdx` | Install story for skills |
| `docs/agents/skills.md` | Author, eval, adapt, and check a skill |
| `GLOSSARY.md` | The Skill and Agent adapter terms |
| `packages/discord-ts-selfbot/README.md` | One paragraph and the install command |

### Release

- `package.json` `files` includes `skills` and excludes `evals`.
- A changeset for the new package contents.
- No skill content in CI beyond `skills:check`.

## Build order

1. The three shipped `SKILL.md` files and the contributor skill.
2. `tools/skills/` scripts and `skills:check`.
3. The root `skills/` copy and the two native adapters.
4. Evals for `init` and `troubleshoot`.
5. Docs, `AGENTS.md` block, `llms.txt`, and the workflow doc.
6. Changeset and release.

## Deferred

- Antigravity plugin or rule adapter, after reading its plugin docs.
- Codex and Copilot adapters.
- Publishing to the Claude plugin marketplace.
- An automated eval harness.
