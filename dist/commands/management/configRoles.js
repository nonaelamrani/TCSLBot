"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assistantRoleCommand = exports.managerRoleCommand = void 0;
const discord_js_1 = require("discord.js");
const configService_1 = require("../../services/configService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
exports.managerRoleCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('manager')
        .setDescription('Manager role configuration')
        .addSubcommand((sub) => sub
        .setName('role')
        .setDescription('Set the Manager Discord role (Admin Only)')
        .addRoleOption((opt) => opt.setName('role').setDescription('Role representing Managers').setRequired(true))),
    async execute(interaction) {
        const member = await interaction.guild?.members.fetch(interaction.user.id);
        if (!member)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(member);
        if (!perms.isAdmin) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not have permission to perform this action.')], ephemeral: true });
        }
        const role = interaction.options.getRole('role', true);
        await (0, configService_1.updateConfig)({ managerRoleId: role.id });
        return interaction.reply({
            embeds: [(0, embeds_1.createSuccessEmbed)('Configuration Updated', `Manager role configured to <@&${role.id}>.`)],
        });
    },
};
exports.assistantRoleCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('assistant')
        .setDescription('Assistant Manager role configuration')
        .addSubcommand((sub) => sub
        .setName('role')
        .setDescription('Set the Assistant Manager Discord role (Admin Only)')
        .addRoleOption((opt) => opt.setName('role').setDescription('Role representing Assistant Managers').setRequired(true))),
    async execute(interaction) {
        const member = await interaction.guild?.members.fetch(interaction.user.id);
        if (!member)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(member);
        if (!perms.isAdmin) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not have permission to perform this action.')], ephemeral: true });
        }
        const role = interaction.options.getRole('role', true);
        await (0, configService_1.updateConfig)({ assistantManagerRoleId: role.id });
        return interaction.reply({
            embeds: [(0, embeds_1.createSuccessEmbed)('Configuration Updated', `Assistant Manager role configured to <@&${role.id}>.`)],
        });
    },
};
//# sourceMappingURL=configRoles.js.map