# Proxies

You get every REST request on one client going through one proxy, with credentials when the proxy needs them.

## What it assumes

- [REST and rate limits](../learn/rest-and-rate-limits.md#proxies): the REST transport.

## Steps

### 1. Set the proxy on the client

```ts
const client = new Client({
  http: { agent: 'http://proxy.local:8080' },
});
```

`http.agent` accepts a string, a `URL`, or `{ uri: string }`. Every REST request on that client uses it.

### 2. Pick the scheme

| Scheme | Transport |
| --- | --- |
| `http://`, `https://` | HTTP proxy. Absolute-form forward, plus `CONNECT` for `https` targets. |
| `socks5://`, `socks5h://` | SOCKS5 proxy. Built-in `CONNECT` transport. |

```ts
http: { agent: 'http://user:pass@proxy.local:8080' },
```

### 3. Know the transport

HTTP and SOCKS5 proxies run on the package's own socket transport, built on `node:net` and `node:tls`, on both Bun and Node. The package does not rely on undici's `dispatcher` option (which Bun ignores) or Bun's `proxy` option (which Bun bypasses for loopback hosts).

Limits:

- File upload through a SOCKS5 proxy is not supported and throws a clear error. Use direct transport or an `http.fetch` override.
- `socks5h` resolves the target host through the proxy. `socks5` behaves the same in this package.

### 4. Wrap a custom fetch

```ts
const client = new Client({
  http: {
    agent: 'http://proxy.local:8080',
    fetch: async (url, init) => {
      console.log('out:', init?.method, url);
      const response = await fetch(url, init);
      console.log('remaining:', response.headers.get('x-ratelimit-remaining'));
      return response;
    },
  },
});
```

The override receives the plain request. Proxying stays inside the package transport unless your fetch does it.

### 5. Check the active proxy

```ts
console.log(client.rest.getProxyUri()); // string or null
```

## Next

- [REST-only use](rest-only.md)
- [Rate limits](rate-limits.md)
- [Errors](errors.md)
