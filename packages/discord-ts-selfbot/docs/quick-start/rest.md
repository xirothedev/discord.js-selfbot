# Quick start: REST-only

You get a script that authenticates a user token over HTTP, reads the account, and exits. No gateway connection opens.

## 1. Install and set the token

```sh
bun add @discord-selfbot/core
export DISCORD_TOKEN=your-user-token
```

## 2. Write the script

```ts title="rest.ts" ts check
import { createRestClient } from '@discord-selfbot/core';

const token = process.env.DISCORD_TOKEN;
if (!token) throw new Error('Set DISCORD_TOKEN.');

const client = createRestClient({ token });

const me = await client.api.users('@me').get<{ id: string; username: string }>();
console.log(`Authenticated as ${me.username} (${me.id}).`);

const guilds = await client.rest.request<{ id: string; name: string }[]>(
  'get',
  '/users/@me/guilds'
);
console.log(`In ${guilds.length} guilds.`);

client.destroy();
```

## 3. Run it

```sh
bun run rest.ts
```

## What just happened

- [createRestClient](../reference/client/create-rest-client.md) created a [Client](../reference/client/client.md), set the token, and skipped `login()`. `login()` always opens the gateway.
- `client.api.users('@me').get()` called a typed route.
- `client.rest.request()` sent a raw path with a method and options. See [REST and rate limits](../learn/rest-and-rate-limits.md) for the transport and retry model.
- `client.destroy()` closed the REST dispatcher and its timers.

## Next

- [Quick start: gateway client](client.md) when you need events.
- [Guide: REST-only use](../guides/rest-only.md) for typed routes, API versions, and shutdown.
- [Guide: errors](../guides/errors.md) to tell a 401 from a 500.
