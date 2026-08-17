"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesCommand = void 0;
const discord_js_1 = require("discord.js");
const matchService_1 = require("../../services/matchService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
exports.matchesCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('matches')
        .setDescription('View upcoming scheduled matches'),
    async execute(interaction) {
        const invoker = await interaction.guild?.members.fetch(interaction.user.id);
        if (!invoker)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(invoker);
        const filterTeamId = perms.isAdmin ? undefined : perms.managedTeamId || undefined;
        try {
            const matches = await (0, matchService_1.getUpcomingMatches)(filterTeamId);
            if (matches.length === 0) {
                return interaction.reply({ embeds: [(0, embeds_1.createInfoEmbed)('Upcoming Matches', 'There are no upcoming scheduled matches.')] });
            }
            const list = matches
                .map((m) => `**Match #${m.id}**: **${m.team1.name}** vs **${m.team2.name}**\n` +
                `└ Time: <t:${Math.floor(m.currentTimestamp.getTime() / 1000)}:F> (${m.status})`)
                .join('\n\n');
            const embed = (0, embeds_1.createInfoEmbed)(filterTeamId ? '🏆 Your Team Upcoming Matches' : '🏆 All Upcoming Matches', list);
            return interaction.reply({ embeds: [embed] });
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Failed to retrieve matches.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=matches.js.map