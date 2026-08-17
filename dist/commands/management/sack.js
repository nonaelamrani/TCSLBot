"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sackCommand = void 0;
const discord_js_1 = require("discord.js");
const managementService_1 = require("../../services/managementService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
const client_1 = require("../../database/client");
exports.sackCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('sack')
        .setDescription('Sack a Manager or Assistant Manager from a team')
        .addUserOption((opt) => opt.setName('player').setDescription('Target manager/AM to sack').setRequired(true)),
    async execute(interaction) {
        const invoker = await interaction.guild?.members.fetch(interaction.user.id);
        const targetUser = interaction.options.getUser('player', true);
        const targetMember = await interaction.guild?.members.fetch(targetUser.id);
        if (!invoker || !targetMember)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(invoker);
        try {
            const team = await client_1.prisma.team.findFirst({
                where: {
                    isDeleted: false,
                    OR: [{ managerId: targetMember.id }, { assistantManagerId: targetMember.id }],
                },
            });
            if (!team) {
                return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(`User <@${targetMember.id}> is not a Manager or Assistant Manager of any active team.`)], ephemeral: true });
            }
            const isTargetManager = team.managerId === targetMember.id;
            const isTargetAM = team.assistantManagerId === targetMember.id;
            // Enforcement rules:
            // If target is Manager -> Only Admins can sack them.
            // If target is AM -> Manager of that team or Admin can sack them.
            if (isTargetManager && !perms.isAdmin) {
                return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('Only Admins can sack a team Manager.')], ephemeral: true });
            }
            if (isTargetAM && !perms.isAdmin && !(perms.isManager && perms.managedTeamId === team.id)) {
                return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not have permission to sack this Assistant Manager.')], ephemeral: true });
            }
            const result = await (0, managementService_1.sackManagement)(interaction.client, invoker, targetMember);
            return interaction.reply({
                embeds: [
                    (0, embeds_1.createSuccessEmbed)('Management Sacked', `Successfully sacked <@${targetMember.id}> from ${result.isManager ? 'Manager' : 'Assistant Manager'} at **${result.team.name}** (Case #${result.caseId}).`),
                ],
            });
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Sack action failed.')], ephemeral: true });
        }
    },
};
//# sourceMappingURL=sack.js.map