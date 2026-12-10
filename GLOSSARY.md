# Glossary

Domain terms used in this repository. Keep this file free of implementation details, UI tokens, and copy tables; those live in `DESIGN.md`.

## Selfbot

A program that controls a Discord **user account** through the same API that the official client uses. It is not a bot account and has no permission scopes.

## User token

A full-access credential for a Discord user account. It authenticates the selfbot. It is not a bot token.

## Bot token

A credential for a Discord application bot. This library does not accept bot tokens.

## Connection

A third-party account linked to a user, such as GitHub or Spotify. The API type is `Connection`. Not a **voice connection**.

## Application role connection

Per-user, per-application metadata used for linked roles. It belongs to an OAuth2 application, not to the **user token**.

## Profile widget

A game widget on a user profile. It lists games or shows application-specific stats.

## Widget config

An application's layout and field configuration for a **profile widget**.

## Client

The `Client` instance that owns the gateway connection, REST manager, caches, and voice manager.

## Guild

A Discord server. The API type is `Guild`; user-facing prose may say "server".

## Channel

A guild channel, DM channel, or group DM channel. The API type is `Channel` and its subclasses.

## Structure

A data object backed by the client caches, such as `Message`, `Guild`, `User`, or `Channel`.

## Manager

A cache-backed collection with fetch and mutation methods, such as `GuildManager` or `MessageManager`.

## REST

The HTTP API at `discord.com/api`. The `RESTManager` and request handlers own rate limits, retries, and authentication.

## REST transport

The HTTP path for one `Client`: the `fetch` function, the `REST dispatcher`, the proxy setting, and the cookie jar. Use this term for the whole HTTP path. Do not call it "transport" alone.

## REST dispatcher

The undici dispatcher that carries one REST request. It is owned by `RESTManager`. It is not the voice dispatcher.

## Voice dispatcher

The audio player inside a `VoiceConnection`. Use the full name. Do not call it "dispatcher" alone.

## API version

The version segment in the REST and gateway URLs, such as `v9` or `v10`. It is not the version of the `discord-api-types` package.

## Client properties

The values that describe the client build and host to Discord. They travel in the `X-Super-Properties` header and in the gateway identify payload. Also called "super properties".

## Client signature

The observable set of values that identify a client to Discord: API version, request headers, client properties, gateway identify fields, and transport behavior. It is not a single header.

## Installation ID

A stable identifier for one installation of a client. Discord sends it in `X-Installation-ID` and the gateway `installation_id` field. It is not the user ID or the token.

## Gateway

The Discord WebSocket connection. It delivers events such as `MESSAGE_CREATE`, `READY`, and `CALL_CREATE`. The client maps them to `Events` names.

## Voice connection

A `VoiceConnection` created by `ClientVoiceManager#joinChannel`. It owns the voice WebSocket, UDP socket, dispatcher, and receiver.

## Call state

A `CallState` created from `CALL_CREATE`, `CALL_UPDATE`, or `CALL_DELETE`. It describes a DM or group DM call.

## Recorder

A `Recorder` created by `VoiceReceiver#createVideoStream`. It writes incoming RTP media through ffmpeg.

## API change

A change to Discord's **REST** API, **Gateway**, or user-account behavior that can affect this library.

_Avoid_: parity change.

## Parity

The comparison between this fork&apos;s public surface and `discord.js@14.28.1`. The historical audit is in `docs` and in the docs site under Project.

## Test harness

The fake Discord HTTP and WebSocket server in `packages/test-harness`. It lets tests exercise the REST and gateway boundaries without a real token.

## Docs site

The static Fumadocs application in `apps/docs`. It renders quick starts, Learn, guides, examples, project pages, and the generated API reference.

## API reference

The generated docs under `apps/docs/content/docs/api`. It is built from the **API prose store** and `typings/index.d.ts`; do not edit the generated MDX by hand.

## API prose store

The checked-in `apps/docs/scripts/agent/api.json` file that holds the descriptions, parameters, examples, and events extracted once from the old source JSDoc. It is the live prose source for the **API reference** and the **Agent docs**; the old source JSDoc is no longer read.

## Agent docs

The plain-Markdown documentation corpus that ships with the package, written for coding agents. It holds the quick starts, Learn pages, guides, examples, an event catalog, and a generated reference for the runtime exports. Agents reach it through the project **AGENTS.md** block.

## Skill

A portable folder an agent loads on demand: a `SKILL.md` entry file with a name and a description, plus optional bundled scripts and references. The description decides when the agent reaches for it.

## Agent adapter

A generated packaging of the **skills** in one agent's native format, such as a Claude Code plugin or a Cursor rule. Most agents need none: the Skills CLI installs into their native skills directory.

## Raw data

The JSON object received from the Discord API or gateway for a structure, before it is mapped onto object fields. The public aliases are named `Raw*Data`.

## Entity

The object shape of a structure: the fields the runtime instance holds, named in camelCase.

## Entity schema

The map from an entity name to its raw data type, its entity type, and the provenance of its fields.

## Field provenance

The tag on an entity field: `api` (standard Discord bot API), `selfbot` (user-account only), `internal` (cache or bookkeeping), or `relation` (points at another structure).

## Payload

The outgoing message body assembled by `MessagePayload`. It is not used for inbound JSON; see **Raw data**.

## Codemod

A tool that rewrites a **user project** from the legacy v13 package source to this
library's source mechanically. It changes only what the **rename map** says it may
change. Anything that needs judgment gets a **migration marker** instead of a silent
rewrite.

## User project

A third-party program that depends on the legacy v13 package or on this library. The
codemod acts on user projects. It is not a repository of this monorepo.

## Rename map

The one machine-readable table of legacy-name and legacy-option changes to this
library's names and options. The codemod rules and the documentation parity tables
are both derived from it. No other file lists renames.

## Migration marker

A `TODO(codemod)` comment the codemod leaves where a change needs a person or an
agent to decide. It names the rule that produced it. It blocks nothing; the upgrade
report counts them.

## Upgrade run

One execution of the codemod over a user project. It produces a report: files
changed, per-rule counts, and migration markers left. Running the same upgrade run
twice changes nothing the second time.
## Quick start

The shortest path from install to working code for one **mode**. It has the shape of a **guide** and teaches nothing.

## Mode

A distinct way to use the library: gateway client, REST-only, or webhook.

## Learn

The tutorial section of the **Docs site**. It teaches each **concept** in **learning-graph** order.

## Learning graph

**Concepts** as nodes, with an edge from A to B when B makes sense only after A. It has no cycles.

## Concept

An idea a reader must hold to use the library. Its **home** is a heading in **Learn**.

## Home

The one place a fact lives. Every other page that needs it links there.

## Guide

One task page in the **Docs site**, titled the way a developer searches for it. A guide explains no **concept**; it links to the concept's **home** in **Learn**.

## Reference

The API section of the **Docs site**, with one **entry** per public export.

## Entry

The **Reference** heading for one public export. Its anchor is the export's name.

## Aside

A collapsible block in **Learn** that holds depth a first-time reader can skip.

## URL list

The committed `apps/docs/urls.txt`: every published page and heading anchor.

## Redirect

A static page that sends an old URL to its new home. Redirects stay for good.