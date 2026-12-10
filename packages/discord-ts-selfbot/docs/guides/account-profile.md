# Account and profile

You get a script that sets presence, edits profile fields, manages friend invites, and reads connections and widgets.

## What it assumes

- [Presence and profile](../learn/presence-and-profile.md): presence, activities, and which mutations are stubbed.

## Steps

### 1. Set presence

```ts
import { CustomStatus, Events } from '@discord-selfbot/core';

client.once(Events.CLIENT_READY, (readyClient: Client<true>) => {
  readyClient.user.setPresence({
    status: 'online',
    afk: false,
    activities: [new CustomStatus(readyClient).setEmoji('🎮').setState('@discord-selfbot/core')],
  });
});
```

`setStatus('idle' | 'dnd' | 'online' | 'invisible')` is the shortcut for a plain status.

### 2. Edit the profile

```ts
await client.user.setAboutMe('Bun-first selfbot.');
client.user.setPronouns('they/them');
client.user.setGlobalName('Bun');

await client.user.setBanner('https://example.com/banner.png');
client.user.setAccentColor('#5865F2');
client.user.setHypeSquad('BRAVERY');
```

These change the account for everyone who sees it, not just a guild member.

### 3. Manage friend invites

```ts
const invite = await client.user.createFriendInvite();
const all = await client.user.getAllFriendInvites();
await client.user.revokeAllFriendInvites();
```

### 4. Stop an outgoing ring

```ts
await client.user.stopRinging(channel);
```

### 5. Read connections

```ts
const connections = await client.user.fetchConnections();

for (const connection of connections.values()) {
  console.log(connection.type, connection.name, connection.verified);
}
```

The `access_token` field is removed on purpose. Do not request or log it.

### 6. Use an application role connection

```ts
import { OAuth2RoleConnection } from '@discord-selfbot/core';

const roleConnection = new OAuth2RoleConnection(client, oauthToken);
await roleConnection.fetch(applicationId);
await roleConnection.update(applicationId, {
  platformName: 'Steam',
  platformUsername: 'octocat',
  metadata: { level: '10' },
});
```

This needs an OAuth2 token with the `role_connections.write` scope. The client token does not work. Keep the OAuth2 token in memory.

### 7. Read badges and widgets

```ts
const profile = await client.user.getProfile({ guildId: guild.id });

for (const badge of profile.badges ?? []) {
  console.log(badge.id, badge.description);
}

await client.widgets.setProfileWidgets([
  { data: { type: 'favorite_games', games: [{ game_id: '123' }] } },
]);

const suggested = await client.widgets.fetchSuggestedGames();
```

`setProfileWidgets()` replaces the full list, rejects duplicate widget types, and ignores `updated_at`. An empty array clears it.

### 8. Leave the stubs alone

`RelationshipManager#addFriend`, `#deleteRelationship`, `#sendFriendRequest`, and `#addBlocked` reject without making a request. They are marked `@deprecated` and `@experimental`. See [Safety](https://xirothedev.github.io/discord.js-selfbot/docs/project/safety).

## Next

- [Guilds](guilds.md)
- [API: ClientUser](../reference/structures/client-user.md)
- [API: RelationshipManager](../reference/managers/relationship-manager.md)
