import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { releasePlayer } from '../../services/playerService';
import { getUserPermissions, canManageTeam } from '../../permissions/permissionService';
import { createSuccessEmbed, createErrorEmbed } from '../../utils/embeds';
import { prisma } from '../../database/client';

export const releaseCommand = {
  data: new SlashCommandBuilder()
    .setName('release')
    .setDescription('Release a player from your team')
    .addUserOption((opt) => opt.setName('player').setDescription('Target player to release').setRequired(true))
    .addStringOption((opt) => opt.setName('reason').setDescription('Reason for release').setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction) {
    const invoker = await interaction.guild?.members.fetch(interaction.user.id);
    const targetUser = interaction.options.getUser('player', true);
    const targetMember = await interaction.guild?.members.fetch(targetUser.id);
    const reason = interaction.options.getString('reason') || undefined;

    if (!invoker || !targetMember) return;
    const perms = await getUserPermissions(invoker);

    try {
      const playerRecord = await prisma.player.findUnique({
        where: { discordId: targetMember.id },
      });

      if (!playerRecord || !playerRecord.teamId) {
        return interaction.reply({ embeds: [createErrorEmbed(`Player <@${targetMember.id}> is not currently on any team.`)], ephemeral: true });
      }

      if (!canManageTeam(perms, playerRecord.teamId)) {
        return interaction.reply({ embeds: [createErrorEmbed('You can only release players from your own team unless you are an Admin.')], ephemeral: true });
      }

      const result = await releasePlayer(interaction.client, invoker.id, targetMember, reason);
      return interaction.reply({
        embeds: [createSuccessEmbed('Player Released', `Released <@${targetMember.id}> from **${result.team.name}** (Case #${result.caseId}).`)],
      });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Release failed.')], ephemeral: true });
    }
  },
};
