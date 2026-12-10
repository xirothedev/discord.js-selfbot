import { Events } from '@discord-selfbot/core';
import type { Client, Message } from '@discord-selfbot/core';

import type { AutoReactConfig } from '../config';
import { logger } from '../utils/logger';

export function registerAutoReact(
  client: Client,
  config: AutoReactConfig
): void {
  client.on(Events.MessageCreate, async (message: Message) => {
    try {
      const { author } = message;
      if (!author || author.bot || author.id === client.user?.id) {
        return;
      }

      const reactions = config.reactions[author.id];
      if (!reactions?.length) {
        return;
      }

      await Promise.all(
        reactions.map((emoji) =>
          message.react(emoji).catch((error: Error) => {
            logger.warn(`Failed to react with ${emoji}:`, error.message);
          })
        )
      );
    } catch (error) {
      logger.error('Auto-react error:', error);
    }
  });

  logger.info('Auto-react handler initialized');
}
