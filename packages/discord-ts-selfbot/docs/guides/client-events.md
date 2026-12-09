# Client and events

You get a client with the right options, handlers for the events you care about, and a shutdown path that closes the gateway.

## What it assumes

- [The client](../learn/the-client.md): the gateway session, events, ready, status, and partials.

## Steps

### 1. Create the client

```ts
import { Client, Events, Partials } from '@discord-selfbot/core';
import type { PartialTypes } from '@discord-selfbot/core';

const partials = [Partials.Channel, Partials.Message, Partials.Reaction] as unknown as PartialTypes[];

const client = new Client({
  partials,
  presence: {
    status: 'online',
    activities: [{ name: '@discord-selfbot/core', type: 'WATCHING' }],
  },
});
```

`ClientOptions` also accepts REST, WebSocket, and HTTP overrides. Most selfbots need only `partials` and `presence`.

### 2. Handle the events you use

```ts
client.once(Events.CLIENT_READY, (readyClient: Client<true>) => {
  console.log(`Ready as ${readyClient.user.tag}.`);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.partial) await message.fetch();
  if (message.content === '!ping') await message.reply('Pong!');
});
```

Use `once` for ready and `on` for everything that repeats. Register one handler per event name; `Events.CLIENT_READY` and its v14 alias `Events.ClientReady` are the same event.

### 3. Read the connection status

```ts
import { Status } from '@discord-selfbot/core';

console.log(`Gateway: ${Status[client.ws.status] ?? 'unknown'}`);
```

Listen for `Events.ShardDisconnect` and `Events.ShardReconnecting` if you need to react to reconnects.

### 4. Handle errors

```ts
client.on(Events.Error, (error) => console.error('Client error:', error));
client.on(Events.Warn, (warning) => console.warn('Client warning:', warning));
```

Wrap async handlers in `try/catch` so a rejection does not become an unhandled rejection. See [running a selfbot](../learn/running-a-selfbot.md#errors-do-not-stop-the-gateway).

### 5. Shut down

```ts
process.once('SIGINT', () => {
  client.destroy();
  process.exit(0);
});
```

`Client#destroy` closes the gateway and clears timers. It does not log the account out.

## Next

- [Messages](messages.md)
- [API: Client](../reference/client/client.md)
- [API: Events](../reference/utilities/events.md)
