"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleInteractionCreate = handleInteractionCreate;
const discord_js_1 = require("discord.js");
const commands_1 = require("../commands");
const client_1 = require("../database/client");
const playerService_1 = require("../services/playerService");
const postponementService_1 = require("../services/postponementService");
const caseService_1 = require("../services/caseService");
const auditService_1 = require("../services/auditService");
const embeds_1 = require("../utils/embeds");
const permissionService_1 = require("../permissions/permissionService");
const commandsCollection = (0, commands_1.getCommandsCollection)();
async function handleInteractionCreate(interaction) {
    // 1. Handle Slash Commands
    if (interaction.isChatInputCommand()) {
        const command = commandsCollection.get(interaction.commandName);
        if (!command)
            return;
        try {
            await command.execute(interaction);
        }
        catch (error) {
            console.error(`Error executing slash command ${interaction.commandName}:`, error);
            const replyOptions = {
                embeds: [(0, embeds_1.createErrorEmbed)('An unexpected error occurred while executing this command.')],
                ephemeral: true,
            };
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(replyOptions).catch(() => null);
            }
            else {
                await interaction.reply(replyOptions).catch(() => null);
            }
        }
        return;
    }
    // 2. Handle Autocomplete
    if (interaction.isAutocomplete()) {
        const { commandName } = interaction;
        const focusedOption = interaction.options.getFocused(true);
        try {
            if (focusedOption.name === 'team') {
                const teams = await client_1.prisma.team.findMany({
                    where: { isDeleted: false, name: { contains: focusedOption.value, mode: 'insensitive' } },
                    take: 25,
                });
                return interaction.respond(teams.map((t) => ({ name: t.name, value: t.id })));
            }
            if (focusedOption.name === 'match') {
                const matches = await client_1.prisma.match.findMany({
                    where: { status: { in: ['SCHEDULED', 'POSTPONEMENT_PENDING', 'POSTPONED'] } },
                    include: { team1: true, team2: true },
                    take: 25,
                });
                return interaction.respond(matches.map((m) => ({
                    name: `Match #${m.id}: ${m.team1.name} vs ${m.team2.name}`,
                    value: m.id,
                })));
            }
        }
        catch (err) {
            console.error('Autocomplete handling error:', err);
        }
        return;
    }
    // 3. Handle Button Interactions
    if (interaction.isButton()) {
        const { customId, user } = interaction;
        try {
            // Contract Offer Accept/Reject
            if (customId.startsWith('offer_accept_') || customId.startsWith('offer_reject_')) {
                const isAccept = customId.startsWith('offer_accept_');
                const offerId = parseInt(customId.replace(isAccept ? 'offer_accept_' : 'offer_reject_', ''), 10);
                const member = interaction.member || (await interaction.guild?.members.fetch(user.id));
                if (!member)
                    return;
                const result = await (0, playerService_1.processOfferResponse)(interaction.client, offerId, isAccept, member);
                const embed = isAccept
                    ? (0, embeds_1.createSuccessEmbed)('Contract Accepted', `Congratulations! You have accepted the contract and joined **${result.teamName}**!`)
                    : (0, embeds_1.createInfoEmbed)('Contract Rejected', `You have rejected the offer from **${result.teamName}**.`);
                return interaction.update({ embeds: [embed], components: [] });
            }
            // Postponement Staff Review Approve/Deny
            if (customId.startsWith('postpone_staff_approve_') || customId.startsWith('postpone_staff_deny_')) {
                const isApprove = customId.startsWith('postpone_staff_approve_');
                const postponementId = parseInt(customId.replace(isApprove ? 'postpone_staff_approve_' : 'postpone_staff_deny_', ''), 10);
                const member = interaction.member;
                if (member) {
                    const perms = await (0, permissionService_1.getUserPermissions)(member);
                    if (!perms.isAdmin) {
                        return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('Only League Staff / Admins can review postponement requests.')], ephemeral: true });
                    }
                }
                const result = await (0, postponementService_1.handleStaffPostponementDecision)(interaction.client, user.id, postponementId, isApprove);
                const embed = isApprove
                    ? (0, embeds_1.createSuccessEmbed)('Staff Approved', `Postponement request for Match #${result.postponement.matchId} approved by Staff. Sent to opposing manager for final review.`)
                    : (0, embeds_1.createErrorEmbed)(`Postponement request for Match #${result.postponement.matchId} denied by Staff.`);
                return interaction.update({ embeds: [embed], components: [] });
            }
            // Opposing Manager Postponement Accept/Reject/Counter
            if (customId.startsWith('postpone_opposing_accept_') || customId.startsWith('postpone_opposing_reject_')) {
                const isAccept = customId.startsWith('postpone_opposing_accept_');
                const postponementId = parseInt(customId.replace(isAccept ? 'postpone_opposing_accept_' : 'postpone_opposing_reject_', ''), 10);
                const result = await (0, postponementService_1.handleOpposingPostponementResponse)(interaction.client, user.id, postponementId, isAccept ? 'ACCEPT' : 'REJECT');
                const embed = isAccept
                    ? (0, embeds_1.createSuccessEmbed)('Postponement Accepted', `You accepted the proposed time for Match #${result.match?.id || postponementId}. Match time has been updated!`)
                    : (0, embeds_1.createInfoEmbed)('Postponement Rejected', `You rejected the postponement request for Match #${result.match?.id || postponementId}. Match remains at original time.`);
                return interaction.update({ embeds: [embed], components: [] });
            }
            // Counter-Offer Modal Trigger Button
            if (customId.startsWith('postpone_opposing_counter_')) {
                const postponementId = parseInt(customId.replace('postpone_opposing_counter_', ''), 10);
                const modal = new discord_js_1.ModalBuilder()
                    .setCustomId(`counter_modal_${postponementId}`)
                    .setTitle('Submit Counter-Offer Time');
                const timestampInput = new discord_js_1.TextInputBuilder()
                    .setCustomId('counter_timestamp')
                    .setLabel('Proposed Unix Timestamp')
                    .setStyle(discord_js_1.TextInputStyle.Short)
                    .setPlaceholder('e.g. 1700000000')
                    .setRequired(true);
                modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(timestampInput));
                return interaction.showModal(modal);
            }
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Button interaction failed.')], ephemeral: true }).catch(() => null);
        }
    }
    // 4. Handle Modal Submissions
    if (interaction.isModalSubmit()) {
        const { customId, user } = interaction;
        try {
            // Demand Reason Modal
            if (customId.startsWith('demand_modal_')) {
                const teamId = parseInt(customId.replace('demand_modal_', ''), 10);
                const reason = interaction.fields.getTextInputValue('demand_reason');
                const caseId = await (0, caseService_1.createCase)('DEMAND', user.id, undefined, teamId, reason);
                await client_1.prisma.demand.create({
                    data: {
                        caseId,
                        playerId: user.id,
                        teamId,
                        reason,
                        status: 'PENDING',
                    },
                });
                await (0, auditService_1.logAction)(interaction.client, caseId, 'Release Demand Submitted', user.id, undefined, teamId, `Forced release demanded`, [
                    { name: 'Reason', value: reason, inline: false },
                ]);
                return interaction.reply({
                    embeds: [(0, embeds_1.createSuccessEmbed)('Demand Submitted', `Your forced release demand has been submitted to League Staff for review (Case #${caseId}).`)],
                    ephemeral: true,
                });
            }
            // Counter-Offer Modal
            if (customId.startsWith('counter_modal_')) {
                const postponementId = parseInt(customId.replace('counter_modal_', ''), 10);
                const timestampStr = interaction.fields.getTextInputValue('counter_timestamp');
                const unixTimestamp = parseInt(timestampStr.trim(), 10);
                if (isNaN(unixTimestamp) || unixTimestamp <= 0) {
                    return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)('Invalid Unix timestamp format.')], ephemeral: true });
                }
                const result = await (0, postponementService_1.handleOpposingPostponementResponse)(interaction.client, user.id, postponementId, 'COUNTER', unixTimestamp);
                return interaction.reply({
                    embeds: [(0, embeds_1.createSuccessEmbed)('Counter-Offer Sent', `Counter-offer #${result.counterCount} sent to opposing manager with proposed time <t:${unixTimestamp}:F>.`)],
                    ephemeral: true,
                });
            }
        }
        catch (err) {
            return interaction.reply({ embeds: [(0, embeds_1.createErrorEmbed)(err.message || 'Modal submission failed.')], ephemeral: true }).catch(() => null);
        }
    }
}
//# sourceMappingURL=interactionCreate.js.map