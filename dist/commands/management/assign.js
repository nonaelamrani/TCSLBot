"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assignCommand = void 0;
const discord_js_1 = require("discord.js");
const managementService_1 = require("../../services/managementService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
exports.assignCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('assign')
        .setDescription('Management assignment commands')
        .addSubcommand((sub) => sub
        .setName('manager')
        .setDescription('Assign a team Manager (Admin Only)')
        .addUserOption((opt) => opt.setName('player').setDescription('Target player').setRequired(true))
        .addIntegerOption((opt) => opt.setName('team').setDescription('Target team ID').setRequired(true).setAutocomplete(true)))
        .addSubcommand((sub) => sub
        .setName('assistant')
        .setDescription('Assign an Assistant Manager')
        .addUserOption((opt) => opt.setName('player').setDescription('Target player').setRequired(true))
        .addIntegerOption((opt) => opt.setName('team').setDescription('Target team ID').setRequired(true).setAutocomplete(true))),
    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const invoker = await interaction.guild?.members.fetch(interaction.user.id);
        const targetUser = interaction.options.getUser('player', true);
        const targetMember = await interaction.guild?.members.fetch(targetUser.id);
        const teamId = interaction.options.getInteger('team', true);
        if (!invoker || !targetMember)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(invoker);
        try {
            if (subcommand === 'manager') {
                if (!perms.isAdmin) {
                    return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not have permission to perform this action.')], ephemeral: true });
                }
                const result = await (0, managementService_1.assignManager)(interaction.client, invoker, targetMember, teamId);
                return interaction.reply({
                    embeds: [(0, embeds_1.createSuccessEmbed)('Manager Assigned', `Successfully assigned <@${targetMember.id}> as Manager of **${result.team.name}** (Case #${result.caseId}).`)],
                });
            }
            if (subcommand === 'assistant') {
                if (!(0, permissionService_1.canManageTeam)(perms, teamId) || (!perms.isAdmin && !perms.isManager)) {
                    return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not have permission to assign an Assistant Manager for this team.')], ephemeral: true });
                }
                const result = await (0, managementService_1.assignAssistant)(interaction.client, invoker, targetMember, teamId);
                return interaction.reply({
                    embeds: [(0, embeds_1.createSuccessEmbed)('Assistant Manager Assigned', `Successfully assigned <@${targetMember.id}> as Assistant Manager of **${result.team.name}** (Case #${result.caseId}).`)],
                });
            }
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Assignment failed.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=assign.js.map