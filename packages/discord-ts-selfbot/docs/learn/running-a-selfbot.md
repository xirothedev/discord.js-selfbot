# Running a selfbot

## The problem

The client works for an hour, then a handler rejects, the process exits, and the account goes offline. Or worse: the process stays up but a loop keeps deleting messages. A selfbot that runs for days needs different habits than a script that runs once.

## Errors do not stop the gateway

A rejected event handler is not a gateway failure. The gateway keeps the session; the rejection can still become an unhandled rejection and kill the process.

```ts
client.on(Events.MessageCreate, async (message) => {
  try {
    await handle(message);
  } catch (error) {
    console.error('Handler failed:', error);
  }
});
```

Catch inside every async handler, or install a process-level boundary that logs and shuts down deliberately. Do not swallow silently: an error you cannot see is an error you cannot fix.

```ts
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
```

## Reconnects

The gateway reconnects on its own. `client.ws.status` reports the current [Status](../reference/utilities/status.md), and `Events.ShardDisconnect` and `Events.ShardReconnecting` tell you when it changes. Do not call `login()` again on a live client; the session manager handles reconnects.

## Shutdown

```ts
let closing = false;

async function shutdown() {
  if (closing) return;
  closing = true;
  client.voice.connection?.disconnect();
  client.destroy();
  process.exit(0);
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
```

`Client#destroy` closes the gateway and clears timers. Disconnect voice first; it has its own socket. `destroy()` does not log the account out.

## Guards for destructive actions

Anything that deletes, leaves, kicks, or changes public state gets a guard:

```ts
if (!message.content.startsWith('!leave ')) return;
if (message.author?.id !== ownerId) return;
if (message.guild?.id !== expectedGuildId) return;

await message.guild.leave();
```

Check the actor, the target, and the expected environment. A selfbot runs with your full account permissions, so the guard is the only thing between a typo and a lost guild.

## Logging

Log the event, the ids, and the error. Never log the token or a raw request header.

```ts
console.log(`[${new Date().toISOString()}] ${message.guild?.id}/${message.channel.id}: ${message.content}`);
```

## The complete shape

```ts
import { Client, Events } from '@discord-selfbot/core';
import type { Message } from '@discord-selfbot/core';

const token = process.env.DISCORD_TOKEN;
if (!token) throw new Error('Set DISCORD_TOKEN.');

const client = new Client();
let closing = false;

async function handle(message: Message) {
  if (message.author?.id === client.user?.id) return;
  if (message.content === '!ping') await message.reply('Pong!');
}

client.on(Events.MessageCreate, (message) => {
  handle(message).catch((error) => console.error('Handler failed:', error));
});

client.on(Events.Error, (error: Error) => console.error('Client error:', error));

function shutdown() {
  if (closing) return;
  closing = true;
  client.voice.connection?.disconnect();
  client.destroy();
  process.exit(0);
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

await client.login(token);
```

## Where to go next

You have the whole map: account, client, structures, messages, guilds, interactions, presence, voice, REST, and operation. [Guides](../guides/messages.md) turn each area into a task, and the [API reference](../reference/index.md) has the exact member for every export.
