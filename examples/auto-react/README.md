# auto-react

Ported from [xFrogly/Discord-SelfBot](https://github.com/xFrogly/Discord-SelfBot) (MIT). The upstream is a small modular selfbot: a config file selects handlers for voice and automatic reactions.

## What changed

- `discord.js-selfbot-v13` to `@discord-selfbot/core`, with `Client` and `Events`.
- `@discordjs/voice` `joinVoiceChannel` to `client.voice.joinChannel`.
- `checkUpdate: false` removed; this library has no update check.
- CommonJS to ESM TypeScript, and the token moved from `config.json` to `DISCORD_TOKEN`.

## Run

```sh
cp examples/auto-react/config.example.json examples/auto-react/config.json
DISCORD_TOKEN=your-token bun run --cwd examples auto-react
```

Edit `config.json`: map a user id to the emoji to react with, and enable voice with a channel id. `config.json` is ignored by git; only the example is committed.