# Skills as actions, with generated native adapters

**Status:** Accepted

## Context

The package ships version-matched agent docs through an `AGENTS.md` block (ADR 0005). Agents also need actions: set up a project, migrate from the v13 package, diagnose a failure. Agent clients disagree on packaging: the Agent Skills format is the open standard, while Claude Code has plugins and marketplaces, Cursor has rules, and Antigravity has plugins and skills of its own. Next.js's agent evaluation reports bundled documentation at a 100% pass rate against up to 79% for skill-based knowledge delivery, so skills must not become a second copy of the docs.

## Decision

1. **Skills carry actions, docs carry knowledge.** No skill restates a docs page; it links to it.
2. **Three shipped skills:** `init`, `migrate-v13`, and `troubleshoot`. `migrate-v13` is explicit-invocation only because it rewrites user code.
3. **The package is the source of truth** at `packages/discord-ts-selfbot/skills/`. The npm package ships it, so a consumer can run `npx skills sync`; a generated root `skills/` tree lets `npx skills add <repo>` work too.
4. **The Skills CLI is the default adapter.** It already writes each agent's native skills path. Native adapters are generated only where the format can be validated: Claude Code plugin and Cursor rule now.
5. **Contributor skills live in `.agents/skills/`**, the shared location, with `.claude/skills` symlinked to it.
6. **Evals follow Anthropic's loop:** trigger evals for model-invoked skills, output-quality evals by hand. Evals never ship and never run in CI.

## Considered options

- **Skills as the knowledge channel.** Rejected: bundled docs outperform them, and the corpus already exists.
- **Hand-written native adapters per agent.** Rejected: every adapter is a drift surface; one generator and one check keep them honest.
- **Per-agent copies of every skill.** Rejected: the shared `.agents/skills/` path plus links from the Skills CLI covers the agents without copies.
- **No symlink for Claude Code.** Rejected after choosing to fix the Windows checkout instead: one shared directory beats two copies.

## Consequences

- `skills:check` guards frontmatter, links, and generated trees; the agent corpus check stays separate.
- Adding an agent adapter is a row in the matrix, not a new copy of content.
- Windows contributors may need `core.symlinks` plus `bun run dev:links`.
