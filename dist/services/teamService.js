"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTeam = createTeam;
exports.editTeam = editTeam;
exports.deleteTeam = deleteTeam;
exports.getTeamInfo = getTeamInfo;
exports.getRoster = getRoster;
const client_1 = require("../database/client");
async function createTeam(name, discordRoleId, logoUrl) {
    const existingName = await client_1.prisma.team.findFirst({
        where: { name, isDeleted: false },
    });
    if (existingName) {
        throw new Error(`A team named "${name}" already exists.`);
    }
    const existingRole = await client_1.prisma.team.findFirst({
        where: { discordRoleId, isDeleted: false },
    });
    if (existingRole) {
        throw new Error(`Discord role <@&${discordRoleId}> is already assigned to team "${existingRole.name}".`);
    }
    return client_1.prisma.team.create({
        data: {
            name,
            discordRoleId,
            logoUrl,
        },
    });
}
async function editTeam(teamId, data) {
    if (data.name) {
        const existingName = await client_1.prisma.team.findFirst({
            where: { name: data.name, isDeleted: false, NOT: { id: teamId } },
        });
        if (existingName) {
            throw new Error(`A team named "${data.name}" already exists.`);
        }
    }
    if (data.discordRoleId) {
        const existingRole = await client_1.prisma.team.findFirst({
            where: { discordRoleId: data.discordRoleId, isDeleted: false, NOT: { id: teamId } },
        });
        if (existingRole) {
            throw new Error(`Discord role <@&${data.discordRoleId}> is already assigned to another team.`);
        }
    }
    return client_1.prisma.team.update({
        where: { id: teamId },
        data,
    });
}
async function deleteTeam(teamId) {
    const team = await client_1.prisma.team.findUnique({
        where: { id: teamId },
        include: {
            players: true,
            matchesAsTeam1: { where: { status: { in: ['SCHEDULED', 'POSTPONEMENT_PENDING'] } } },
            matchesAsTeam2: { where: { status: { in: ['SCHEDULED', 'POSTPONEMENT_PENDING'] } } },
            offersFrom: { where: { status: 'PENDING' } },
            offersTo: { where: { status: 'PENDING' } },
        },
    });
    if (!team || team.isDeleted) {
        throw new Error('Team not found or already deleted.');
    }
    if (team.players.length > 0) {
        throw new Error(`Cannot delete team "${team.name}" because it still has ${team.players.length} players. Release or reassign players first.`);
    }
    if (team.managerId || team.assistantManagerId) {
        throw new Error(`Cannot delete team "${team.name}" because it still has assigned management. Sack or reassign managers first.`);
    }
    if (team.matchesAsTeam1.length > 0 || team.matchesAsTeam2.length > 0) {
        throw new Error(`Cannot delete team "${team.name}" because it has active upcoming matches.`);
    }
    if (team.offersFrom.length > 0 || team.offersTo.length > 0) {
        throw new Error(`Cannot delete team "${team.name}" because it has pending transfer offers.`);
    }
    // Soft delete to preserve historical stats, transfers, and logs
    return client_1.prisma.team.update({
        where: { id: teamId },
        data: { isDeleted: true },
    });
}
async function getTeamInfo(teamId) {
    const team = await client_1.prisma.team.findUnique({
        where: { id: teamId },
        include: {
            players: true,
        },
    });
    if (!team || team.isDeleted) {
        throw new Error('Team not found.');
    }
    return team;
}
async function getRoster(teamId) {
    const team = await client_1.prisma.team.findUnique({
        where: { id: teamId },
        include: {
            players: {
                orderBy: { createdAt: 'asc' },
            },
        },
    });
    if (!team || team.isDeleted) {
        throw new Error('Team not found.');
    }
    return team;
}
//# sourceMappingURL=teamService.js.map