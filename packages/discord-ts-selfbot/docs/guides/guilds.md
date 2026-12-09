# Guilds

You get a guild object, its members, its metadata, its settings, and its audit log.

## What it assumes

- [Guilds and permissions](../learn/guilds-and-permissions.md): guilds, channels, members, roles, and overwrites.

## Steps

### 1. Fetch the guild and its members

```ts
const guild = client.guilds.cache.get('guild-id') ?? (await client.guilds.fetch('guild-id'));

await guild.members.fetch();
console.log(`${guild.memberCount} members cached.`);
```

Large guilds return members in chunks. `fetch()` can take time and hit rate limits.

### 2. Search members

```ts
const result = await guild.members.search({ query: 'bun', limit: 10 });

for (const member of result.values()) {
  console.log(member.user.tag);
}
```

Discord caps the result. The return value is a collection of [GuildMember](../reference/structures/guild-member.md) objects.

### 3. Read metadata

```ts
await guild.fetchVanityData();
console.log(guild.vanityURLCode);

console.log(guild.topEmojis());

const preview = await guild.fetchPreview();
console.log(preview.name, preview.memberCount);
```

`topEmojis()` returns the most-used emojis for the guild. `fetchPreview()` returns a [GuildPreview](../reference/structures/guild-preview.md) without joining.

### 4. Edit settings

```ts
await guild.settings.edit({
  // The fields accepted by the guild settings endpoint.
});
```

The exact fields depend on the guild type. Read the current API shape before you send a full object.

### 5. Change community and vanity state

```ts
await guild.setCommunity(true, publicUpdatesChannel, rulesChannel);
await guild.setVanityCode('my-vanity');
```

These require the matching permissions and change public state. Test on a small guild first.

### 6. Read the audit log

```ts
const logs = await guild.fetchAuditLogs({ limit: 10, type: 'MEMBER_KICK' });
for (const entry of logs.entries.values()) {
  console.log(entry.action, entry.target?.id);
}
```

### 7. Mark as read

```ts
await guild.markAsRead();
```

This marks the guild's channels as read for your account. It does not delete messages.

### 8. Leave or delete

```ts
await guild.leave();
```

`guild.delete()` permanently deletes a guild the account owns. Both are destructive: guard them with an owner check and an explicit command. See [running a selfbot](../learn/running-a-selfbot.md#guards-for-destructive-actions).

## Next

- [Account and profile](account-profile.md)
- [API: Guild](../reference/structures/guild.md)
- [API: GuildManager](../reference/managers/guild-manager.md)
