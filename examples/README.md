# Ported examples

Examples taken from real projects that used `discord.js-selfbot-v13`, refactored to `@discord-selfbot/core`.

Each folder keeps the upstream MIT license and a README that names the source repository and what changed. The code is rewritten for this library, not copied as-is.

| Example | Upstream | What it shows |
| --- | --- | --- |
| `stay-in-voice/` | [bimaindrawans/discord-self-stay](https://github.com/bimaindrawans/discord-self-stay) | Staying in a voice channel, a rich presence, and a Bun health endpoint. |
| `auto-react/` | [xFrogly/Discord-SelfBot](https://github.com/xFrogly/Discord-SelfBot) | A config-driven modular selfbot: auto-react, voice, and a logger. |

A third candidate, [cranedevs/token_manager](https://github.com/cranedevs/token_manager), was not ported. It logs in many accounts at once and mass-DMs guild members, which is against Discord's Terms of Service and not something this documentation should teach.

## Run

From the repository root, after `bun install`:

```sh
DISCORD_TOKEN=your-token bun run --cwd examples stay-in-voice
DISCORD_TOKEN=your-token bun run --cwd examples auto-react
```

Read each example's README for its environment variables.

## Rules for a port

- Keep the upstream `LICENSE` and link the source repository.
- Replace the v13 client with `Client` from `@discord-selfbot/core`.
- Prefer a built-in feature over an extra dependency: the voice manager instead of `@discordjs/voice`, `Bun.serve` instead of Express.
- Never commit a token. Read it from the environment; commit a `config.example.json` only.
- Refuse a project whose behavior is abusive or destructive.