import { setTimeout as sleep } from 'node:timers/promises';

import { Events } from '@discord-selfbot/core';
import type { Client } from '@discord-selfbot/core';

import type { VoiceConfig } from '../config';
import { logger } from '../utils/logger';

export function registerVoice(client: Client, config: VoiceConfig): void {
  const connect = async (delay = 0): Promise<void> => {
    if (delay) {
      await sleep(delay);
    }
    try {
      const channel = client.channels.cache.get(config.channel_id);
      if (!channel || channel.type !== 'GUILD_VOICE') {
        throw new Error('Invalid voice channel');
      }

      const connection = await client.voice.joinChannel(channel, {
        selfDeaf: config.self_deaf,
        selfMute: config.self_mute,
      });

      connection.on('disconnect', () => {
        logger.warn('Disconnected from voice, reconnecting...');
        void connect(5000);
      });

      logger.success(`Connected to voice channel: ${channel.name}`);
    } catch (error) {
      logger.error('Voice connection failed:', error);
      void connect(10_000);
    }
  };

  client.once(Events.CLIENT_READY, () => {
    void connect();
  });
}
