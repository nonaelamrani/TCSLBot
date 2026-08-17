"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postponementCommand = void 0;
const discord_js_1 = require("discord.js");
const postponementService_1 = require("../../services/postponementService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
exports.postponementCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('postponement')
        .setDescription('Postponement management commands')
        .addSubcommand((sub) => sub
        .setName('request')
        .setDescription('Request match postponement (Manager Only)')
        .addIntegerOption((opt) => opt.setName('match').setDescription('Select match ID').setRequired(true).setAutocomplete(true))
        .addIntegerOption((opt) => opt.setName('time').setDescription('Proposed Unix timestamp for new match time').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for postponement request').setRequired(true))),
    async execute(interaction) {
        const invoker = await interaction.guild?.members.fetch(interaction.user.id);
        if (!invoker)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(invoker);
        if (!perms.isManager && !perms.isAssistantManager) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('Only team Managers and Assistant Managers can request match postponements.')], ephemeral: true });
        }
        if (!perms.managedTeamId) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You are not currently managing an active team.')], ephemeral: true });
        }
        const matchId = interaction.options.getInteger('match', true);
        const proposedTime = interaction.options.getInteger('time', true);
        const reason = interaction.options.getString('reason', true);
        try {
            const result = await (0, postponementService_1.requestPostponement)(interaction.client, invoker.id, perms.managedTeamId, matchId, proposedTime, reason);
            return interaction.reply({
                embeds: [
                    (0, embeds_1.createSuccessEmbed)('Postponement Submitted', `Postponement request for Match **#${matchId}** submitted (Case #${result.caseId}). It has been forwarded to League Staff for approval.`),
                ],
                ephemeral: true,
            });
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Postponement request failed.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=postponement.js.map