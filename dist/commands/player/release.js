"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseCommand = void 0;
const discord_js_1 = require("discord.js");
const playerService_1 = require("../../services/playerService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
const client_1 = require("../../database/client");
exports.releaseCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('release')
        .setDescription('Release a player from your team')
        .addUserOption((opt) => opt.setName('player').setDescription('Target player to release').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for release').setRequired(false)),
    async execute(interaction) {
        const invoker = await interaction.guild?.members.fetch(interaction.user.id);
        const targetUser = interaction.options.getUser('player', true);
        const targetMember = await interaction.guild?.members.fetch(targetUser.id);
        const reason = interaction.options.getString('reason') || undefined;
        if (!invoker || !targetMember)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(invoker);
        try {
            const playerRecord = await client_1.prisma.player.findUnique({
                where: { discordId: targetMember.id },
            });
            if (!playerRecord || !playerRecord.teamId) {
                return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(`Player <@${targetMember.id}> is not currently on any team.`)], ephemeral: true });
            }
            if (!(0, permissionService_1.canManageTeam)(perms, playerRecord.teamId)) {
                return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You can only release players from your own team unless you are an Admin.')], ephemeral: true });
            }
            const result = await (0, playerService_1.releasePlayer)(interaction.client, invoker.id, targetMember, reason);
            return interaction.reply({
                embeds: [(0, embeds_1.createSuccessEmbed)('Player Released', `Released <@${targetMember.id}> from **${result.team.name}** (Case #${result.caseId}).`)],
            });
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Release failed.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=release.js.map