import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { getUpcomingMatches } from '../../services/matchService';
import { getUserPermissions } from '../../permissions/permissionService';
import { createInfoEmbed, createErrorEmbed } from '../../utils/embeds';

export const matchesCommand = {
  data: new SlashCommandBuilder()
    .setName('matches')
    .setDescription('View upcoming scheduled matches'),

  async execute(interaction: ChatInputCommandInteraction) {
    const invoker = await interaction.guild?.members.fetch(interaction.user.id);
    if (!invoker) return;

    const perms = await getUserPermissions(invoker);
    const filterTeamId = perms.isAdmin ? undefined : perms.managedTeamId || undefined;

    try {
      const matches = await getUpcomingMatches(filterTeamId);

      if (matches.length === 0) {
        return interaction.reply({ embeds: [createInfoEmbed('Upcoming Matches', 'There are no upcoming scheduled matches.')] });
      }

      const list = matches
        .map(
          (m) =>
            `**Match #${m.id}**: **${m.team1.name}** vs **${m.team2.name}**\n` +
            `└ Time: <t:${Math.floor(m.currentTimestamp.getTime() / 1000)}:F> (${m.status})`
        )
        .join('\n\n');

      const embed = createInfoEmbed(
        filterTeamId ? '🏆 Your Team Upcoming Matches' : '🏆 All Upcoming Matches',
        list
      );

      return interaction.reply({ embeds: [embed] });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Failed to retrieve matches.')], ephemeral: true });
    }
  },
};
