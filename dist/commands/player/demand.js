"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.demandCommand = void 0;
const discord_js_1 = require("discord.js");
const client_1 = require("../../database/client");
const embeds_1 = require("../../utils/embeds");
exports.demandCommand = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('demand')
        .setDescription('Request a forced release from your current team (Player Only)'),
    async execute(interaction) {
        const userId = interaction.user.id;
        const player = await client_1.prisma.player.findUnique({
            where: { discordId: userId },
            include: { team: true },
        });
        if (!player || !player.team || !player.teamId) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('You are not currently signed to any team.')], ephemeral: true });
        }
        const modal = new discord_js_1.ModalBuilder()
            .setCustomId(`demand_modal_${player.teamId}`)
            .setTitle('Submit Release Demand');
        const reasonInput = new discord_js_1.TextInputBuilder()
            .setCustomId('demand_reason')
            .setLabel('Reason for demanding release')
            .setStyle(discord_js_1.TextInputStyle.Paragraph)
            .setPlaceholder('State why you are requesting a forced release...')
            .setRequired(true)
            .setMaxLength(500);
        const firstRow = new discord_js_1.ActionRowBuilder().addComponents(reasonInput);
        modal.addComponents(firstRow);
        await interaction.showModal(modal);
    },
};
//# sourceMappingURL=demand.js.map