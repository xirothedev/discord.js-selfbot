# @discord-selfbot/core

## 14.2.0

### Minor Changes

- 9179639: Add bundled agent skills (`init`, `migrate-v13`, `troubleshoot`), a generated repo-level `skills/` tree for the Skills CLI, and native Claude Code and Cursor adapters.

## 14.1.3

### Patch Changes

- 2530336: Finish the ReDoS hardening of `Util.escapeMaskedLink` (code scanning alert #2). The previous fix still let the text and URL groups consume the `\\[` prefix that starts the match, so each start position could rescan the rest of the input. Exclude `[` from both groups, making the match unambiguous and linear time. Extend the regression test with the new adversarial strings.

## 14.1.2

### Patch Changes

- e24368b: Fix a polynomial ReDoS in `Util.escapeMaskedLink`. The masked-link regex used two greedy `.+` groups, so crafted input could make escaping take seconds. Guard on `](` and use disjoint character classes so the match is unambiguous and runs in linear time. Add a regression test with the adversarial inputs from the CodeQL alert.

## 14.1.1

No changes in this release.

## 14.1.0

### Minor Changes

- c6dc267: Support Node.js >= 22 as a published runtime alongside Bun (ADR 0013).
  
  - `exports.node` resolves a built `dist/node` (ESM `index.mjs` + CJS
    `index.cjs`), so `require('@discord-selfbot/core')` works on npm without a
    bundler; `exports.bun` keeps serving the raw TypeScript source.
  - Shared runtime code drops `Bun.sleep` and `Bun.CryptoHasher` for the
    `node:timers/promises` and `node:crypto` equivalents; a test suite pins
    "no `Bun.*` and no top-level await in `src/**`".
  - Optional native accelerators (`zlib-sync`, `erlpack`,
    `@stablelib/xchacha20poly1305`, `libsodium-wrappers`) are declared optional
    peers and degrade gracefully on both runtimes.
  - `engines.node` is `>=22`; CI and release now smoke both dist entries on
    plain Node.

## 14.0.3

### Patch Changes

- 092548a: Bound the REST-only path for Bun. Typed `RESTManager.request()` and `RequestOptions`, added `createRestClient({ token })` for gateway-free use, and documented direct token assignment. Added an `http.fetch` override plus built-in HTTP/SOCKS5 proxy transport (Bun ignores the undici dispatcher, so proxying no longer relies on it). Bounded 429 retries with `maxRateLimitRetries` (default 2) and added exact `retryAfter`, `remaining`, `reset`, and `scope` to `RateLimitError`. Split `HTTPError.status` from `code`, added `cause` and `retryable`, preserved `res.status` on parse fail, and added terminal `MissingTokenError` for empty or missing tokens. Bun-only exports map, `RESTManager.destroy()` closes the dispatcher and clears handlers, per-request `version` override, path-derived rate-limit routes. New guides for rest-only use, proxies, rate limits, and errors.

## 14.0.2

### Patch Changes

- 9269373: Fix README warning block rendering on npm package page.

## 14.0.1

### Patch Changes

- f56920e: Initial npm release of the Bun + Turborepo monorepo.
