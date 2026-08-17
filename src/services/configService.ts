import { prisma } from '../database/client';
import { env } from '../config/env';

export async function getConfig() {
  let config = await prisma.config.findUnique({
    where: { guildId: env.GUILD_ID || 'default' },
  });

  if (!config) {
    config = await prisma.config.create({
      data: {
        guildId: env.GUILD_ID || 'default',
      },
    });
  }

  return config;
}

export async function updateConfig(data: {
  managerRoleId?: string | null;
  assistantManagerRoleId?: string | null;
  logsChannelId?: string | null;
  postponementChannelId?: string | null;
}) {
  const current = await getConfig();
  return prisma.config.update({
    where: { id: current.id },
    data,
  });
}
