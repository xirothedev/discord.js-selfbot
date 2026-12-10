import { readFileSync } from 'node:fs';

import { Client, Events } from '@discord-selfbot/core';

import type { Config } from './config';
import { registerAutoReact } from './handlers/auto-react';
import { registerVoice } from './handlers/voice';
import { logger } from './utils/logger';

const config = JSON.parse(
  readFileSync(new URL('config.json', import.meta.url), 'utf-8')
) as Config;

const token = process.env.DISCORD_TOKEN;
if (!token) {
  throw new Error('Set DISCORD_TOKEN.');
}

const client = new Client();

if (config.voice.enabled) {
  registerVoice(client, config.voice);
}
if (config.auto_react.enabled) {
  registerAutoReact(client, config.auto_react);
}

client.once(Events.CLIENT_READY, () => {
  logger.success(`🟢 ${client.user?.tag}`);
});

client.on(Events.Error, (error: Error) => {
  logger.error('Client error:', error);
});

process.once('SIGINT', () => {
  client.destroy();
  logger.info('Bot shutdown complete');
  process.exit(0);
});

await client.login(token).catch((error: unknown) => {
  logger.error('Login failed:', error);
  process.exit(1);
});
