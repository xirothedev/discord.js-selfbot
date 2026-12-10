# Migrating from v13

You get a project on `@discord-selfbot/core@14` with the v14 builder, event, and client names, and every rename marker resolved.

## What it assumes

- [What a selfbot is](../learn/what-is-a-selfbot.md): the account model did not change in the move.
- A project that currently depends on `discord.js-selfbot-v13`.

## Steps

<a id="run-the-codemod-for-agents" />

### Run the codemod

`@discord-selfbot/codemod` upgrades a user project mechanically. Run it instead of hand-editing, then resolve the reported markers:

```bash
npx @discord-selfbot/codemod@latest upgrade        # dry run: diff + marker report
npx @discord-selfbot/codemod@latest upgrade --write # needs a clean git tree (or --force)
```

The codemod rewrites package specifiers, dependency entries, renamed exports, builder names, event strings, `setStyle` values, and renamed option keys. It never deletes a companion dependency (`@discordjs/opus`, `erlpack`, `zlib-sync`, sodium/`@stablelib/xchacha20poly1305`) and never changes runtime behavior: anything that needs judgment gets a `TODO(codemod:<rule-id>): … [docs anchor]` marker instead. Run `bun test` after the upgrade, open every marker, and follow the linked section below.

### 1. Rename the package

```diff
- "discord.js-selfbot-v13": "^3.7.0"
+ "@discord-selfbot/core": "^14.0.0"
```

```diff
- const { Client } = require('discord.js-selfbot-v13');
+ import { Client } from '@discord-selfbot/core';
```

The old package remains on npm under its original owner. This package does not replace it.

### 2. Update the runtime

The package supports Bun (preferred, `engines.bun >= 1.4.4`) and Node.js 22 or newer (`engines.node >= 22`). Under Bun it resolves to the TypeScript source; on Node it resolves to prebuilt ESM and CommonJS bundles, so `require()` keeps working with no bundler. See [Node support](https://xirothedev.github.io/discord.js-selfbot/docs/project/node-support).

```diff
- npm install discord.js-selfbot-v13
+ bun add @discord-selfbot/core
```

On Node, `npm install @discord-selfbot/core` works the same way.

### 3. Update builders

The v14 builder names are preferred. The v13 names still exist as deprecated aliases.

| v13 | v14 |
| --- | --- |
| `MessageActionRow` | `ActionRowBuilder` |
| `MessageButton` | `ButtonBuilder` |
| `MessageEmbed` | `EmbedBuilder` |
| `MessageAttachment` | `AttachmentBuilder` |
| `Modal` | `ModalBuilder` |
| `MessageSelectMenu` | `StringSelectMenuBuilder` |
| `MessageSelectMenuOption` | `StringSelectMenuOptionBuilder` |

```diff
- const row = new MessageActionRow().addComponents(
-   new MessageButton().setCustomId('ping').setLabel('Ping').setStyle('PRIMARY'),
+ const row = new ActionRowBuilder().addComponents(
+   new ButtonBuilder().setCustomId('ping').setLabel('Ping').setStyle(ButtonStyle.Primary),
 );
```

`ActionRow`, `Button`, `SelectMenu`, `Embed`, `Attachment`, and `TextInput` are also exported as shorthands. Prefer the `*Builder` names in new code.

### 4. Update events and status

The `Events` object is still the source of event names. v14 adds `Events.ClientReady` as an alias of the legacy `Events.CLIENT_READY`.

```diff
- client.once('ready', () => {});
+ client.once(Events.CLIENT_READY, () => {});
```

```ts
import { Events, Status } from '@discord-selfbot/core';

client.once(Events.CLIENT_READY, (readyClient: Client<true>) => {
  console.log(Status[readyClient.ws.status]);
});
```

### 5. Update partials

The runtime `Partials` enum is numeric. The public `ClientOptions.partials` type uses the v14 string union. Cast until the two representations agree:

```ts
import { Partials } from '@discord-selfbot/core';
import type { PartialTypes } from '@discord-selfbot/core';

const partials = [Partials.Channel, Partials.Message, Partials.Reaction] as unknown as PartialTypes[];
const client = new Client({ partials });
```

### 6. Adopt the new client and message methods

The v14 surface adds:

- `Client#generateInvite`
- `Client#fetchStickerPacks`
- `Client#deleteWebhook`
- `Message#awaitMessageComponent`
- `Message#createMessageComponentCollector`
- `Message#interactionMetadata`
- `Message#resolved`
- `Message#roleSubscriptionData`
- `Message#sharedClientTheme`

Collectors use the `INTERACTION_CREATE` gateway event. The handler is wired in this fork, so `awaitMessageComponent` works without a gateway patch.

### 7. Keep the selfbot-only features

These have no discord.js v14 equivalent and keep their selfbot names:

- Account edits: `setBanner`, `setHypeSquad`, `setAccentColor`, `setAboutMe`, `setPronouns`, `setGlobalName`, `setSamsungActivity`, `fetchBurstCredit`.
- Messages: `markRead`, `markUnread`, `suppressEmbeds`, `removeAttachments`, `report`.
- Guilds: `topEmojis`, `setVanityCode`, `setCommunity`, `settings.edit`.
- Search: `MessageManager#search`, `GuildMemberManager#search`.
- Voice, DM and group calls, and recording.

### 8. Leave the stubbed mutations alone

`RelationshipManager#addFriend`, `#deleteRelationship`, `#sendFriendRequest`, and `#addBlocked` are exported but reject without making a request. They are `@deprecated` and `@experimental`. See [Safety](https://xirothedev.github.io/discord.js-selfbot/docs/project/safety).

### 9. Check the known differences

- **Bun first.** Bun is the development runtime; Node 22+ is supported and CI-smoked, with limits in [Node support](https://xirothedev.github.io/discord.js-selfbot/docs/project/node-support).
- **Voice codecs.** The payload boundary is tested; full codec coverage is future work.
- **v14 star exports.** `discord.js@14` star-exports `discord-api-types`, `@discordjs/builders`, `@discordjs/formatters`, `@discordjs/rest`, `@discordjs/util`, and `@discordjs/ws`. This fork exports the builder classes it supports, not every name.
- **Parity report.** [v14 parity](https://xirothedev.github.io/discord.js-selfbot/docs/project/v14-parity) records the audit and the shipped surface.

## Next

- [Client and events](client-events.md)
- [API reference](../reference/index.md)
- [Safety](https://xirothedev.github.io/discord.js-selfbot/docs/project/safety)
