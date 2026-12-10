# Guilds and permissions

## The problem

You need to find a channel by name, check whether the account may post there, list the members, read a role, and maybe change a guild setting. All of that hangs off one [Guild](../reference/structures/guild.md) object, and most of it is permission-checked by Discord.

## Guilds and channels

A **guild** is a Discord server. `client.guilds` is a [GuildManager](../reference/managers/guild-manager.md), and each guild holds its channels, members, roles, and emojis.

```ts
const guild = client.guilds.cache.get('guild-id') ?? (await client.guilds.fetch('guild-id'));

const channel = guild.channels.cache.find(
  (candidate) => candidate.name === 'general'
);
if (!channel) throw new Error('No #general channel.');
```

A [Channel](../reference/structures/channel.md) is a guild channel, a DM, or a group DM. Guild channels narrow further into text, voice, forum, and thread classes. Check the type before calling a type-specific method.

## Members

```ts
await guild.members.fetch();
console.log(`${guild.memberCount} members cached.`);

const result = await guild.members.search({ query: 'bun', limit: 10 });
for (const member of result.values()) {
  console.log(member.user.tag);
}
```

A [GuildMember](../reference/structures/guild-member.md) is a user plus guild-specific state: nickname, roles, join date. The user object is `member.user`. Fetching members of a large guild is chunked and can take time.

## Roles and permissions

```ts
const role = guild.roles.cache.find((candidate) => candidate.name === 'Moderator');
console.log(role?.permissions.has('ManageMessages'));

const canPost = channel.permissionsFor(client.user);
if (!canPost?.has('SendMessages')) {
  throw new Error('The account cannot send messages there.');
}
```

A [Role](../reference/structures/role.md) carries a [Permissions](../reference/utilities/permissions.md) bitfield. `permissionsFor()` resolves the final permissions of a user in a channel: base role permissions, then channel overwrites.

## Overwrites

A [PermissionOverwrites](../reference/structures/permission-overwrites.md) entry allows or denies a permission for one role or one member in one channel.

```ts
const overwrite = channel.permissionOverwrites.cache.get(role.id);
console.log(overwrite?.allow.has('ViewChannel'), overwrite?.deny.has('SendMessages'));
```

Overwrites are applied per channel. A member with an explicit overwrite may pass a check that the role alone would fail.

## Metadata and settings

```ts
await guild.fetchVanityData();
console.log(guild.vanityURLCode, guild.topEmojis());

const preview = await guild.fetchPreview();
console.log(preview.name, preview.memberCount);
```

`GuildSettingManager#edit` sends a guild settings payload:

```ts
await guild.settings.edit({
  // Fields accepted by the guild settings endpoint.
});
```


> **Aside: Destructive guild operations**
>
> `guild.leave()` leaves the guild. `guild.delete()` permanently deletes a guild the account owns. Both are destructive: never call them from an automated loop without a confirmation step. Setting a vanity code or enabling community features changes public state and needs the matching permissions.


## What this unlocks

You can act on any object the account can see. The next page turns those actions into responses to commands and components.

## Next

- [Interactions](interactions.md)
- [Guide: guilds](../guides/guilds.md)
