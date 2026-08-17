"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.playerInfoCommand = void 0;
const discord_js_1 = require("discord.js");
const playerService_1 = require("../../services/playerService");
const embeds_1 = require("../../utils/embeds");
exports.playerInfoCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('player')
        .setDescription('Player profile commands')
        .addSubcommand((sub) => sub
        .setName('info')
        .setDescription('View public player profile and transfer history')
        .addUserOption((opt) => opt.setName('player').setDescription('Target player').setRequired(true))),
    async execute(interaction) {
        const targetUser = interaction.options.getUser('player', true);
        try {
            const player = await (0, playerService_1.getPlayerInfo)(targetUser.id);
            const teamText = player?.team ? `**${player.team.name}** (<@&${player.team.discordRoleId}>)` : '*Free Agent*';
            const roleText = player?.role || 'PLAYER';
            const joinedDate = player?.joinedTeamAt ? `<t:${Math.floor(player.joinedTeamAt.getTime() / 1000)}:D>` : '*N/A*';
            const transferHistory = player?.transfers && player.transfers.length > 0
                ? player.transfers.map((t) => `• Case #${t.caseId}: Transferred <t:${Math.floor(t.createdAt.getTime() / 1000)}:R>`).join('\n')
                : '*No transfer history recorded*';
            const embed = (0, embeds_1.createInfoEmbed)(`⚽ Player Profile — ${targetUser.username}`, `**User**: <@${targetUser.id}>\n` +
                `**Current Team**: ${teamText}\n` +
                `**Management Status**: ${roleText}\n` +
                `**Joined Current Team**: ${joinedDate}\n\n` +
                `**Recent Transfers**:\n${transferHistory}`);
            embed.setThumbnail(targetUser.displayAvatarURL());
            return interaction.reply({ embeds: [embed] });
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Failed to load player info.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=playerInfo.js.map