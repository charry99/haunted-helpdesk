/**
 * server/src/bot/discord.ts
 *
 * Discord bot — env-gated.
 *
 * When DISCORD_TOKEN is undefined the function logs demo mode and returns
 * immediately; no discord.js Client is ever created.
 *
 * When a token is present the bot:
 *   - Listens for messages (ignores other bots).
 *   - In DMs: responds to every message.
 *   - In guilds: responds only when mentioned OR when the message is in
 *     the DISCORD_CHANNEL_ID channel (if that env var is set).
 *   - Calls service.ask() with channel='discord', then replies with the
 *     answer + citation, or a polite queued notice.
 */

import { DISCORD_TOKEN, DISCORD_CHANNEL_ID } from '../config.js';
import type { HelpdeskService } from '../agent/service.js';

export async function startBot(service: HelpdeskService): Promise<void> {
  if (!DISCORD_TOKEN) {
    console.log(
      '👻 Discord bot: demo mode — DISCORD_TOKEN not set. ' +
      'Use the dashboard web chat to interact with the agent.',
    );
    return;
  }

  // Dynamic import keeps discord.js out of the module graph when unused.
  const { Client, GatewayIntentBits, Partials } = await import('discord.js');

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.DirectMessages,
    ],
    partials: [Partials.Channel, Partials.Message],
  });

  client.once('ready', () => {
    console.log(`👻 Discord bot ready — logged in as ${client.user?.tag}`);
  });

  client.on('messageCreate', async (message) => {
    // Ignore other bots (and ourselves).
    if (message.author.bot) return;

    const isDM = !message.guild;
    const isMentioned =
      message.guild !== null && client.user !== null
        ? message.mentions.has(client.user)
        : false;
    const isTargetChannel =
      DISCORD_CHANNEL_ID !== undefined &&
      message.channelId === DISCORD_CHANNEL_ID;

    // Only respond in DMs, when mentioned, or in the configured support channel.
    if (!isDM && !isMentioned && !isTargetChannel) return;

    // Strip the bot mention from the content so the agent sees clean text.
    const rawContent = message.content
      .replace(/<@!?\d+>/g, '')
      .trim();

    if (!rawContent) {
      await message.reply("👻 You've summoned me, but asked nothing. Try a question!");
      return;
    }

    try {
      const result = await service.ask(rawContent, 'discord');

      if (result.status === 'answered' && result.answer) {
        const citationLine = result.citation
          ? `\n📜 *Source: ${result.citation}*`
          : '';
        await message.reply(
          `${result.answer}${citationLine}`,
        );
      } else {
        await message.reply(
          '🕯️ This question has stumped the spirits. ' +
          "A human will pick this up — your question is in the queue.",
        );
      }
    } catch (err) {
      console.error('[discord bot] ask() error:', err);
      await message.reply(
        '⚠️ The haunted helpdesk ran into a ghostly error. Please try again.',
      );
    }
  });

  await client.login(DISCORD_TOKEN);
}
