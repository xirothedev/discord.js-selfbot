# Interactions

## The problem

You want a slash command, a button that confirms an action, and a modal that collects text. Discord expects an answer within three seconds, and the answer must be tied to the interaction that asked for it.

## Registering commands

An [ApplicationCommand](../reference/structures/application-command.md) is a command Discord knows about. Register it once, not on every start:

```ts
import type { ApplicationCommandData } from '@discord-selfbot/core';

const commands: ApplicationCommandData[] = [
  { name: 'ping', description: 'Replies with Pong!' },
];

client.once(Events.CLIENT_READY, async (readyClient: Client<true>) => {
  await readyClient.application.commands.set(commands);
});
```

`client.application` is available after ready. Commands set there are global; `guild.commands` sets guild-scoped commands, which update instantly.

## Handling an interaction

```ts
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isCommand()) return;

  if (interaction.commandName === 'ping') {
    await interaction.reply('Pong!');
  }
});
```

An interaction arrives on `Events.InteractionCreate` and narrows with `isCommand()`, `isButton()`, `isModalSubmit()`, and similar checks. Each kind has its own class and its own reply methods.

## The three-second rule

Do the work first if it is fast. Defer if it is not:

```ts
await interaction.deferReply();
const result = await doSlowWork();
await interaction.editReply(result);
```

A deferred reply buys time; edit it when the work finishes. A component interaction uses `deferUpdate()` when the message itself will change.

## Buttons and select menus

```ts
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from '@discord-selfbot/core';

const row = new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('confirm').setLabel('Confirm').setStyle(ButtonStyle.Primary),
);

const message = await channel.send({ content: 'Continue?', components: [row] });

try {
  const interaction = await message.awaitMessageComponent({ time: 15_000 });
  await interaction.update({ content: 'Confirmed.', components: [] });
} catch {
  await message.edit({ components: [] });
}
```

`awaitMessageComponent` resolves with the first matching interaction and rejects on timeout. The builders come from `@discordjs/builders`; the reference links the upstream docs for them.

## Collectors

```ts
const collector = message.createMessageComponentCollector({ time: 60_000 });

collector.on('collect', async (interaction) => {
  if (interaction.customId === 'confirm') {
    await interaction.reply({ content: 'Confirmed.', ephemeral: true });
    collector.stop();
  }
});

collector.on('end', () => console.log('Collector finished.'));
```

An [InteractionCollector](../reference/structures/interaction-collector.md) listens to gateway interactions for you. The handler is wired in this fork, so no gateway patch is needed.

## Modals

```ts
import { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } from '@discord-selfbot/core';

const modal = new ModalBuilder()
  .setCustomId('feedback')
  .setTitle('Feedback')
  .addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('body')
        .setLabel('Your feedback')
        .setStyle(TextInputStyle.Paragraph),
    ),
  );

await interaction.showModal(modal);
```

Read the submit with a [ModalSubmitInteraction](../reference/structures/modal-submit-interaction.md):

```ts
if (interaction.isModalSubmit() && interaction.customId === 'feedback') {
  await interaction.reply(`Received: ${interaction.fields.getTextInputValue('body')}`);
}
```

## Autocomplete

```ts
if (interaction.isAutocomplete()) {
  const focused = interaction.options.getFocused();
  const choices = ['alpha', 'beta', 'gamma'].filter((choice) => choice.startsWith(focused));
  await interaction.respond(choices.map((choice) => ({ name: choice, value: choice })));
}
```

## What this unlocks

The account can now respond to people. The next page covers how the account itself appears to them.

## Next

- [Presence and profile](presence-and-profile.md)
- [Guide: interactions](../guides/interactions.md)
