import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { createOffer } from '../../services/playerService';
import { getUserPermissions } from '../../permissions/permissionService';
import { createSuccessEmbed, createErrorEmbed } from '../../utils/embeds';

export const offerCommand = {
  data: new SlashCommandBuilder()
    .setName('offer')
    .setDescription('Offer a player a contract to join your team')
    .addUserOption((opt) => opt.setName('player').setDescription('Target player').setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction) {
    const invoker = await interaction.guild?.members.fetch(interaction.user.id);
    const targetUser = interaction.options.getUser('player', true);
    const targetMember = await interaction.guild?.members.fetch(targetUser.id);

    if (!invoker || !targetMember) return;
    const perms = await getUserPermissions(invoker);

    if (!perms.isManager && !perms.isAssistantManager) {
      return interaction.reply({ embeds: [createErrorEmbed('Only Managers and Assistant Managers can make contract offers.')], ephemeral: true });
    }

    if (!perms.managedTeamId) {
      return interaction.reply({ embeds: [createErrorEmbed('You do not currently manage an active team.')], ephemeral: true });
    }

    try {
      const result = await createOffer(interaction.client, invoker.id, targetMember, perms.managedTeamId);
      return interaction.reply({
        embeds: [createSuccessEmbed('Offer Sent', `Sent contract offer to <@${targetMember.id}> to join **${result.team.name}**. The player has received a DM with response options.`)],
        ephemeral: true,
      });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Failed to send contract offer.')], ephemeral: true });
    }
  },
};
