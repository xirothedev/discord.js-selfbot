# Introduction

> **Selfbots carry account risk**
>
> Using a user account with the Discord API is against Discord's Terms of Service. The library is provided
> for educational use. Do not run it on an account you cannot afford to lose.

This documentation covers `@discord-selfbot/core@14.0.2`, a fork of `discord.js-selfbot-v13` re-platformed on Bun with a TypeScript source of truth and a discord.js v14-compatible public surface.

## Start here

- [Quick start: gateway client](quick-start/client.md) — Install the package and run your first client.
- [Learn](learn/what-is-a-selfbot.md) — A concept-first tutorial, from the user account to voice.
- [Guides](guides/messages.md) — One page per task: messages, guilds, interactions, voice.
- [API reference](reference/index.md) — Generated reference for every public class, type, and enum.
- [Examples](examples/basic-client.md) — Runnable TypeScript and JavaScript examples.
- [Coding agents](agents.md) — Give an agent the version-matched docs.

<a id="guides" />

## How this documentation is organized

- **Quick start** gets one mode of use running: a gateway client, REST-only calls, or a webhook.
- **Learn** is the tutorial. It teaches each concept once, in an order where every idea builds on the ones before it.
- **Guides** are tasks. They assume you know the concepts and link back to them.
- **API reference** describes each public export.
- **Examples** are complete programs, checked against the source.

## What this fork adds

- **discord.js v14 surface:** `Events`, `Partials`, `Status`, builders, interaction classes, collectors, and the v14 client methods.
- **Selfbot features:** presence, account edits, friend invites, message search, guild settings, billing, voice, calls, and recording.
- **Bun first, Node supported:** the repo develops on Bun (`bun install`, `bun test`, `bun check`, Bun-native build). Published packages run on Bun or Node 22+, with `require()` and `import` entries smoke-tested on plain Node in CI.
- **Test seam:** a fake Discord HTTP and WebSocket server in `packages/test-harness`, with no real token or network.
- **TypeScript source:** every module under `src/` is TypeScript, and Bun runs it directly.

## Project

- [v14 parity report](https://xirothedev.github.io/discord.js-selfbot/docs/project/v14-parity)
- [Changelog](https://xirothedev.github.io/discord.js-selfbot/docs/project/changelog)
- [Safety](https://xirothedev.github.io/discord.js-selfbot/docs/project/safety)
