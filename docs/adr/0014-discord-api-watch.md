# 0014: Weekly Discord API watch

Decisions recorded in `docs/agents/discord-api-watch.md` were made during the
grill-with-docs session for the weekly Discord API watch: one workflow with
scan and per-issue implement jobs instead of a label-triggered second
workflow (which would need a long-lived PAT because `GITHUB_TOKEN` events do
not trigger workflows), checkpoints committed to `main` after successful
publication instead of Actions cache, per-issue PRs (at most 10 automatic per
scan) instead of one weekly PR, and reuse of the self-hosted
`deepseek-local` model (DeepSeek V4.1 Flash) served by the local guard instead of a cloud model. Each choice trades
simplicity or model strength for scoped credentials, replay safety, and
independent reviewability; reversing any of them is a workflow redesign, not
a configuration tweak.