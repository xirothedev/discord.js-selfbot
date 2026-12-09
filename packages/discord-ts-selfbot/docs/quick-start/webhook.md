# Quick start: webhook

You get a script that posts a message through a webhook URL. A webhook needs no user token and opens no gateway connection.

## 1. Install

```sh
bun add @discord-selfbot/core
```

## 2. Set the webhook URL

```sh
export DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
```

Treat the URL like a password: anyone who has it can post to the channel.

## 3. Write the script

```ts title="webhook.ts" ts check
import { WebhookClient } from '@discord-selfbot/core';

const url = process.env.DISCORD_WEBHOOK_URL;
if (!url) throw new Error('Set DISCORD_WEBHOOK_URL.');

const webhook = new WebhookClient({ url });

await webhook.send('Hello from @discord-selfbot/core.');
webhook.destroy();
```

`new WebhookClient({ id, token })` works too, when you have the two parts instead of the URL.

## 4. Run it

```sh
bun run webhook.ts
```

## What just happened

- [WebhookClient](../reference/client/webhook-client.md) is a client that carries a webhook identity instead of a gateway session.
- `send()` posts one message and resolves with the API message payload.
- `destroy()` releases the REST resources.

## Next

- [Quick start: gateway client](client.md) for a real user-account client.
- [API: Webhook](../reference/structures/webhook.md) for the webhook structure.
