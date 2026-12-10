# Errors

You get a triage path for every REST failure: what it is, whether to retry, and what to fix instead.

## What it assumes

- [REST and rate limits](../learn/rest-and-rate-limits.md#errors): the four error classes.

## Steps

### 1. Classify the error

```ts
import { DiscordAPIError, HTTPError, MissingTokenError, RateLimitError } from '@discord-selfbot/core';

try {
  await client.api.users('@me').get();
} catch (error) {
  if (error instanceof DiscordAPIError) console.log('Discord said no:', error.httpStatus, error.code);
  else if (error instanceof HTTPError) console.log('No usable response:', error.status, error.retryable);
  else if (error instanceof RateLimitError) console.log('Still limited:', error.retryAfter);
  else if (error instanceof MissingTokenError) console.log('Fix the stored token.');
  else throw error;
}
```

`status` is the HTTP status. `code` is Discord's JSON code, or a synthetic `500` when no JSON exists. Do not mix them.

### 2. Decide whether to retry

`HTTPError.retryable` is `true` for network failures, timeouts, and 5xx. It is `false` for 4xx and body parse failures.

| Case | retryable |
| --- | --- |
| Timeout or connection reset | `true` |
| `500`-`599` after `retryLimit` | `true` |
| `401`, `403`, or a proxy HTML error page | `false` |
| `429` past `maxRateLimitRetries` (throws `RateLimitError`) | n/a |

### 3. Keep the original cause

`cause` holds the original error for network and parse failures. Log it; do not discard it.

### 4. Fix a missing token

[MissingTokenError](../reference/rest/missing-token-error.md) (`code: 'TOKEN_MISSING'`) is thrown before any HTTP is sent. It is terminal. An empty or missing stored token is the usual cause.

### 5. Handle a non-JSON 401

A non-JSON `401` from a proxy page is an [HTTPError](../reference/rest/http-error.md) with `status: 401` and `retryable: false`. It never looks like a `500`; the parse-fail path keeps `res.status`.

## Next

- [REST-only use](rest-only.md)
- [Rate limits](rate-limits.md)
- [API: HTTPError](../reference/rest/http-error.md)
