# REST and rate limits

## The problem

A request fails. Was it a bad token, a missing permission, a rate limit, or a Discord outage? Retrying a 401 never helps, retrying a 500 sometimes does, and a 429 has an exact delay. You need to tell them apart.

```ts
await client.api.users('@me').get(); // throws - which error?
```

## The REST transport

**REST** is the HTTP API at `discord.com/api`. The **REST transport** is the whole HTTP path for one client: the `fetch` function, the REST dispatcher, the proxy setting, and the cookie jar. Every gateway action and every manager `fetch()` ultimately goes through it.

The [REST-only quick start](../quick-start/rest.md) shows the shortest path. The [Client](../reference/client/client.md) already owns a REST manager at `client.rest`.

## Requests and options

`client.rest.request()` takes a method, a path, and optional [RequestOptions](../reference/index.md):

```ts
const guilds = await client.rest.request<{ id: string; name: string }[]>(
  'get',
  '/users/@me/guilds',
  { version: 10 }
);
```

The options that matter most:

| Field | Use |
| --- | --- |
| `route` | Rate-limit bucket. Derived from the path when empty. |
| `version` | API version for this request. Falls back to `http.version`. |
| `versioned` | `false` skips the `/v9` prefix. |
| `auth` | `false` sends no `Authorization` header. |
| `query` | Query object. `null` and `undefined` values are dropped. |
| `data` | JSON body. |
| `files` | Attachments, sent as multipart form data. |
| `headers` | Extra headers, replacing defaults per key. |
| `reason` | Audit log reason, sent as `X-Audit-Log-Reason`. |

## API versions

The default is v9. One client can read both v9 and v10 by passing `version` per request:

```ts
const profile = await client.api.users('@me').profile.get({ version: 9 });
const voice = await client.rest.request('get', '/voice/regions', { version: 10 });
```


> **Aside: Why v9 is the default**
>
> The fork descends from a v13-era selfbot, and the default API version is part of the client signature it sends to Discord. Changing it changes behavior. Keep the default unless an endpoint needs another version.


## Errors

The REST layer throws four error classes:

| Class | When |
| --- | --- |
| [DiscordAPIError](../reference/rest/discord-api-error.md) | Discord answered with a JSON error. |
| [HTTPError](../reference/rest/http-error.md) | No JSON to parse, or no response at all. |
| [RateLimitError](../reference/rest/rate-limit-error.md) | The 429 retry bound was reached, or `rejectOnRateLimit` matched. |
| [MissingTokenError](../reference/rest/missing-token-error.md) | No usable token. Thrown before HTTP. Never retried. |

```ts
import { DiscordAPIError, HTTPError } from '@discord-selfbot/core';

try {
  await client.api.users('@me').get();
} catch (error) {
  if (error instanceof DiscordAPIError) {
    console.log(error.httpStatus, error.code); // 403, 50013
  }
  if (error instanceof HTTPError) {
    console.log(error.status, error.retryable);
  }
}
```

`status` is the HTTP status. `code` is Discord's JSON code, or a synthetic `500` when no JSON exists. Do not mix them. `HTTPError.retryable` is `true` for network failures, timeouts, and 5xx; it is `false` for 4xx and body parse failures.

## Rate limits

One request handler serves one route bucket. The bucket comes from `route` or from the path, so two callers that omit `route` can still share a bucket.

A 429 waits and retries the same request, up to a bound:

```ts
const client = new Client({ maxRateLimitRetries: 2 });
```

The default is `2`. When the bound is reached, the request throws [RateLimitError](../reference/rest/rate-limit-error.md) instead of waiting again. `0` throws on the first 429.

The error carries the exact numbers:

| Field | Meaning | Unit |
| --- | --- | --- |
| `timeout` | Time to wait before retry | ms |
| `retryAfter` | Exact backoff for this hit | ms |
| `remaining` | Requests left in the bucket, when known | count |
| `reset` | Bucket reset time, when known | epoch ms |
| `scope` | `'global'`, `'route'`, or `'sublimit'` | - |
| `limit` | Bucket limit, when known | count |

All time fields are milliseconds. `restTimeOffset` (default `500`) is added to 429-derived timeouts to cover clock skew.

To throw instead of waiting:

```ts
const client = new Client({ rejectOnRateLimit: ['/channels'] });
```

`rejectOnRateLimit` accepts route prefixes or a function. A match throws `RateLimitError` before waiting, and the `RateLimit` event still fires.

## Proxies

Proxy settings live on the client:

```ts
const client = new Client({ http: { agent: 'socks5://proxy.local:1080' } });
console.log(client.rest.getProxyUri());
```

`http.agent` accepts a string, a `URL`, or `{ uri }`. `http://` and `https://` use an HTTP proxy; `socks5://` and `socks5h://` use SOCKS5. The transport is built on `node:net` and `node:tls` on both Bun and Node, so it behaves the same on both. Set `http.fetch` to replace the transport; the package wraps it with the cookie jar. [createProxyFetch](../reference/rest/create-proxy-fetch.md) and [parseProxyUrl](../reference/rest/parse-proxy-url.md) are the pieces underneath.

## What this unlocks

You can handle failure precisely. The last page puts everything together for a process that runs for a long time.

## Next

- [Running a selfbot](running-a-selfbot.md)
- [Guide: errors](../guides/errors.md)
- [Guide: rate limits](../guides/rate-limits.md)
- [Guide: proxies](../guides/proxies.md)
