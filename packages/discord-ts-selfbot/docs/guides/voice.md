# Voice

You get audio playing into a voice channel and a connection that disconnects without leaking sockets or processes.

## What it assumes

- [Voice and calls](../learn/voice-and-calls.md): the voice connection, dispatcher, and receiver.
- ffmpeg on `PATH` for transcoding and video.

## Steps

### 1. Join a channel

```ts
const channel = client.channels.cache.get('voice-channel-id');
if (!channel || channel.type !== 'GUILD_VOICE') throw new Error('Not a voice channel.');

const connection = await client.voice.joinChannel(channel, {
  selfMute: false,
  selfDeaf: false,
  selfVideo: false,
});

connection.on('ready', () => console.log(`Connected to ${connection.channel.name}.`));
connection.on('error', (error) => console.error('Voice error:', error));
```

### 2. Play audio

```ts
const dispatcher = connection.playAudio('/absolute/path/audio.mp3', { volume: 0.8 });
dispatcher.on('finish', () => console.log('Audio finished.'));
```

Use `type: 'opus'`, `'ogg/opus'`, or `'webm/opus'` to skip ffmpeg for encoded streams. `playStream(stream, { type })` takes a stream, and `playVideo(path, { fps, bitrate })` plays video when ffmpeg has the H.264 encoder.

### 3. Disconnect

```ts
connection.disconnect();
```

For shutdown:

```ts
process.once('SIGINT', () => {
  client.voice.connection?.disconnect();
  client.destroy();
  process.exit(0);
});
```

## Limits

- The voice engine is tested at the payload boundary, not full codec coverage.
- Some container and codec combinations need explicit ffmpeg arguments.
- Video streaming depends on upload bandwidth and CPU.

## Next

- [Calls](calls.md)
- [Recording](recording.md)
- [API: ClientVoiceManager](../reference/voice/client-voice-manager.md)
