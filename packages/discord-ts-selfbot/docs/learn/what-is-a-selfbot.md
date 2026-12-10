# What a selfbot is

## The problem

You want your own account to do something automatically: answer a DM, change your status, react to a message, join a call. A bot application cannot do it. A bot is a separate account with its own name and scopes. It cannot read your DMs, manage your friends, or change your profile.

The wrong mental model looks like this:

```ts
// A bot token authenticates a bot application, not you.
const client = new Client();
await client.login(process.env.BOT_TOKEN); // logs in as the bot, not your account
```

The account you want to automate is the one you already use. This library is built for that account.

## A selfbot runs a user account

A **selfbot** is a program that controls a Discord **user account** through the same API the official client uses. It is not a bot account and has no permission scopes.

The [Client](../reference/client/client.md) connects as that account. Whatever the account can do in the official client, the client can do too, and some things the official client does not expose.

<a id="what-the-token-is" />

## The user token

A **user token** is the full-access credential for a user account. It authenticates every request the client makes. It is not a **bot token**, and this library does not accept bot tokens.

Treat the token as a password. Anyone who has it can read your messages, send as you, change your profile, and manage your relationships.

<a id="store-it-in-the-environment" />

### Store the token in the environment

Never put a token in source code, a screenshot, a commit, or a chat message.

```sh
# .env - never commit this file
DISCORD_TOKEN=your-user-token
```

```ts
const token = process.env.DISCORD_TOKEN;
if (!token) throw new Error('Set DISCORD_TOKEN before starting the client.');
```

Ignore the file before the first commit:

```text
.env
.env.*
!.env.example
```

Do not pass the token as a command-line argument. Process lists are visible to other users on the machine.

### Use a dedicated account

The safest setup is an account you are willing to lose. Do not run a selfbot on an account that owns servers, holds payment methods or Nitro credit, or contains conversations you cannot replace.

## Why the account is at risk

Automating a user account is against Discord's Terms of Service. Discord can suspend or terminate the account. The library is provided for educational use, without any guarantee that an account survives.

> **Discord Terms of Service**
>
> Automating a user account is against Discord's Terms of Service. Discord can suspend or terminate the
> account. The library is provided for educational use, without any guarantee that an account will survive.

The risk is on the account, not on the library. No client option removes it.

<a id="if-a-token-leaks" />

## If the token leaks

1. Change the account password.
2. Log out of all sessions in Discord settings.
3. Review authorized applications and remove anything you do not recognize.
4. Check recent messages and friend requests for activity you did not perform.

Changing the password invalidates the token. Rotating an environment variable is not enough while the old token still works.

<a id="what-the-library-does-with-the-token" />

## What the library gives you

`@discord-selfbot/core` is a discord.js v14-compatible surface for a user account, built on Bun and supported on Node 22+. It covers the gateway, REST, caches, messages, guilds, interactions, presence, voice, calls, and recording.

The public surface is described in the [API reference](../reference/index.md). The rest of [Learn](the-client.md) follows one client as it grows.

<a id="related" />

## Next

- [The client](the-client.md): the object that owns the connection, the caches, and the HTTP layer.
- [Quick start: gateway client](../quick-start/client.md): get a client running now.
