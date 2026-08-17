import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { createMatch, getMatchDetails } from '../../services/matchService';
import { getUserPermissions } from '../../permissions/permissionService';
import { createSuccessEmbed, createErrorEmbed, createInfoEmbed } from '../../utils/embeds';

export const matchCommand = {
  data: new SlashCommandBuilder()
    .setName('match')
    .setDescription('Match scheduling commands')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Create a new match schedule (Admin/Staff Only)')
        .addIntegerOption((opt) => opt.setName('team1').setDescription('First team').setRequired(true).setAutocomplete(true))
        .addIntegerOption((opt) => opt.setName('team2').setDescription('Second team').setRequired(true).setAutocomplete(true))
        .addIntegerOption((opt) => opt.setName('time').setDescription('Unix timestamp of match start (e.g. 1700000000)').setRequired(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('info')
        .setDescription('View deep details and postponement history of a match')
        .addIntegerOption((opt) => opt.setName('match').setDescription('Select match ID').setRequired(true).setAutocomplete(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand();
    const invoker = await interaction.guild?.members.fetch(interaction.user.id);
    if (!invoker) return;

    const perms = await getUserPermissions(invoker);

    try {
      if (subcommand === 'create') {
        if (!perms.isAdmin) {
          return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to schedule matches.')], ephemeral: true });
        }

        const team1Id = interaction.options.getInteger('team1', true);
        const team2Id = interaction.options.getInteger('team2', true);
        const timestamp = interaction.options.getInteger('time', true);

        const result = await createMatch(interaction.client, invoker.id, team1Id, team2Id, timestamp);
        return interaction.reply({
          embeds: [
            createSuccessEmbed(
              'Match Scheduled',
              `Match **#${result.match.id}** created: **${result.team1.name} vs ${result.team2.name}** for <t:${timestamp}:F> (Case #${result.caseId}).`
            ),
          ],
        });
      }

      if (subcommand === 'info') {
        const matchId = interaction.options.getInteger('match', true);
        const match = await getMatchDetails(matchId);

        const origUnix = Math.floor(match.originalTimestamp.getTime() / 1000);
        const currUnix = Math.floor(match.currentTimestamp.getTime() / 1000);

        const postponeHistory = match.postponements.length > 0
          ? match.postponements
              .map(
                (p) =>
                  `• Case #${p.caseId} (${p.status}): Proposed <t:${Math.floor(p.proposedTimestamp.getTime() / 1000)}:f> by <@${p.requestingUserId}>`
              )
              .join('\n')
          : '*No postponements recorded*';

        const embed = createInfoEmbed(
          `⚔️ Match #${match.id} — Details`,
          `**Teams**: **${match.team1.name}** vs **${match.team2.name}**\n` +
          `**Original Time**: <t:${origUnix}:F>\n` +
          `**Current Scheduled Time**: <t:${currUnix}:F>\n` +
          `**Status**: ${match.status}\n\n` +
          `**Postponement History**:\n${postponeHistory}`
        );

        return interaction.reply({ embeds: [embed] });
      }
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Match command failed.')], ephemeral: true });
    }
  },
};
