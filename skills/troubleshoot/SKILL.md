---
name: troubleshoot
description: Diagnose @discord-selfbot/core failures. Use when a selfbot fails to log in, the gateway disconnects or never becomes ready, REST calls return 401/429/5xx, or a proxy does not work.
---

# Troubleshoot @discord-selfbot/core

Name the failing layer first, then open the page for it.

## 1. Classify the failure

- Login or 401: the token or the client signature.
- Gateway: never ready, close codes, reconnect loops.
- REST: 429, 5xx, timeouts.
- Proxy: connection refused, TLS, wrong protocol.
- Voice: join fails or audio is silent.

## 2. Read the matching page

- Errors and status codes: `node_modules/@discord-selfbot/core/docs/guides/errors.md`
- Rate limits: `node_modules/@discord-selfbot/core/docs/guides/rate-limits.md`
- Proxies: `node_modules/@discord-selfbot/core/docs/guides/proxies.md`
- Lifecycle and shutdown: `node_modules/@discord-selfbot/core/docs/learn/running-a-selfbot.md`
- Client and events: `node_modules/@discord-selfbot/core/docs/guides/client-events.md`
- Voice: `node_modules/@discord-selfbot/core/docs/guides/voice.md`

## 3. Check the environment

- The runtime is Bun >= 1.4.4 or Node >= 22.
- The token is a user token, not a bot token.
- No secret appears in the logs you share.

## Done when

- The failing layer is named.
- The fix is applied, or the exact remaining error is reported with evidence.