"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminBackupCommand = exports.logsChannelCommand = void 0;
const discord_js_1 = require("discord.js");
const configService_1 = require("../../services/configService");
const permissionService_1 = require("../../permissions/permissionService");
const embeds_1 = require("../../utils/embeds");
const client_1 = require("../../database/client");
exports.logsChannelCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('logs')
        .setDescription('Log channel configuration')
        .addSubcommand((sub) => sub
        .setName('channel')
        .setDescription('Set the league audit logs channel (Admin Only)')
        .addChannelOption((opt) => opt.setName('channel').setDescription('Log channel').setRequired(true))),
    async execute(interaction) {
        const member = await interaction.guild?.members.fetch(interaction.user.id);
        if (!member)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(member);
        if (!perms.isAdmin) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not have permission to perform this action.')], ephemeral: true });
        }
        const channel = interaction.options.getChannel('channel', true);
        await (0, configService_1.updateConfig)({ logsChannelId: channel.id });
        return interaction.reply({
            embeds: [(0, embeds_1.createSuccessEmbed)('Configuration Updated', `League audit logs channel set to <#${channel.id}>.`)],
        });
    },
};
exports.adminBackupCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('admin')
        .setDescription('League administrative actions')
        .addSubcommand((sub) => sub
        .setName('backup')
        .setDescription('Export a safe logical JSON database backup (Admin Only)')),
    async execute(interaction) {
        const member = await interaction.guild?.members.fetch(interaction.user.id);
        if (!member)
            return;
        const perms = await (0, permissionService_1.getUserPermissions)(member);
        if (!perms.isAdmin) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You do not have permission to perform this action.')], ephemeral: true });
        }
        try {
            await interaction.deferReply({ ephemeral: true });
            const backupData = {
                exportedAt: new Date().toISOString(),
                teams: await client_1.prisma.team.findMany(),
                players: await client_1.prisma.player.findMany(),
                offers: await client_1.prisma.offer.findMany(),
                transfers: await client_1.prisma.transfer.findMany(),
                releases: await client_1.prisma.release.findMany(),
                demands: await client_1.prisma.demand.findMany(),
                matches: await client_1.prisma.match.findMany(),
                postponements: await client_1.prisma.postponement.findMany(),
                cases: await client_1.prisma.case.findMany(),
                auditLogs: await client_1.prisma.auditLog.findMany(),
            };
            const buffer = Buffer.from(JSON.stringify(backupData, null, 2), 'utf-8');
            const attachment = new discord_js_1.AttachmentBuilder(buffer, {
                name: `league_database_backup_${Date.now()}.json`,
            });
            return interaction.editReply({
                content: '📦 **Database Logical Backup Generated Successfully**',
                files: [attachment],
            });
        }
        catch (err) {
            return interaction.editReply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Backup generation failed.')] });
        }
    },
};
//# sourceMappingURL=admin.js.map