# Quick start: gateway client

You get a running selfbot: it logs in with a user token, prints its tag, replies `Pong!` to `!ping`, and shuts down on Ctrl+C.

> **Selfbots carry account risk**
>
> Using a user account with the Discord API is against Discord's Terms of Service. Run this on an account you can afford to lose. Read [what a selfbot is](../learn/what-is-a-selfbot.md) first.

<a id="requirements" />

## Before you start

- Bun 1.4.4 or newer, or Node.js 22 or newer.
- A Discord user token. This is not a bot token.

<a id="install" />
<a id="project-layout" />

## 1. Create a project

```sh
mkdir my-selfbot
cd my-selfbot
bun init -y
bun add @discord-selfbot/core
```

On Node, use `npm install @discord-selfbot/core` instead.

## 2. Put the token in the environment

```sh
export DISCORD_TOKEN=your-user-token
```

Never commit the token. [Token safety](../learn/what-is-a-selfbot.md#the-user-token) lists the rules.

<a id="minimal-client" />
<a id="import" />

## 3. Write the client

```ts title="index.ts" ts check
import { Client, Events } from '@discord-selfbot/core';
import type { Message } from '@discord-selfbot/core';

const token = process.env.DISCORD_TOKEN;
if (!token) throw new Error('Set DISCORD_TOKEN.');

const client = new Client();

client.once(Events.CLIENT_READY, (readyClient: Client<true>) => {
  console.log(`Logged in as ${readyClient.user.tag}.`);
});

client.on(Events.MessageCreate, async (message: Message) => {
  if (message.author?.id === client.user?.id) return;

  if (message.content === '!ping') {
    await message.reply('Pong!');
  }
});

client.on(Events.Error, (error: Error) => {
  console.error('Client error:', error);
});

process.once('SIGINT', () => {
  client.destroy();
  process.exit(0);
});

await client.login(token);
```

<a id="verify-the-install" />

## 4. Run it

```sh
bun run index.ts
```

On Node, run the compiled JavaScript or use the JavaScript version in [apps/examples-js](https://github.com/xirothedev/discord.js-selfbot/tree/main/apps/examples-js).

Send `!ping` from another account to any channel the account can see. The client replies `Pong!`.

<a id="what-happens-on-login" />

## What just happened

- `new Client()` created the client. The [client](../learn/the-client.md) owns the gateway connection, the REST layer, the caches, and the voice manager.
- `client.login(token)` opened a gateway session and identified the account.
- `Events.CLIENT_READY` fired once, after the caches were populated. See [Events](../reference/utilities/events.md).
- `Events.MessageCreate` delivered a message from the gateway. The handler ignored the account's own messages and replied.
- `client.destroy()` closed the gateway and cleared timers. It does not log the account out.

<a id="shut-down" />

## Next

- [Quick start: REST-only](rest.md) if you only need HTTP calls.
- [Quick start: webhook](webhook.md) if you post through a webhook.
- [Learn: what a selfbot is](../learn/what-is-a-selfbot.md) to understand the account model.
- [Guide: messages](../guides/messages.md) for send, edit, react, and search.
