import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { prisma } from '../../database/client';
import { getUserPermissions } from '../../permissions/permissionService';
import { createInfoEmbed, createErrorEmbed } from '../../utils/embeds';

export const auditCommand = {
  data: new SlashCommandBuilder()
    .setName('audit')
    .setDescription('Query audit logs by player or team (Admin Only)')
    .addUserOption((opt) => opt.setName('player').setDescription('Filter logs by target/actor player').setRequired(false))
    .addIntegerOption((opt) => opt.setName('team').setDescription('Filter logs by team').setRequired(false).setAutocomplete(true)),

  async execute(interaction: ChatInputCommandInteraction) {
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member) return;

    const perms = await getUserPermissions(member);
    if (!perms.isAdmin) {
      return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to view audit logs.')], ephemeral: true });
    }

    const playerOption = interaction.options.getUser('player');
    const teamOption = interaction.options.getInteger('team');

    try {
      const logs = await prisma.auditLog.findMany({
        where: {
          ...(playerOption ? { OR: [{ actorId: playerOption.id }, { targetId: playerOption.id }] } : {}),
          ...(teamOption ? { teamId: teamOption } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });

      if (logs.length === 0) {
        return interaction.reply({ embeds: [createInfoEmbed('Audit Logs', 'No audit logs found matching your filter criteria.')], ephemeral: true });
      }

      const logText = logs
        .map(
          (l) =>
            `**Case #${l.caseId || 'N/A'}** — ${l.action}\n` +
            `└ Actor: <@${l.actorId}> | Target: ${l.targetId ? `<@${l.targetId}>` : 'N/A'}\n` +
            `└ Details: ${l.details} (<t:${Math.floor(l.createdAt.getTime() / 1000)}:R>)`
        )
        .join('\n\n');

      const embed = createInfoEmbed('🔍 League Audit Logs', logText);
      return interaction.reply({ embeds: [embed], ephemeral: true });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Audit query failed.')], ephemeral: true });
    }
  },
};
