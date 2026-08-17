"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offerCommand = void 0;
const discord_js_1 = require("discord.js");
const playerService_1 = require("../../services/playerService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
exports.offerCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('offer')
        .setDescription('Offer a player a contract to join your team')
        .addUserOption((opt) => opt.setName('player').setDescription('Target player').setRequired(true)),
    async execute(interaction) {
        const invoker = await interaction.guild?.members.fetch(interaction.user.id);
        const targetUser = interaction.options.getUser('player', true);
        const targetMember = await interaction.guild?.members.fetch(targetUser.id);
        if (!invoker || !targetMember)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(invoker);
        if (!perms.isManager && !perms.isAssistantManager) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('Only Managers and Assistant Managers can make contract offers.')], ephemeral: true });
        }
        if (!perms.managedTeamId) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not currently manage an active team.')], ephemeral: true });
        }
        try {
            const result = await (0, playerService_1.createOffer)(interaction.client, invoker.id, targetMember, perms.managedTeamId);
            return interaction.reply({
                embeds: [(0, embeds_1.createSuccessEmbed)('Offer Sent', `Sent contract offer to <@${targetMember.id}> to join **${result.team.name}**. The player has received a DM with response options.`)],
                ephemeral: true,
            });
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Failed to send contract offer.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=offer.js.map