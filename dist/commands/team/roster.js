"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rosterCommand = void 0;
const discord_js_1 = require("discord.js");
const teamService_1 = require("../../services/teamService");
const embeds_1 = require("../../utils/embeds");
exports.rosterCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('roster')
        .setDescription('View the official team roster from PostgreSQL')
        .addIntegerOption((opt) => opt.setName('team').setDescription('Select team ID').setRequired(true).setAutocomplete(true)),
    async execute(interaction) {
        try {
            const teamId = interaction.options.getInteger('team', true);
            const team = await (0, teamService_1.getRoster)(teamId);
            const managerText = team.managerId ? `<@${team.managerId}>` : '*None*';
            const assistantText = team.assistantManagerId ? `<@${team.assistantManagerId}>` : '*None*';
            const playerList = team.players
                .filter((p) => p.discordId !== team.managerId && p.discordId !== team.assistantManagerId)
                .map((p, i) => `${i + 1}. <@${p.discordId}>`)
                .join('\n');
            const embed = (0, embeds_1.createInfoEmbed)(`📋 Roster — ${team.name}`, `**Manager**:\n${managerText}\n\n` +
                `**Assistant Manager**:\n${assistantText}\n\n` +
                `**Players (${team.players.length})**:\n${playerList || '*No additional registered players*'}`);
            if (team.logoUrl)
                embed.setThumbnail(team.logoUrl);
            return interaction.reply({ embeds: [embed] });
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Failed to retrieve roster.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=roster.js.map