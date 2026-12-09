# Messages

## The problem

You want the account to answer a message, fix a typo in something it sent, add a reaction, attach a file, and find an old message. Each of those is a different method on a different object, and some of them change the message only for your account.

## Sending

A [Message](../reference/structures/message.md) arrives from the gateway. A channel sends them:

```ts
client.on(Events.MessageCreate, async (message) => {
  if (message.author?.id === client.user?.id) return;

  if (message.content === '!ping') {
    await message.reply('Pong!');
  }
});
```

`message.reply()` creates a reply reference. Use `message.channel.send()` when you do not want one. Both accept a string or an options object with `content`, `embeds`, `components`, and `files`.

## Editing and deleting

```ts
const sent = await message.channel.send('Draft');
await sent.edit('Final text');
await sent.delete();
```

Deleting your own message is safe. Deleting someone else's needs the `MANAGE_MESSAGES` permission and may appear in the audit log.

## Reactions

```ts
await message.react('✅');
await message.reactions.cache.get('✅')?.users.remove(client.user);
```

`MessageReaction#users` is a manager. Fetch it before removing users when the reaction is not cached.

## Attachments

```ts
import { AttachmentBuilder } from '@discord-selfbot/core';

const file = new AttachmentBuilder(Buffer.from('hello'), { name: 'hello.txt' });
await message.reply({ content: 'File attached.', files: [file] });
```

[AttachmentBuilder](../reference/structures/attachment-builder.md) accepts a `Buffer`, a stream, or a file path. The v13 [MessageAttachment](../reference/structures/message-attachment.md) class still exists as a deprecated alias.

## Searching

[MessageManager](../reference/managers/message-manager.md) searches a channel:

```ts
const result = await message.channel.messages.search({
  content: 'hello',
  limit: 25,
  sortBy: 'timestamp',
  sortOrder: 'desc',
});

console.log(result.total, result.messages.size);
```

Search is capped at 25 results per request. In guild channels you can also filter by `authors`, `mentions`, `channels`, `has`, `pinned`, and `nsfw`.

## Message state

These selfbot-only methods change how the message appears for your account:

```ts
await message.markRead();
await message.markUnread();
await message.suppressEmbeds(true);
await message.removeAttachments();
```

`suppressEmbeds(true)` hides link previews; pass `false` to restore them. `removeAttachments()` removes the attachments from the message.

## Reporting

```ts
const result = await message.report([3, 28, 72]);
console.log(result.report_id);
```

The numbers are the report menu breadcrumb. Use it sparingly: false reports can affect the account.

## What this unlocks

Messages point at guilds, channels, members, and roles. The next page covers the containers they live in.

## Next

- [Guilds and permissions](guilds-and-permissions.md)
- [Guide: messages](../guides/messages.md)
- [API: Message](../reference/structures/message.md)
