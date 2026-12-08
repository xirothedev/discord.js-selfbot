# Discord API watch automation

Weekly scan of Discord API changes: collect evidence, classify it into
independent **API changes**, open one issue per actionable change, implement
each issue in an isolated OpenCode job, verify the exact candidate commit with
the reusable CI workflow (cache bypassed), and open one ready-for-review PR
per issue. Merging and publishing stay manual.

## Triggers and modes

- Schedule: Mondays 02:00 UTC (`.github/workflows/discord-api-watch.yml`).
- Manual runs default to **dry-run**: collect and classify only; nothing is
  written to GitHub. Set `dry_run=false` on `main` to publish. Publishing from
  a non-`main` ref is rejected by the CLI as well as by the workflow guard.
- `issue` input retries one fully specified watch issue on its existing
  candidate branch when that branch exists; it never opens a second PR.
- `since` backfills from an explicit cutoff. Keep backfills to windows of at
  most 90 days: a one-year test produced 1,387 fragments / 10.4M characters
  before rename-aware diffing, which one classifying agent cannot read
  honestly in a single session. The 30-day bootstrap produced 160 fragments /
  528k characters after the fix.

## Sources

| Source | Detection |
| --- | --- |
| `discord/discord-api-docs` | SHA diff (`developers/**`, `docs/**`); renames are paired so tree relocations do not become delete+new evidence |
| `discord/discord-api-spec` | Structural OpenAPI diff; preview-only operations/schemas are kept, duplicates of stable are dropped |
| `discord-userdoccers/discord-userdoccers` (docs.discord.food) | SHA diff of `pages/**`; unofficial, reverse-engineered — issues say so explicitly |
| `discordjs/discord-api-types`, `discordjs/discord.js` | Releases since the checkpoint, as corroboration |

Discord status incidents are context only and never create issues. There is no
usable official changelog RSS; detection is commit-SHA based, never tag based
for `discord-api-docs`.

## Checkpoints, dedup, and labels

- `.github/discord-api-watch/state.json` stores the last processed head SHA
  per source. It advances only after every planned issue is published (or
  confirmed already covered), in a `[skip ci]` bot commit on `main`. A
  concurrent checkpoint change aborts the publish instead of overwriting.
- Each issue embeds a semantic fingerprint of its API-change identity. Before
  opening an issue, all existing issues and PRs from `github-actions[bot]`
  are searched for that fingerprint, so an interrupted scan replays safely.
- Labels: `api-change:breaking|support` and `api-surface:rest|gateway|client`,
  plus `ready-for-agent` (fully specified, auto-implemented; at most 10 per
  scan, breaking first, at most 3 concurrently) or `needs-triage`. Failed
  gates relabel the issue `ready-for-human` and update a single result
  comment; no PR is opened.

## Authority boundaries

- The classifying agent (`api-scan`) can only read and write
  `.api-watch/report.json`; it has no GitHub credential.
- The implementing agent (`api-implement`) works in a read-only job and can
  edit only the library, test harness, docs content, examples, changesets,
  and dependency manifests (lockfile included). Behavior changes require a
  regression test; symlinks, submodules, scripts/metadata in manifests, and
  out-of-scope paths are rejected by the trusted staging step.
- Only the staging/publish jobs hold write tokens. They push
  `agent/issue-<n>-discord-api`, re-verify the patch against the recorded
  base, and open the PR only when every reusable CI job passed uncached on
  that exact commit. The branch must still point at the verified commit when
  the PR is created.
- Harness tests validate the documented contract. They do **not** verify live
  Discord behavior; Discord Food material is unofficial and may be wrong.

## Secrets and model

`OPENCODE_API_KEY` (for the self-hosted `deepseek-local/DeepSeek-V4.1-Flash-1017` provider in
`opencode.json`) is the only repository secret this automation needs. The
model jobs receive it alone; GitHub tokens stay in the trusted jobs. Run
`scripts/setup-opencode-secret.sh` from the repo root to add it: the wizard
verifies the key against the endpoint before setting the secret.

## Known issue: root lint gate

On the pinned Bun 1.4.4, the root `lint` script (`bun lint ...`) resolves to
itself instead of a native linter and eventually exits 0 without linting.
This predates API watch (the reusable CI lint job has the same behavior on
`main`). API watch does not change that script; fixing it belongs to the
lint burn-down slice, after which the library's existing Oxlint findings
(about 92 at the time of writing) need their own cleanup PR. Until then, do
not read a green lint step as evidence that Oxlint ran.

## Local verification

```sh
bun install --frozen-lockfile
bun run --cwd tools/api-watch check
bun test tools/api-watch/tests ./.github/tests/discord-api-watch.test.ts
./node_modules/.bin/oxlint --max-warnings=0 tools/api-watch .github/tests
actionlint .github/workflows/discord-api-watch.yml .github/workflows/_discord-api-implement.yml
DRY_RUN=true GITHUB_REPOSITORY=xirothedev/discord.js-selfbot bun tools/api-watch/src/cli.ts publish-scan
```