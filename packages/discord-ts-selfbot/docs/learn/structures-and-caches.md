# Structures and caches

## The problem

`message.guild` returns a guild, and a minute later it knows about a channel that did not exist before. `client.guilds.cache.get(id)` returns `undefined` for a guild you can see in the app. Where does this data live, and why is it sometimes missing?

```ts
const guild = client.guilds.cache.get('123');
guild.members.cache.size; // TypeError when the guild is not cached
```

## Structures

A **structure** is a data object backed by the client caches, such as [Message](../reference/structures/message.md), [Guild](../reference/structures/guild.md), [Channel](../reference/structures/channel.md), or [User](../reference/structures/user.md). Each one wraps **raw data**: the JSON Discord sent. The structure maps that JSON onto camelCase fields.

Structures are live objects. When the gateway sends an update, the cached structure changes in place. Hold a reference and read it later, or read from the cache again; both see the update.

## Managers

A **manager** is a cache-backed collection with fetch and mutation methods, such as [GuildManager](../reference/managers/guild-manager.md) or [MessageManager](../reference/managers/message-manager.md). Managers follow one shape:

| Member | Use |
| --- | --- |
| `cache` | The map of known objects, keyed by id. |
| `fetch()` | Ask Discord and fill the cache. Returns the fetched object. |
| `resolve()` | Turn an id or object into an object, without a request. |

```ts
const guild = client.guilds.cache.get('guild-id') ?? (await client.guilds.fetch('guild-id'));
await guild.members.fetch();
console.log(`${guild.memberCount} members.`);
```

`fetch()` makes a REST request. It can be slow, rate-limited, or fail. `cache.get()` is free and can miss.

## The cache is not the API

The cache holds what the gateway has delivered, plus what you fetched. It is not the source of truth.

- A missing object means "not known here", not "does not exist".
- A stale object keeps old fields until an update or a fetch replaces them.
- Large guilds arrive in chunks, so `fetch()` may take time.

When a decision depends on fresh data, fetch. When it depends on "what have we seen", read the cache.

## Partials

A **partial** is a structure received without its full data. The gateway can deliver a reaction or a message in a channel the client never cached. With [Partials](../reference/utilities/partials.md) enabled, the event fires and the object is marked partial.

```ts
client.on(Events.MessageCreate, async (message) => {
  if (message.partial) await message.fetch();
  console.log(message.content);
});
```

Fetch a partial before reading fields that may be missing. Enable only the partial types you handle.

## Sweepers

Caches are bounded. [Sweepers](../reference/utilities/sweepers.md) evict old entries on a timer, and a large account can evict objects you expected to keep. Do not treat the cache as durable storage. Keep the ids you need and fetch again.

## What this unlocks

You know where objects come from and when to trust them. Now you can work with the two things every selfbot does: messages and guilds.

## Next

- [Messages](messages.md)
- [Guilds and permissions](guilds-and-permissions.md)
