"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assignManager = assignManager;
exports.assignAssistant = assignAssistant;
exports.sackManagement = sackManagement;
const client_1 = require("../database/client");
const caseService_1 = require("./caseService");
const auditService_1 = require("./auditService");
const configService_1 = require("./configService");
async function assignManager(client, guildMember, targetMember, teamId) {
    const team = await client_1.prisma.team.findUnique({ where: { id: teamId } });
    if (!team || team.isDeleted) {
        throw new Error('Team not found.');
    }
    // Check if player manages another team
    const managingOther = await client_1.prisma.team.findFirst({
        where: {
            isDeleted: false,
            OR: [{ managerId: targetMember.id }, { assistantManagerId: targetMember.id }],
        },
    });
    if (managingOther) {
        throw new Error(`User <@${targetMember.id}> is already a Manager or Assistant Manager of "${managingOther.name}".`);
    }
    // Transaction: set managerId on team and create/update player record
    await client_1.prisma.$transaction(async (tx) => {
        // Clear old manager if any
        if (team.managerId) {
            await tx.player.updateMany({
                where: { discordId: team.managerId },
                data: { role: 'PLAYER' },
            });
        }
        await tx.team.update({
            where: { id: teamId },
            data: { managerId: targetMember.id },
        });
        await tx.player.upsert({
            where: { discordId: targetMember.id },
            create: {
                discordId: targetMember.id,
                teamId: team.id,
                role: 'MANAGER',
                joinedTeamAt: new Date(),
            },
            update: {
                teamId: team.id,
                role: 'MANAGER',
                joinedTeamAt: new Date(),
            },
        });
    });
    // Assign Discord roles
    const config = await (0, configService_1.getConfig)();
    try {
        if (team.discordRoleId)
            await targetMember.roles.add(team.discordRoleId);
        if (config.managerRoleId)
            await targetMember.roles.add(config.managerRoleId);
    }
    catch (err) {
        console.error('Failed to sync Discord roles for Manager:', err);
    }
    // Case & Log
    const caseId = await (0, caseService_1.createCase)('ASSIGN_MANAGER', guildMember.id, targetMember.id, team.id, `Assigned as Manager of ${team.name}`);
    await (0, auditService_1.logAction)(client, caseId, 'Assign Manager', guildMember.id, targetMember.id, team.id, `Assigned as Manager of ${team.name}`, [
        { name: 'Team', value: team.name, inline: true },
    ]);
    return { team, caseId };
}
async function assignAssistant(client, guildMember, targetMember, teamId) {
    const team = await client_1.prisma.team.findUnique({ where: { id: teamId } });
    if (!team || team.isDeleted) {
        throw new Error('Team not found.');
    }
    const managingOther = await client_1.prisma.team.findFirst({
        where: {
            isDeleted: false,
            OR: [{ managerId: targetMember.id }, { assistantManagerId: targetMember.id }],
        },
    });
    if (managingOther) {
        throw new Error(`User <@${targetMember.id}> is already a Manager or Assistant Manager of "${managingOther.name}".`);
    }
    await client_1.prisma.$transaction(async (tx) => {
        if (team.assistantManagerId) {
            await tx.player.updateMany({
                where: { discordId: team.assistantManagerId },
                data: { role: 'PLAYER' },
            });
        }
        await tx.team.update({
            where: { id: teamId },
            data: { assistantManagerId: targetMember.id },
        });
        await tx.player.upsert({
            where: { discordId: targetMember.id },
            create: {
                discordId: targetMember.id,
                teamId: team.id,
                role: 'ASSISTANT_MANAGER',
                joinedTeamAt: new Date(),
            },
            update: {
                teamId: team.id,
                role: 'ASSISTANT_MANAGER',
                joinedTeamAt: new Date(),
            },
        });
    });
    const config = await (0, configService_1.getConfig)();
    try {
        if (team.discordRoleId)
            await targetMember.roles.add(team.discordRoleId);
        if (config.assistantManagerRoleId)
            await targetMember.roles.add(config.assistantManagerRoleId);
    }
    catch (err) {
        console.error('Failed to sync Discord roles for Assistant Manager:', err);
    }
    const caseId = await (0, caseService_1.createCase)('ASSIGN_ASSISTANT', guildMember.id, targetMember.id, team.id, `Assigned as Assistant Manager of ${team.name}`);
    await (0, auditService_1.logAction)(client, caseId, 'Assign Assistant Manager', guildMember.id, targetMember.id, team.id, `Assigned as Assistant Manager of ${team.name}`, [
        { name: 'Team', value: team.name, inline: true },
    ]);
    return { team, caseId };
}
async function sackManagement(client, guildMember, targetMember) {
    const team = await client_1.prisma.team.findFirst({
        where: {
            isDeleted: false,
            OR: [{ managerId: targetMember.id }, { assistantManagerId: targetMember.id }],
        },
    });
    if (!team) {
        throw new Error(`User <@${targetMember.id}> is not currently a Manager or Assistant Manager of any team.`);
    }
    const isManager = team.managerId === targetMember.id;
    const isAM = team.assistantManagerId === targetMember.id;
    await client_1.prisma.$transaction(async (tx) => {
        if (isManager) {
            await tx.team.update({
                where: { id: team.id },
                data: { managerId: null },
            });
        }
        else if (isAM) {
            await tx.team.update({
                where: { id: team.id },
                data: { assistantManagerId: null },
            });
        }
        await tx.player.update({
            where: { discordId: targetMember.id },
            data: { role: 'PLAYER' },
        });
    });
    const config = await (0, configService_1.getConfig)();
    try {
        if (isManager && config.managerRoleId)
            await targetMember.roles.remove(config.managerRoleId);
        if (isAM && config.assistantManagerRoleId)
            await targetMember.roles.remove(config.assistantManagerRoleId);
    }
    catch (err) {
        console.error('Failed to remove Discord management role on sack:', err);
    }
    const title = isManager ? 'Sack Manager' : 'Sack Assistant Manager';
    const caseId = await (0, caseService_1.createCase)('SACK', guildMember.id, targetMember.id, team.id, `Sacked from ${team.name}`);
    await (0, auditService_1.logAction)(client, caseId, title, guildMember.id, targetMember.id, team.id, `Sacked from management role at ${team.name}`, [
        { name: 'Team', value: team.name, inline: true },
        { name: 'Role Removed', value: isManager ? 'Manager' : 'Assistant Manager', inline: true },
    ]);
    return { team, isManager, caseId };
}
//# sourceMappingURL=managementService.js.map