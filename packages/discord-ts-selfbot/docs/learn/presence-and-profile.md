# Presence and profile

## The problem

The account connects but appears offline with no activity. You also want to change the about-me text, add a friend invite, and know which relationship actions are safe to call.

## Presence

A [Presence](../reference/structures/presence.md) is how the account appears: status, activity, and platform. `client.user` is a [ClientUser](../reference/structures/client-user.md) with a [ClientPresence](../reference/structures/client-presence.md) attached.

```ts
import { CustomStatus, Events } from '@discord-selfbot/core';

client.once(Events.CLIENT_READY, (readyClient: Client<true>) => {
  readyClient.user.setPresence({
    status: 'online',
    afk: false,
    activities: [
      new CustomStatus(readyClient).setEmoji('🎮').setState('@discord-selfbot/core'),
    ],
  });
});
```

`setStatus('online' | 'idle' | 'dnd' | 'invisible')` is the shortcut for a plain status. `setPresence()` accepts the full object, including [Activity](../reference/structures/activity.md) entries.

Presence is per session. When the process ends, the account returns to its normal state.

## Editing the profile

```ts
await client.user.setAboutMe('Bun-first selfbot.');
client.user.setPronouns('they/them');
client.user.setGlobalName('Bun');

await client.user.setBanner('https://example.com/banner.png');
client.user.setAccentColor('#5865F2');
client.user.setHypeSquad('BRAVERY');
```

These change the account, not a guild member. They need no bot permissions, but everyone who sees the account sees the change. Read the return type: some methods are asynchronous, some are not.

## Friend invites

```ts
const invite = await client.user.createFriendInvite();
const all = await client.user.getAllFriendInvites();
await client.user.revokeAllFriendInvites();
```

- `createFriendInvite()` posts an empty body and returns the invite.
- `getAllFriendInvites()` returns a collection keyed by invite code.
- `revokeAllFriendInvites()` deletes every friend invite.

## What is stubbed

These [RelationshipManager](../reference/managers/relationship-manager.md) methods exist in the typings but reject without making a request:

- `addFriend`
- `deleteRelationship`
- `sendFriendRequest`
- `addBlocked`

They are marked `@deprecated` and `@experimental`. Do not build automation around them until a separate safety review lands. See [Safety](https://xirothedev.github.io/discord.js-selfbot/docs/project/safety).


> **Aside: Other profile routes**
>
> `fetchBurstCredit()` returns an opaque object from the burst-credit endpoint. `setSamsungActivity()` sets the Samsung Game Launcher activity; it is a selfbot-only extension. `fetchConnections()` returns linked accounts with the `access_token` field removed on purpose. `getProfile()` returns the raw profile payload, whose shape is undocumented and can change.


## What this unlocks

The account looks the way you want and knows what it can safely change. The next page adds voice.

## Next

- [Voice and calls](voice-and-calls.md)
- [Guide: account and profile](../guides/account-profile.md)
