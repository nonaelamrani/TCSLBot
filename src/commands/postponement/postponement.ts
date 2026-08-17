import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { requestPostponement } from '../../services/postponementService';
import { getUserPermissions } from '../../permissions/permissionService';
import { createSuccessEmbed, createErrorEmbed } from '../../utils/embeds';

export const postponementCommand = {
  data: new SlashCommandBuilder()
    .setName('postponement')
    .setDescription('Postponement management commands')
    .addSubcommand((sub) =>
      sub
        .setName('request')
        .setDescription('Request match postponement (Manager Only)')
        .addIntegerOption((opt) => opt.setName('match').setDescription('Select match ID').setRequired(true).setAutocomplete(true))
        .addIntegerOption((opt) => opt.setName('time').setDescription('Proposed Unix timestamp for new match time').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for postponement request').setRequired(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const invoker = await interaction.guild?.members.fetch(interaction.user.id);
    if (!invoker) return;

    const perms = await getUserPermissions(invoker);

    if (!perms.isManager && !perms.isAssistantManager) {
      return interaction.reply({ embeds: [createErrorEmbed('Only team Managers and Assistant Managers can request match postponements.')], ephemeral: true });
    }

    if (!perms.managedTeamId) {
      return interaction.reply({ embeds: [createErrorEmbed('You are not currently managing an active team.')], ephemeral: true });
    }

    const matchId = interaction.options.getInteger('match', true);
    const proposedTime = interaction.options.getInteger('time', true);
    const reason = interaction.options.getString('reason', true);

    try {
      const result = await requestPostponement(
        interaction.client,
        invoker.id,
        perms.managedTeamId,
        matchId,
        proposedTime,
        reason
      );

      return interaction.reply({
        embeds: [
          createSuccessEmbed(
            'Postponement Submitted',
            `Postponement request for Match **#${matchId}** submitted (Case #${result.caseId}). It has been forwarded to League Staff for approval.`
          ),
        ],
        ephemeral: true,
      });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Postponement request failed.')], ephemeral: true });
    }
  },
};
