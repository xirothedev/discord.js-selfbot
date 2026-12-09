# Recording

You get an audio recording stream and a video recorder that stops ffmpeg cleanly.

## What it assumes

- [Voice and calls](../learn/voice-and-calls.md): the voice connection and receiver.
- `ffmpeg` on `PATH`, an active receiver, and disk space for the output.

Recording is CPU and network intensive. A video recording needs a stable upload and a machine that keeps up with the codec.

## Steps

### 1. Record audio

```ts
import { createWriteStream } from 'node:fs';

const stream = connection.receiver.createStream(user, {
  mode: 'pcm',
  end: 'silence',
});

stream.pipe(createWriteStream('audio.pcm'));
stream.once('end', () => console.log('Audio recording finished.'));
```

`createStream` accepts:

- `mode: 'opus'` for raw Opus packets, or `mode: 'pcm'` for decoded 48 kHz stereo.
- `end: 'silence'` to stop after silence, or `end: 'manual'` to stop on `stream.destroy()`.
- `paddingSilence` to pad missing packets with silence.

### 2. Record video

```ts
const recorder = connection.receiver.createVideoStream(user, 'video.mkv');

recorder.once('ready', () => console.log('Recorder ready.'));
recorder.once('closed', () => console.log('Recorder closed.'));

setTimeout(() => recorder.stop(), 30_000);
```

[Recorder](../reference/voice/recorder.md) writes through ffmpeg into a Matroska container. It rejects with `VOICE_USER_NOT_STREAMING` when the user is not streaming.

### 3. Stop cleanly

```ts
recorder.stop();
```

`Recorder#stop` ends stdin, kills ffmpeg, ends the output stream, and removes the recorder from the receiver. `Recorder#destroy` searches for the ffmpeg process and kills it, which helps when `stop()` did not find the child.

### 4. Test without ffmpeg

The recorder accepts injectable `spawn`, `findProcess`, and `killProcess` functions. The test suite injects fakes, so it never spawns ffmpeg or touches the OS.

## Limits

- The recorder is a proof of concept. Long recordings or very high resolutions may drop frames.
- ffmpeg must support the selected H.264 or H.265 encoder.
- Always stop the recorder before disconnecting voice.

## Next

- [Voice](voice.md)
- [API: Recorder](../reference/voice/recorder.md)
- [API: ClientVoiceManager](../reference/voice/client-voice-manager.md)
