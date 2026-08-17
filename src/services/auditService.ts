import { Client, TextChannel } from 'discord.js';
import { prisma } from '../database/client';
import { getConfig } from './configService';
import { createLogEmbed } from '../utils/embeds';

export async function logAction(
  client: Client,
  caseId: number,
  action: string,
  actorId: string,
  targetId: string | undefined,
  teamId: number | undefined,
  details: string,
  fields: { name: string; value: string; inline?: boolean }[]
) {
  // 1. Record in PostgreSQL AuditLog table
  await prisma.auditLog.create({
    data: {
      caseId,
      action,
      actorId,
      targetId,
      teamId,
      details,
    },
  });

  // 2. Dispatch rich embed log to configured Discord channel
  try {
    const config = await getConfig();
    if (!config.logsChannelId) return;

    const channel = await client.channels.fetch(config.logsChannelId).catch(() => null);
    if (channel && channel.isTextBased()) {
      const embed = createLogEmbed(caseId, action, [
        { name: 'Acting User', value: `<@${actorId}>`, inline: true },
        ...(targetId ? [{ name: 'Target User', value: `<@${targetId}>`, inline: true }] : []),
        ...fields,
      ]);
      await (channel as TextChannel).send({ embeds: [embed] });
    }
  } catch (error) {
    console.error('Failed to dispatch log to Discord channel:', error);
  }
}
