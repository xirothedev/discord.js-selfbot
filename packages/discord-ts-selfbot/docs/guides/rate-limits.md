# Rate limits

You get a client that retries a bounded number of 429s, exposes the exact delay, and can throw instead of waiting on selected routes.

## What it assumes

- [REST and rate limits](../learn/rest-and-rate-limits.md#rate-limits): buckets and the retry model.

## Steps

### 1. Choose the retry bound

```ts
const client = new Client({ maxRateLimitRetries: 2 });
```

The default is `2`. When the bound is reached, the request throws [RateLimitError](../reference/rest/rate-limit-error.md) instead of waiting again. `0` throws on the first 429.

### 2. Read the delay from the error

```ts
try {
  await client.api.channels(id).messages.post({ data: { content: 'hello' } });
} catch (error) {
  if (error instanceof RateLimitError) {
    console.log(error.retryAfter, error.scope, error.remaining);
  }
}
```

`retryAfter` equals the sublimit delay when the hit is a sublimit, otherwise `timeout`. All time fields are milliseconds. `restTimeOffset` (default `500`) is added to 429-derived timeouts as clock-skew cover. The full field table is in [Learn](../learn/rest-and-rate-limits.md#rate-limits).

### 3. Reject instead of waiting

```ts
const client = new Client({ rejectOnRateLimit: ['/channels'] });
```

`rejectOnRateLimit` accepts route prefixes or a function. A match throws `RateLimitError` before waiting. The `RateLimit` event still fires.

### 4. Cap the global budget

```ts
const client = new Client({ restGlobalRateLimit: 50 });
```

`0` (the default) means no client-side global cap. A positive number decrements a shared budget per request. Global waits are shared through `manager.globalDelay`.

## Next

- [Errors](errors.md)
- [Proxies](proxies.md)
- [API: RateLimitError](../reference/rest/rate-limit-error.md)
