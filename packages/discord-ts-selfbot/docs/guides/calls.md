# Calls

You get an outgoing ring in a DM or group DM, live call state, and a way to accept or cancel a message request.

## What it assumes

- [Voice and calls](../learn/voice-and-calls.md): the call state and the DM channel model.

## Steps

### 1. Ring a DM

```ts
import { Events } from '@discord-selfbot/core';

const channel = client.channels.cache.get('dm-channel-id');
if (!channel || channel.type !== 'DM') throw new Error('Not a DM channel.');

await channel.ring();
```

[DMChannel](../reference/structures/dm-channel.md) posts to `/channels/:id/call/ring`. The other user receives a normal Discord call notification.

### 2. Ring a group DM

```ts
if (channel.type !== 'GROUP_DM') throw new Error('Not a group DM.');

await channel.ring([userA, userB]);
```

[GroupDMChannel](../reference/structures/group-dm-channel.md) accepts a list of recipients. An empty list or no argument sends `recipients: null`, and Discord uses the default set.

### 3. Follow call state

```ts
client.on(Events.CALL_CREATE, (call) => {
  console.log(`Call in ${call.channelId}, ringing: ${call.ringing.size}`);
});

client.on(Events.CALL_UPDATE, (call) => {
  console.log(`Call region: ${call.region}`);
});

client.on(Events.CALL_DELETE, (call) => {
  console.log(`Call ended in ${call.channelId}.`);
});
```

The call state exposes `channelId`, `channel`, `region`, `ringing`, and `setRTCRegion(region)`.

### 4. Handle a message request

```ts
if (channel.messageRequest) {
  await channel.acceptMessageRequest(); // or channel.cancelMessageRequest()
}
```

`acceptMessageRequest()` sets the consent status and returns the updated channel. `cancelMessageRequest()` deletes the request and returns the channel.

### 5. Sync the voice state

```ts
channel.sync();
```

Use this after joining or leaving a call when the cache is stale. DM and group DM channels broadcast a `DM_UPDATE` voice state.

### 6. Interop with @discordjs/voice

DM and group DM channels expose `voiceAdapterCreator`, shaped like an adapter for `@discordjs/voice`. The fork tests the shape and the payload boundary; it does not bundle `@discordjs/voice`.

## Next

- [Voice](voice.md)
- [Recording](recording.md)
- [API: DMChannel](../reference/structures/dm-channel.md)
