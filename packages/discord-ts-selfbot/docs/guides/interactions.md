# Interactions

You get a registered slash command, a handler for commands and components, a modal flow, and a collector.

## What it assumes

- [Interactions](../learn/interactions.md): commands, the three-second rule, components, modals, and collectors.

## Steps

### 1. Register the commands

```ts
import type { ApplicationCommandData } from '@discord-selfbot/core';

const commands: ApplicationCommandData[] = [
  { name: 'ping', description: 'Replies with Pong!' },
];

client.once(Events.CLIENT_READY, async (readyClient: Client<true>) => {
  await readyClient.application.commands.set(commands);
});
```

Global commands can take time to appear. `guild.commands` is instant for one guild.

### 2. Handle the command

```ts
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isCommand()) return;
  if (interaction.commandName === 'ping') await interaction.reply('Pong!');
});
```

### 3. Defer slow work

```ts
await interaction.deferReply();
const result = await doSlowWork();
await interaction.editReply(result);
```

### 4. Await a button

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

### 5. Collect several interactions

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

### 6. Handle a modal

```ts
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

```ts
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isModalSubmit()) return;
  if (interaction.customId !== 'feedback') return;
  await interaction.reply(`Received: ${interaction.fields.getTextInputValue('body')}`);
});
```

### 7. Answer autocomplete

```ts
if (interaction.isAutocomplete()) {
  const focused = interaction.options.getFocused();
  const choices = ['alpha', 'beta', 'gamma'].filter((choice) => choice.startsWith(focused));
  await interaction.respond(choices.map((choice) => ({ name: choice, value: choice })));
}
```

## Next

- [Guilds](guilds.md)
- [API: InteractionCollector](../reference/structures/interaction-collector.md)
- [API: Structures](../reference/index.md)
