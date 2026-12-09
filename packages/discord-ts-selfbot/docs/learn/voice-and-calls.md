# Voice and calls

## The problem

You want the account to join a voice channel, play a file, leave cleanly, and ring a friend in a DM. Voice is a second connection with its own socket, UDP handshake, and audio pipeline, so it fails differently from the gateway.

## The voice connection

A **voice connection** is created by [ClientVoiceManager](../reference/voice/client-voice-manager.md). It owns the voice WebSocket, the UDP socket, the dispatcher, and the receiver.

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

`joinChannel()` resolves after the voice gateway and UDP handshake finish. It rejects on failure and clears `client.voice.connection`.

## Playing audio

```ts
const dispatcher = connection.playAudio('/absolute/path/audio.mp3', { volume: 0.8 });
dispatcher.on('finish', () => console.log('Audio finished.'));
```

The **voice dispatcher** accepts a file path or a `Readable`. With an unknown type it uses ffmpeg to transcode. Pass `type: 'opus'`, `'ogg/opus'`, or `'webm/opus'` to skip ffmpeg for already-encoded streams. `playStream()` is the same operation for stream input, and `playVideo()` handles video when ffmpeg has the encoder.

## Receiving audio

The receiver turns incoming RTP into streams:

```ts
import { createWriteStream } from 'node:fs';

const stream = connection.receiver.createStream(user, {
  mode: 'pcm',
  end: 'silence',
});

stream.pipe(createWriteStream('audio.pcm'));
stream.once('end', () => console.log('Recording finished.'));
```

`mode: 'opus'` keeps raw packets; `mode: 'pcm'` decodes to 48 kHz stereo. `end: 'silence'` stops after silence, `end: 'manual'` stops on `stream.destroy()`.

Video recording goes through a [Recorder](../reference/voice/recorder.md) and ffmpeg. The [recording guide](../guides/recording.md) covers the arguments and cleanup.

## Disconnecting

```ts
connection.disconnect();
```

This sends the voice disconnect packet, closes the UDP socket, ends the dispatcher, and emits `disconnect`. The manager clears its reference, so the next `joinChannel()` creates a new connection.

For shutdown, disconnect voice before the client:

```ts
process.once('SIGINT', () => {
  client.voice.connection?.disconnect();
  client.destroy();
  process.exit(0);
});
```

## Calls in DMs

A **call state** describes a DM or group DM call. It arrives through `CALL_CREATE`, `CALL_UPDATE`, and `CALL_DELETE`:

```ts
client.on(Events.CALL_CREATE, (call) => {
  console.log(`Call in ${call.channelId}, ringing: ${call.ringing.size}`);
});

client.on(Events.CALL_DELETE, (call) => {
  console.log(`Call ended in ${call.channelId}.`);
});
```

To ring someone:

```ts
const dm = client.channels.cache.get('dm-channel-id');
if (!dm || dm.type !== 'DM') throw new Error('Not a DM channel.');
await dm.ring();
```

A [GroupDMChannel](../reference/structures/group-dm-channel.md) rings a list of recipients; an empty list asks Discord to use the default set.

## Message requests

A DM from a stranger can arrive as a message request. A [DMChannel](../reference/structures/dm-channel.md) exposes it:

```ts
if (dm.messageRequest) {
  await dm.acceptMessageRequest(); // or dm.cancelMessageRequest()
}
```

## Limits

- The voice engine is tested at the payload boundary: join packets, state transitions, input validation, and disconnect cleanup.
- Full codec coverage is future work. Some container and codec combinations need explicit ffmpeg arguments.
- Streaming video is sensitive to upload bandwidth and CPU.

## Next

- [REST and rate limits](rest-and-rate-limits.md)
- [Guide: voice](../guides/voice.md)
- [Guide: calls](../guides/calls.md)
