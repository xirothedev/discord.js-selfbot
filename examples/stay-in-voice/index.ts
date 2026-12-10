import { setTimeout as sleep } from 'node:timers/promises';

import { Client, Events, RichPresence } from '@discord-selfbot/core';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Set ${name}.`);
  }
  return value;
}

const token = requireEnv('DISCORD_TOKEN');
const voiceChannelId = requireEnv('VOICE_CHANNEL_ID');

let shuttingDown = false;

// The upstream project ran an Express server so a hosting provider could ping it.
// Bun serves the same health endpoint with no dependency.
if (process.env.PORT) {
  Bun.serve({
    fetch: () => new Response('Online'),
    port: Number(process.env.PORT),
  });
}

const client = new Client();

function presence(readyClient: Client<true>): RichPresence {
  return new RichPresence(readyClient)
    .setApplicationId(process.env.RPC_APPLICATION_ID ?? '000000000000000000')
    .setType('PLAYING')
    .setName('Stay in voice')
    .setDetails('Keeping the connection alive')
    .setState('24/7')
    .setStartTimestamp(Date.now());
}

async function joinVoice(target: Client, delay = 0): Promise<void> {
  if (delay) {
    await sleep(delay);
  }
  try {
    const channel = target.channels.cache.get(voiceChannelId);
    if (!channel || channel.type !== 'GUILD_VOICE') {
      throw new Error(`Voice channel ${voiceChannelId} is not cached.`);
    }

    const connection = await target.voice.joinChannel(channel, {
      selfDeaf: false,
      selfMute: true,
    });

    connection.on('ready', () => {
      console.log(`Connected to ${connection.channel.name}.`);
    });
    connection.on('error', (error: Error) => {
      console.error('Voice error:', error);
    });
    connection.on('disconnect', () => {
      if (shuttingDown) {
        return;
      }
      console.warn('Voice disconnected. Rejoining in 5s.');
      void joinVoice(target, 5000);
    });
  } catch (error) {
    console.error('Voice join failed:', error);
    if (!shuttingDown) {
      void joinVoice(target, 10_000);
    }
  }
}

client.once(Events.CLIENT_READY, async (readyClient: Client<true>) => {
  console.log(`${readyClient.user.username} is online.`);
  readyClient.user.setPresence({
    activities: [presence(readyClient)],
    status: 'online',
  });
  await joinVoice(readyClient);
});

client.on(Events.Error, (error: Error) => {
  console.error('Client error:', error);
});

process.once('SIGINT', () => {
  shuttingDown = true;
  client.voice.connection?.disconnect();
  client.destroy();
  process.exit(0);
});

await client.login(token);
