"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMatch = createMatch;
exports.getUpcomingMatches = getUpcomingMatches;
exports.getMatchDetails = getMatchDetails;
const client_1 = require("../database/client");
const caseService_1 = require("./caseService");
const auditService_1 = require("./auditService");
async function createMatch(client, createdById, team1Id, team2Id, timestampUnix) {
    if (team1Id === team2Id) {
        throw new Error('Team 1 and Team 2 cannot be the exact same team.');
    }
    const team1 = await client_1.prisma.team.findUnique({ where: { id: team1Id } });
    const team2 = await client_1.prisma.team.findUnique({ where: { id: team2Id } });
    if (!team1 || team1.isDeleted || !team2 || team2.isDeleted) {
        throw new Error('One or both selected teams do not exist.');
    }
    const matchDate = new Date(timestampUnix * 1000);
    // Check for duplicate active match
    const duplicate = await client_1.prisma.match.findFirst({
        where: {
            team1Id,
            team2Id,
            originalTimestamp: matchDate,
            status: { in: ['SCHEDULED', 'POSTPONEMENT_PENDING', 'POSTPONED'] },
        },
    });
    if (duplicate) {
        throw new Error(`A match between ${team1.name} and ${team2.name} is already scheduled for that exact time (Match #${duplicate.id}).`);
    }
    const match = await client_1.prisma.match.create({
        data: {
            team1Id,
            team2Id,
            originalTimestamp: matchDate,
            currentTimestamp: matchDate,
            status: 'SCHEDULED',
            createdById,
        },
    });
    const caseId = await (0, caseService_1.createCase)('MATCH_CREATE', createdById, undefined, undefined, `Match #${match.id} created: ${team1.name} vs ${team2.name}`);
    await (0, auditService_1.logAction)(client, caseId, 'Match Created', createdById, undefined, undefined, `Match #${match.id} created: ${team1.name} vs ${team2.name}`, [
        { name: 'Match ID', value: `#${match.id}`, inline: true },
        { name: 'Teams', value: `${team1.name} vs ${team2.name}`, inline: true },
        { name: 'Scheduled Time', value: `<t:${timestampUnix}:F>`, inline: false },
    ]);
    return { match, team1, team2, caseId };
}
async function getUpcomingMatches(teamId) {
    const matches = await client_1.prisma.match.findMany({
        where: {
            status: { in: ['SCHEDULED', 'POSTPONEMENT_PENDING', 'POSTPONED'] },
            ...(teamId ? { OR: [{ team1Id: teamId }, { team2Id: teamId }] } : {}),
        },
        include: {
            team1: true,
            team2: true,
        },
        orderBy: { currentTimestamp: 'asc' },
    });
    return matches;
}
async function getMatchDetails(matchId) {
    const match = await client_1.prisma.match.findUnique({
        where: { id: matchId },
        include: {
            team1: true,
            team2: true,
            postponements: {
                include: {
                    actions: {
                        orderBy: { createdAt: 'asc' },
                    },
                },
                orderBy: { createdAt: 'desc' },
            },
        },
    });
    if (!match) {
        throw new Error(`Match #${matchId} not found.`);
    }
    return match;
}
//# sourceMappingURL=matchService.js.map