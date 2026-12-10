# The client

## The problem

You need one object that holds the connection, the caches, and the HTTP layer, and you need to know when the account is actually usable. Creating a client is not the same as being logged in.

```ts
const client = new Client();
client.channels.cache.get('123'); // empty: nothing has arrived yet
```

The cache is empty until the gateway delivers the first payloads. Code that runs before that point sees nothing.

## The client object

`Client` is the hub: it owns the gateway connection, the REST manager, the caches, and the voice manager. Most of the library hangs off it: `client.guilds`, `client.channels`, `client.users`, `client.rest`, `client.voice`.

`ClientOptions` configures it. Most selfbots need only a few options:

```ts
import { Client, Partials } from '@discord-selfbot/core';
import type { PartialTypes } from '@discord-selfbot/core';

const partials = [Partials.Channel, Partials.Message, Partials.Reaction] as unknown as PartialTypes[];

const client = new Client({
  partials,
  presence: { status: 'online' },
});
```

## The gateway session

The **gateway** is the Discord WebSocket connection. It delivers events such as `MESSAGE_CREATE`, `READY`, and `CALL_CREATE`. The client maps them to [Events](../reference/utilities/events.md) names.

`client.login(token)` starts the session:

1. The token is validated.
2. The WebSocket opens and identifies the account.
3. Discord sends `READY`.
4. The client caches the user, guilds, channels, and sessions.
5. The ready event fires.

`login()` resolves after the session is established. It does not resolve on every reconnect.

## Events

`Events` is a plain object of string names. The v14 alias and the legacy constant point at the same event:

```ts
client.once(Events.CLIENT_READY, onReady);
client.once(Events.ClientReady, onReady); // v14 alias
```

Register one handler, not both.

Common events:

| Event | When it fires |
| --- | --- |
| `Events.CLIENT_READY` | The session is ready and caches are populated. |
| `Events.MessageCreate` | A message is created in a cached channel. |
| `Events.MessageUpdate` | A message is edited or its embeds change. |
| `Events.MessageDelete` | A message is deleted. |
| `Events.PresenceUpdate` | A guild member changes presence. |
| `Events.InteractionCreate` | A slash command, button, or modal is used. |
| `Events.Error` | The client emits an error. |
| `Events.Warn` | A recoverable warning. |
| `Events.RateLimit` | A REST request hits a rate limit. |

The full list is in the [Events reference](../reference/utilities/events.md).

## Ready and the first code

Wait for the ready event before touching caches:

```ts
client.once(Events.CLIENT_READY, (readyClient: Client<true>) => {
  console.log(`Logged in as ${readyClient.user.tag}.`);
  console.log(`${readyClient.guilds.cache.size} guilds cached.`);
});

await client.login(process.env.DISCORD_TOKEN);
```

The `Client<true>` type marks a client whose `user` is available. Handlers outside the ready event see `client.user` as possibly undefined.

## Connection status

`client.ws.status` is a numeric [Status](../reference/utilities/status.md) value:

```ts
import { Status } from '@discord-selfbot/core';

const label = Status[client.ws.status] ?? 'unknown';
console.log(`Gateway: ${label}`);
```


> **Aside: Sharding**
>
> A very large account can be split across shards. The [ShardingManager](../reference/sharding/sharding-manager.md) spawns shard processes, and each one owns a [Shard](../reference/sharding/shard.md) or [WebSocketShard](../reference/client/web-socket-shard.md). A personal selfbot does not need sharding.


## Partials

A **partial** is a structure the client received without its full data, because it was not cached. Partials let the client receive events for those structures. Enable only the ones you need, and fetch the object before reading its fields.

```ts
client.on(Events.MessageCreate, async (message) => {
  if (message.partial) await message.fetch();
  console.log(message.content);
});
```

Partials are covered with caches in [structures and caches](structures-and-caches.md).

## Shutting down

```ts
process.once('SIGINT', () => {
  client.destroy();
  process.exit(0);
});
```

`Client#destroy` closes the gateway and clears timers. It does not log the account out of Discord. A process that exits without destroying leaves the session to time out on Discord's side.

## What this unlocks

The client gives you events. The objects those events carry are structures backed by caches.

## Next

- [Structures and caches](structures-and-caches.md)
- [Guide: client and events](../guides/client-events.md)
