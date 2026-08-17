import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { getPlayerInfo } from '../../services/playerService';
import { createInfoEmbed, createErrorEmbed } from '../../utils/embeds';

export const playerInfoCommand = {
  data: new SlashCommandBuilder()
    .setName('player')
    .setDescription('Player profile commands')
    .addSubcommand((sub) =>
      sub
        .setName('info')
        .setDescription('View public player profile and transfer history')
        .addUserOption((opt) => opt.setName('player').setDescription('Target player').setRequired(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetUser = interaction.options.getUser('player', true);

    try {
      const player = await getPlayerInfo(targetUser.id);

      const teamText = player?.team ? `**${player.team.name}** (<@&${player.team.discordRoleId}>)` : '*Free Agent*';
      const roleText = player?.role || 'PLAYER';
      const joinedDate = player?.joinedTeamAt ? `<t:${Math.floor(player.joinedTeamAt.getTime() / 1000)}:D>` : '*N/A*';

      const transferHistory = player?.transfers && player.transfers.length > 0
        ? player.transfers.map((t) => `• Case #${t.caseId}: Transferred <t:${Math.floor(t.createdAt.getTime() / 1000)}:R>`).join('\n')
        : '*No transfer history recorded*';

      const embed = createInfoEmbed(
        `⚽ Player Profile — ${targetUser.username}`,
        `**User**: <@${targetUser.id}>\n` +
        `**Current Team**: ${teamText}\n` +
        `**Management Status**: ${roleText}\n` +
        `**Joined Current Team**: ${joinedDate}\n\n` +
        `**Recent Transfers**:\n${transferHistory}`
      );

      embed.setThumbnail(targetUser.displayAvatarURL());

      return interaction.reply({ embeds: [embed] });
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'Failed to load player info.')], ephemeral: true });
    }
  },
};
