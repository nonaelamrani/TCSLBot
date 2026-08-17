import { SlashCommandBuilder, ChatInputCommandInteraction, AttachmentBuilder } from 'discord.js';
import { updateConfig } from '../../services/configService';
import { getUserPermissions } from '../../permissions/permissionService';
import { createSuccessEmbed, createErrorEmbed } from '../../utils/embeds';
import { prisma } from '../../database/client';

export const logsChannelCommand = {
  data: new SlashCommandBuilder()
    .setName('logs')
    .setDescription('Log channel configuration')
    .addSubcommand((sub) =>
      sub
        .setName('channel')
        .setDescription('Set the league audit logs channel (Admin Only)')
        .addChannelOption((opt) => opt.setName('channel').setDescription('Log channel').setRequired(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member) return;

    const perms = await getUserPermissions(member);
    if (!perms.isAdmin) {
      return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to perform this action.')], ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel', true);
    await updateConfig({ logsChannelId: channel.id });

    return interaction.reply({
      embeds: [createSuccessEmbed('Configuration Updated', `League audit logs channel set to <#${channel.id}>.`)],
    });
  },
};

export const adminBackupCommand = {
  data: new SlashCommandBuilder()
    .setName('admin')
    .setDescription('League administrative actions')
    .addSubcommand((sub) =>
      sub
        .setName('backup')
        .setDescription('Export a safe logical JSON database backup (Admin Only)')
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member) return;

    const perms = await getUserPermissions(member);
    if (!perms.isAdmin) {
      return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to perform this action.')], ephemeral: true });
    }

    try {
      await interaction.deferReply({ ephemeral: true });

      const backupData = {
        exportedAt: new Date().toISOString(),
        teams: await prisma.team.findMany(),
        players: await prisma.player.findMany(),
        offers: await prisma.offer.findMany(),
        transfers: await prisma.transfer.findMany(),
        releases: await prisma.release.findMany(),
        demands: await prisma.demand.findMany(),
        matches: await prisma.match.findMany(),
        postponements: await prisma.postponement.findMany(),
        cases: await prisma.case.findMany(),
        auditLogs: await prisma.auditLog.findMany(),
      };

      const buffer = Buffer.from(JSON.stringify(backupData, null, 2), 'utf-8');
      const attachment = new AttachmentBuilder(buffer, {
        name: `league_database_backup_${Date.now()}.json`,
      });

      return interaction.editReply({
        content: '📦 **Database Logical Backup Generated Successfully**',
        files: [attachment],
      });
    } catch (err: any) {
      return interaction.editReply({ embeds: [createErrorEmbed(err.message || 'Backup generation failed.')] });
    }
  },
};
