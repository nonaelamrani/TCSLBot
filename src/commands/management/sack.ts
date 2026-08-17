import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { sackManagement } from '../../services/managementService';
import { getUserPermissions } from '../../permissions/permissionService';
import { createSuccessEmbed, createErrorEmbed } from '../../utils/embeds';
import { prisma } from '../../database/client';

export const sackCommand = {
  data: new SlashCommandBuilder()
    .setName('sack')
    .setDescription('Sack a Manager or Assistant Manager from a team')
    .addUserOption((opt) => opt.setName('player').setDescription('Target manager/AM to sack').setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction) {
    const invoker = await interaction.guild?.members.fetch(interaction.user.id);
    const targetUser = interaction.options.getUser('player', true);
    const targetMember = await interaction.guild?.members.fetch(targetUser.id);

    if (!invoker || !targetMember) return;
    const perms = await getUserPermissions(invoker);

    try {
      const team = await prisma.team.findFirst({
        where: {
          isDeleted: false,
          OR: [{ managerId: targetMember.id }, { assistantManagerId: targetMember.id }],
        },
      });

      if (!team) {
        return interaction.reply({ embeds: [createErrorEmbed(`User <@${targetMember.id}> is not a Manager or Assistant Manager of any active team.`)], ephemeral: true });
      }

      const isTargetManager = team.managerId === targetMember.id;
      const isTargetAM = team.assistantManagerId === targetMember.id;

      // Enforcement rules:
      // If target is Manager -> Only Admins can sack them.
      // If target is AM -> Manager of that team or Admin can sack them.
      if (isTargetManager && !perms.isAdmin) {
        return interaction.reply({ embeds: [createErrorEmbed('Only Admins can sack a team Manager.')], ephemeral: true });
      }

      if (isTargetAM && !perms.isAdmin && !(perms.isManager && perms.managedTeamId === team.id)) {
        return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to sack this Assistant Manager.')], ephemeral: true });
      }

      const result = await sackManagement(interaction.client, invoker, targetMember);
      return interaction.reply({
        embeds: [
          createSuccessEmbed(
            'Management Sacked',
            `Successfully sacked <@${targetMember.id}> from ${result.isManager ? 'Manager' : 'Assistant Manager'} at **${result.team.name}** (Case #${result.caseId}).`
          ),
        ],
      });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Sack action failed.')], ephemeral: true });
    }
  },
};
