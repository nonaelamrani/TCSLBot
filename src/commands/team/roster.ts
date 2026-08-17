import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { getRoster } from '../../services/teamService';
import { createInfoEmbed, createErrorEmbed } from '../../utils/embeds';

export const rosterCommand = {
  data: new SlashCommandBuilder()
    .setName('roster')
    .setDescription('View the official team roster from PostgreSQL')
    .addIntegerOption((opt) => opt.setName('team').setDescription('Select team ID').setRequired(true).setAutocomplete(true)),

  async execute(interaction: ChatInputCommandInteraction) {
    try {
      const teamId = interaction.options.getInteger('team', true);
      const team = await getRoster(teamId);

      const managerText = team.managerId ? `<@${team.managerId}>` : '*None*';
      const assistantText = team.assistantManagerId ? `<@${team.assistantManagerId}>` : '*None*';

      const playerList = team.players
        .filter((p) => p.discordId !== team.managerId && p.discordId !== team.assistantManagerId)
        .map((p, i) => `${i + 1}. <@${p.discordId}>`)
        .join('\n');

      const embed = createInfoEmbed(
        `📋 Roster — ${team.name}`,
        `**Manager**:\n${managerText}\n\n` +
        `**Assistant Manager**:\n${assistantText}\n\n` +
        `**Players (${team.players.length})**:\n${playerList || '*No additional registered players*'}`
      );

      if (team.logoUrl) embed.setThumbnail(team.logoUrl);

      return interaction.reply({ embeds: [embed] });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Failed to retrieve roster.')], ephemeral: true });
    }
  },
};
