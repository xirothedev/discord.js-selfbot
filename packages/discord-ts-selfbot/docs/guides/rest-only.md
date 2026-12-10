# REST-only use

You get a client that makes HTTP requests without ever opening the gateway.

## What it assumes

- [REST and rate limits](../learn/rest-and-rate-limits.md): the transport, request options, and error classes.
- [Quick start: REST-only](../quick-start/rest.md) if you just want the shortest working script.

## Steps

### 1. Create the client

```ts
import { createRestClient } from '@discord-selfbot/core';

const client = createRestClient({ token: process.env.DISCORD_TOKEN ?? '' });

const me = await client.api.users('@me').get<{ id: string }>();
console.log(me.id);

client.destroy();
```

[createRestClient](../reference/client/create-rest-client.md) sets `client.token` after stripping a `Bot ` or `Bearer ` prefix. It never connects the gateway. `login()` always does, so skip it.

Direct assignment works too:

```ts
import { Client } from '@discord-selfbot/core';

const client = new Client();
client.token = process.env.DISCORD_TOKEN ?? '';
```

### 2. Make typed requests

```ts
const guilds = await client.rest.request<{ id: string }[]>('get', '/users/@me/guilds');
```

`client.rest.request()` takes a method, a path, and [RequestOptions](../reference/index.md). The typed router (`client.api.users('@me').get<T>()`) calls the same method. Prefer the router for Discord routes and `request()` for raw paths.

### 3. Mix API versions

```ts
const profile = await client.api.users('@me').profile.get({ version: 9 });
const voice = await client.rest.request('get', '/voice/regions', { version: 10 });
```

The default is v9. Pass `version` per request when an endpoint needs another one.

### 4. Shut down

```ts
client.destroy();
```

This closes the REST dispatcher, clears queued handlers, and stops the sweep timer. It does not log the account out.

## Next

- [Proxies](proxies.md)
- [Rate limits](rate-limits.md)
- [Errors](errors.md)
