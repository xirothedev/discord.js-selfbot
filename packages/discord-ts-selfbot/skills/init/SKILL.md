---
name: init
description: Set up @discord-selfbot/core in a project. Use when the user wants to install the library, create their first selfbot client, log in with a user token, or point coding agents at the bundled docs.
---

# Initialize @discord-selfbot/core

Set up the library in the current project and leave a working client behind.

## 1. Verify the install

- The package is `@discord-selfbot/core`. It needs Bun >= 1.4.4 or Node >= 22.
- If it is missing, install it with the project's package manager.
- This library takes a user token only. Never ask for a bot token.

## 2. Create the client

Read `node_modules/@discord-selfbot/core/docs/quick-start/client.md` and follow it. Then read `node_modules/@discord-selfbot/core/docs/learn/the-client.md` for the options worth keeping.

## 3. Wire the token

- Read the token from an environment variable or a gitignored local file.
- Never print the token and never commit it. State the account risk once.

## 4. Point agents at the docs

Add the block from `node_modules/@discord-selfbot/core/docs/AGENTS.md` to the project `AGENTS.md`. Install the bundled skills with `npx skills sync`.

## Done when

- A client file connects with a real token.
- `AGENTS.md` contains the managed block.
- No token or secret is written to the repository.