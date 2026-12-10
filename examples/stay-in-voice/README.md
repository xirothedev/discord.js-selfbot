# stay-in-voice

Ported from [bimaindrawans/discord-self-stay](https://github.com/bimaindrawans/discord-self-stay) (MIT). The upstream project joined a voice channel on an interval, published a rich presence, and ran an Express server so a host could ping it.

## What changed

- `discord.js-selfbot-v13` to `@discord-selfbot/core`, with `Client` and `Events`.
- `@discordjs/voice` `joinVoiceChannel` to `client.voice.joinChannel`.
- Express and `request` to `Bun.serve`, and only when `PORT` is set.
- The token comes from `DISCORD_TOKEN`, not a hardcoded string.

## Run

```sh
DISCORD_TOKEN=your-token VOICE_CHANNEL_ID=123 PORT=3000 bun run --cwd examples stay-in-voice
```

`VOICE_CHANNEL_ID` is required. `PORT` is optional. `RPC_APPLICATION_ID` fills the rich presence application id.

The account stays in the channel and rejoins five seconds after a voice disconnect. Ctrl+C disconnects voice and destroys the client.