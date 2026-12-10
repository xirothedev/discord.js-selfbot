# Messages

You get a message handler that sends, replies, edits, reacts, attaches files, searches history, and changes how messages appear for your account.

## What it assumes

- [Messages](../learn/messages.md): the [Message](../reference/structures/message.md) structure and what each operation changes.

## Steps

### 1. Send and reply

```ts
await channel.send('Hello from Bun.');

client.on(Events.MessageCreate, async (message) => {
  if (message.author?.id === client.user?.id) return;
  if (message.content === '!ping') await message.reply('Pong!');
});
```

`Message#reply` creates a reply reference. Use `channel.send` when you do not want the reference.

### 2. Edit and delete

```ts
const sent = await channel.send('Draft');
await sent.edit('Final text');
await sent.delete();
```

Deleting another user's message needs the `MANAGE_MESSAGES` permission and may be logged in the audit log.

### 3. React

```ts
await message.react('✅');
await message.reactions.cache.get('✅')?.users.remove(client.user);
```

`MessageReaction#users` is a manager. Fetch it before removing users when the reaction is not cached.

### 4. Attach a file

```ts
import { AttachmentBuilder } from '@discord-selfbot/core';

const file = new AttachmentBuilder(Buffer.from('hello'), { name: 'hello.txt' });
await message.reply({ content: 'File attached.', files: [file] });
```

`AttachmentBuilder` accepts a `Buffer`, a stream, or a file path. `MessageAttachment` still exists as the v13 name.

### 5. Change message state

```ts
await message.markRead();
await message.markUnread();
await message.suppressEmbeds(true);
await message.removeAttachments();
```

These are selfbot-only: they change what your account sees, not what everyone sees. `suppressEmbeds(false)` restores link previews.

### 6. Search history

```ts
const result = await channel.messages.search({
  content: 'hello',
  limit: 25,
  sortBy: 'timestamp',
  sortOrder: 'desc',
});

console.log(result.total, result.messages.size);
```

Search is capped at 25 results per request. Guild channels also filter by `authors`, `mentions`, `channels`, `has`, `pinned`, and `nsfw`.

### 7. Fetch a partial message

```ts
if (message.partial) await message.fetch();
```

Fetching makes a REST request. Handle rate limits and errors.

## Next

- [Interactions](interactions.md)
- [API: Message](../reference/structures/message.md)
- [API: MessageManager](../reference/managers/message-manager.md)
