"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestPostponement = requestPostponement;
exports.handleStaffPostponementDecision = handleStaffPostponementDecision;
exports.handleOpposingPostponementResponse = handleOpposingPostponementResponse;
const discord_js_1 = require("discord.js");
const client_1 = require("../database/client");
const caseService_1 = require("./caseService");
const auditService_1 = require("./auditService");
const configService_1 = require("./configService");
const embeds_1 = require("../utils/embeds");
async function requestPostponement(client, requestingUserId, requestingTeamId, matchId, proposedUnixTimestamp, reason) {
    const match = await client_1.prisma.match.findUnique({
        where: { id: matchId },
        include: { team1: true, team2: true },
    });
    if (!match || (match.team1Id !== requestingTeamId && match.team2Id !== requestingTeamId)) {
        throw new Error('Match not found or your team is not a participant in this match.');
    }
    if (match.status === 'COMPLETED' || match.status === 'CANCELLED') {
        throw new Error('This match has already completed or been cancelled.');
    }
    const existingPending = await client_1.prisma.postponement.findFirst({
        where: {
            matchId,
            status: { in: ['PENDING_STAFF', 'PENDING_OPPOSING'] },
        },
    });
    if (existingPending) {
        throw new Error(`Match #${matchId} already has an active postponement request in progress.`);
    }
    const proposedDate = new Date(proposedUnixTimestamp * 1000);
    const caseId = await (0, caseService_1.createCase)('POSTPONEMENT_REQUEST', requestingUserId, undefined, requestingTeamId, `Postponement requested for Match #${matchId}`);
    const postponement = await client_1.prisma.postponement.create({
        data: {
            caseId,
            matchId,
            requestingTeamId,
            requestingUserId,
            proposedTimestamp: proposedDate,
            reason,
            status: 'PENDING_STAFF',
            actions: {
                create: {
                    actionType: 'REQUESTED',
                    actorId: requestingUserId,
                    proposedTime: proposedDate,
                    comment: reason,
                },
            },
        },
        include: { match: true },
    });
    // Update match status to POSTPONEMENT_PENDING
    await client_1.prisma.match.update({
        where: { id: matchId },
        data: { status: 'POSTPONEMENT_PENDING' },
    });
    // Dispatch request to Staff Postponement Channel
    const config = await (0, configService_1.getConfig)();
    if (config.postponementChannelId) {
        const channel = await client.channels.fetch(config.postponementChannelId).catch(() => null);
        if (channel && channel.isTextBased()) {
            const embed = (0, embeds_1.createInfoEmbed)(`📌 POSTPONEMENT REQUEST — Case #${caseId}`, `**Match #${match.id}**: ${match.team1.name} vs ${match.team2.name}\n` +
                `**Requested By**: <@${requestingUserId}>\n` +
                `**Original Time**: <t:${Math.floor(match.originalTimestamp.getTime() / 1000)}:F>\n` +
                `**Proposed Time**: <t:${proposedUnixTimestamp}:F>\n\n` +
                `**Reason**: ${reason}`);
            const buttons = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
                .setCustomId(`postpone_staff_approve_${postponement.id}`)
                .setLabel('Approve Request')
                .setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder()
                .setCustomId(`postpone_staff_deny_${postponement.id}`)
                .setLabel('Deny Request')
                .setStyle(discord_js_1.ButtonStyle.Danger));
            await channel.send({ embeds: [embed], components: [buttons] });
        }
    }
    await (0, auditService_1.logAction)(client, caseId, 'Postponement Requested', requestingUserId, undefined, requestingTeamId, `Postponement requested for Match #${matchId}`, [
        { name: 'Match ID', value: `#${matchId}`, inline: true },
        { name: 'Proposed Time', value: `<t:${proposedUnixTimestamp}:F>`, inline: false },
    ]);
    return { postponement, caseId };
}
async function handleStaffPostponementDecision(client, staffUserId, postponementId, approved) {
    const postponement = await client_1.prisma.postponement.findUnique({
        where: { id: postponementId },
        include: {
            match: { include: { team1: true, team2: true } },
        },
    });
    if (!postponement || postponement.status !== 'PENDING_STAFF') {
        throw new Error('This postponement request is no longer pending staff review.');
    }
    const match = postponement.match;
    if (!approved) {
        // Staff Denial
        await client_1.prisma.$transaction([
            client_1.prisma.postponement.update({
                where: { id: postponementId },
                data: { status: 'STAFF_DENIED' },
            }),
            client_1.prisma.match.update({
                where: { id: match.id },
                data: { status: 'SCHEDULED' },
            }),
            client_1.prisma.postponementAction.create({
                data: {
                    postponementId,
                    actionType: 'STAFF_DENIED',
                    actorId: staffUserId,
                    comment: 'Denied by Staff',
                },
            }),
        ]);
        await (0, auditService_1.logAction)(client, postponement.caseId, 'Postponement Staff Denied', staffUserId, postponement.requestingUserId, postponement.requestingTeamId, `Staff denied postponement for Match #${match.id}`, [
            { name: 'Match ID', value: `#${match.id}`, inline: true },
        ]);
        return { approved: false, postponement };
    }
    // Staff Approval -> Identify Opposing Manager Automatically
    const opposingTeamId = match.team1Id === postponement.requestingTeamId ? match.team2Id : match.team1Id;
    const opposingTeam = match.team1Id === postponement.requestingTeamId ? match.team2 : match.team1;
    if (!opposingTeam.managerId && !opposingTeam.assistantManagerId) {
        throw new Error(`Opposing team "${opposingTeam.name}" has no assigned Manager or Assistant Manager to receive the DM.`);
    }
    const targetManagerId = opposingTeam.managerId || opposingTeam.assistantManagerId;
    await client_1.prisma.$transaction([
        client_1.prisma.postponement.update({
            where: { id: postponementId },
            data: { status: 'PENDING_OPPOSING' },
        }),
        client_1.prisma.postponementAction.create({
            data: {
                postponementId,
                actionType: 'STAFF_APPROVED',
                actorId: staffUserId,
                comment: 'Approved by Staff',
            },
        }),
    ]);
    // Send DM to Opposing Manager
    try {
        const targetUser = await client.users.fetch(targetManagerId);
        const proposedUnix = Math.floor(postponement.proposedTimestamp.getTime() / 1000);
        const currentUnix = Math.floor(match.currentTimestamp.getTime() / 1000);
        const embed = (0, embeds_1.createInfoEmbed)('📅 Postponement Request Received', `Staff has approved a postponement request for **Match #${match.id}** (${match.team1.name} vs ${match.team2.name}).\n\n` +
            `**Current Match Time**: <t:${currentUnix}:F>\n` +
            `**Proposed Match Time**: <t:${proposedUnix}:F>\n` +
            `**Reason**: ${postponement.reason}\n\n` +
            `Please accept, reject, or submit a counter-offer below.`);
        const buttons = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
            .setCustomId(`postpone_opposing_accept_${postponement.id}`)
            .setLabel('Accept Time')
            .setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder()
            .setCustomId(`postpone_opposing_reject_${postponement.id}`)
            .setLabel('Reject Request')
            .setStyle(discord_js_1.ButtonStyle.Danger), new discord_js_1.ButtonBuilder()
            .setCustomId(`postpone_opposing_counter_${postponement.id}`)
            .setLabel('Counter-Offer')
            .setStyle(discord_js_1.ButtonStyle.Primary));
        await targetUser.send({ embeds: [embed], components: [buttons] });
    }
    catch (err) {
        console.error(`Could not DM opposing manager ${targetManagerId}:`, err);
    }
    await (0, auditService_1.logAction)(client, postponement.caseId, 'Postponement Staff Approved', staffUserId, targetManagerId, opposingTeamId, `Staff approved postponement for Match #${match.id}. Sent to opposing manager.`, [
        { name: 'Match ID', value: `#${match.id}`, inline: true },
        { name: 'Opposing Manager', value: `<@${targetManagerId}>`, inline: true },
    ]);
    return { approved: true, postponement };
}
async function handleOpposingPostponementResponse(client, respondingUserId, postponementId, action, newProposedUnixTimestamp) {
    const postponement = await client_1.prisma.postponement.findUnique({
        where: { id: postponementId },
        include: { match: { include: { team1: true, team2: true } } },
    });
    if (!postponement || postponement.status !== 'PENDING_OPPOSING') {
        throw new Error('This postponement request is no longer active.');
    }
    const match = postponement.match;
    if (action === 'ACCEPT') {
        await client_1.prisma.$transaction([
            client_1.prisma.postponement.update({
                where: { id: postponementId },
                data: { status: 'ACCEPTED' },
            }),
            client_1.prisma.match.update({
                where: { id: match.id },
                data: {
                    currentTimestamp: postponement.proposedTimestamp,
                    status: 'POSTPONED',
                },
            }),
            client_1.prisma.postponementAction.create({
                data: {
                    postponementId,
                    actionType: 'OPPOSING_ACCEPTED',
                    actorId: respondingUserId,
                    comment: 'Accepted final postponement time',
                },
            }),
        ]);
        await (0, auditService_1.logAction)(client, postponement.caseId, 'Postponement Accepted', respondingUserId, postponement.requestingUserId, match.team1Id, `Postponement accepted for Match #${match.id}`, [
            { name: 'Match ID', value: `#${match.id}`, inline: true },
            { name: 'New Scheduled Time', value: `<t:${Math.floor(postponement.proposedTimestamp.getTime() / 1000)}:F>`, inline: false },
        ]);
        return { status: 'ACCEPTED', match };
    }
    if (action === 'REJECT') {
        await client_1.prisma.$transaction([
            client_1.prisma.postponement.update({
                where: { id: postponementId },
                data: { status: 'REJECTED' },
            }),
            client_1.prisma.match.update({
                where: { id: match.id },
                data: { status: 'SCHEDULED' },
            }),
            client_1.prisma.postponementAction.create({
                data: {
                    postponementId,
                    actionType: 'OPPOSING_REJECTED',
                    actorId: respondingUserId,
                    comment: 'Rejected postponement',
                },
            }),
        ]);
        await (0, auditService_1.logAction)(client, postponement.caseId, 'Postponement Rejected', respondingUserId, postponement.requestingUserId, match.team1Id, `Postponement rejected for Match #${match.id}`, [
            { name: 'Match ID', value: `#${match.id}`, inline: true },
        ]);
        return { status: 'REJECTED', match };
    }
    // Counter-offer workflow
    if (!newProposedUnixTimestamp) {
        throw new Error('Counter-offer requires a new proposed Unix timestamp.');
    }
    if (postponement.counterCount >= 3) {
        throw new Error('Maximum limit of 3 counter-offers reached. Staff intervention is now required.');
    }
    const counterDate = new Date(newProposedUnixTimestamp * 1000);
    const newCounterCount = postponement.counterCount + 1;
    await client_1.prisma.$transaction([
        client_1.prisma.postponement.update({
            where: { id: postponementId },
            data: {
                proposedTimestamp: counterDate,
                counterCount: newCounterCount,
            },
        }),
        client_1.prisma.postponementAction.create({
            data: {
                postponementId,
                actionType: 'COUNTER_OFFER',
                actorId: respondingUserId,
                proposedTime: counterDate,
                comment: `Counter-offer #${newCounterCount}`,
            },
        }),
    ]);
    // DM the opposing side manager (swap recipient)
    const recipientUserId = postponement.requestingUserId;
    try {
        const user = await client.users.fetch(recipientUserId);
        const embed = (0, embeds_1.createInfoEmbed)(`🔄 Counter-Offer Received (Attempt #${newCounterCount}/3)`, `A counter-offer for **Match #${match.id}** has been proposed.\n\n` +
            `**New Proposed Time**: <t:${newProposedUnixTimestamp}:F>\n\n` +
            `Click below to Accept, Reject, or Counter-Offer.`);
        const buttons = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder()
            .setCustomId(`postpone_opposing_accept_${postponement.id}`)
            .setLabel('Accept Counter-Offer')
            .setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder()
            .setCustomId(`postpone_opposing_reject_${postponement.id}`)
            .setLabel('Reject Request')
            .setStyle(discord_js_1.ButtonStyle.Danger), ...(newCounterCount < 3
            ? [
                new discord_js_1.ButtonBuilder()
                    .setCustomId(`postpone_opposing_counter_${postponement.id}`)
                    .setLabel('Counter-Offer')
                    .setStyle(discord_js_1.ButtonStyle.Primary),
            ]
            : []));
        await user.send({ embeds: [embed], components: [buttons] });
    }
    catch (err) {
        console.error(`Could not send counter-offer DM to ${recipientUserId}:`, err);
    }
    return { status: 'COUNTER_OFFERED', counterCount: newCounterCount };
}
//# sourceMappingURL=postponementService.js.map