# Skills

Skills are the action layer for agents. Knowledge lives in the docs; a skill never restates a docs page. The open format is described at [agentskills.io](https://agentskills.io): a folder with a `SKILL.md` file (frontmatter `name` and `description`, then instructions) and optional scripts and references.

## Where things live

| Path | What | Edited by |
| --- | --- | --- |
| `packages/discord-ts-selfbot/skills/<name>/SKILL.md` | Source of truth for the shipped skills | Hand |
| `packages/discord-ts-selfbot/skills/<name>/evals/` | Trigger queries and eval cases | Hand, never shipped |
| `skills/` | Repo-level copy the Skills CLI reads (`npx skills add`) | `bun run skills:package` |
| `.agents/skills/` | Contributor skills, also the shared install path | Hand |
| `.claude/skills` | Symlink to `.agents/skills` for Claude Code | `bun run dev:links` |
| `.claude-plugin/`, `.cursor/rules/` | Native adapters | `bun run skills:adapters` |
| `tools/skills/` | Generator and checker | Code |

The shipped skills are `init` and `troubleshoot` (model-invoked) and `migrate-v13` (explicit only: it rewrites user code).

## Add or change a skill

1. Edit `SKILL.md`. The `name` must match the directory; the `description` is the trigger, so write it as an instruction ("Use when...") with the trigger words first, under 1024 characters.
2. Keep the body to what the agent would not know without it. Link docs by their installed path (`node_modules/@discord-selfbot/core/docs/...`), not a relative link that breaks when the skill is installed elsewhere.
3. Set `disable-model-invocation: true` only when the skill must never fire on its own.
4. Regenerate and check:

```bash
bun run skills:package
bun run skills:adapters
bun run docs:agent
bun run skills:check
```

## Evaluate

Follow the loop from [Evaluating skill output quality](https://agentskills.io/skill-creation/evaluating-skills) and [Optimizing skill descriptions](https://agentskills.io/skill-creation/optimizing-descriptions):

- **Triggering** (`evals/queries.json`): about 20 realistic queries, 8-10 that should trigger and 8-10 near-miss negatives. Each entry carries a fixed `split` of `train` or `validation` (60/40), and only train guides edits. Run each query 3 times; it passes above a 0.5 trigger rate.
- **Output quality** (`evals/evals.json`): realistic prompt, expected output, input files (`files`, empty when none; fixtures live under `evals/files/`), and assertions written after the first run. Run each case with the skill and without it, grade each assertion PASS or FAIL with evidence, and aggregate a benchmark. Record tokens and duration per run.
- Run each case in a clean context (a subagent) and write results outside the repo (or in a gitignored `*-workspace/` directory).
- Evals need a model, so they run by hand. They never run in CI and never ship in the package.

## Native adapters

`tools/skills/src/adapters.ts` generates the adapters from the package version:

- **Claude Code plugin**: `.claude-plugin/plugin.json` plus `.claude-plugin/marketplace.json`. Users run `claude plugin marketplace add xirothedev/discord.js-selfbot` and `claude plugin install discord-selfbot@xirothedev`.
- **Cursor rule**: `.cursor/rules/discord-selfbot.mdc`, always applied.

Every other agent installs the skills with the Skills CLI. Add an agent to the matrix only when its format can be validated mechanically; Antigravity, Codex, Copilot, and Gemini CLI are deferred.

## Checks

- `bun run skills:check`: frontmatter; relative links; installed docs paths, matched case-exactly against the docs corpus; the generated `skills/` tree; and the adapter invariants (kebab-case plugin name, matching marketplace entry, version, `./` source, valid JSON).
- `bun test tools/skills`: the generator and checker tests.
- `bun run docs:agent:check`: the agent docs corpus is current.
