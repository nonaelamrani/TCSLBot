import { prisma } from '../database/client';
import { createCase } from './caseService';
import { logAction } from './auditService';
import { Client } from 'discord.js';

export async function createMatch(
  client: Client,
  createdById: string,
  team1Id: number,
  team2Id: number,
  timestampUnix: number
) {
  if (team1Id === team2Id) {
    throw new Error('Team 1 and Team 2 cannot be the exact same team.');
  }

  const team1 = await prisma.team.findUnique({ where: { id: team1Id } });
  const team2 = await prisma.team.findUnique({ where: { id: team2Id } });

  if (!team1 || team1.isDeleted || !team2 || team2.isDeleted) {
    throw new Error('One or both selected teams do not exist.');
  }

  const matchDate = new Date(timestampUnix * 1000);

  // Check for duplicate active match
  const duplicate = await prisma.match.findFirst({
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

  const match = await prisma.match.create({
    data: {
      team1Id,
      team2Id,
      originalTimestamp: matchDate,
      currentTimestamp: matchDate,
      status: 'SCHEDULED',
      createdById,
    },
  });

  const caseId = await createCase('MATCH_CREATE', createdById, undefined, undefined, `Match #${match.id} created: ${team1.name} vs ${team2.name}`);
  await logAction(client, caseId, 'Match Created', createdById, undefined, undefined, `Match #${match.id} created: ${team1.name} vs ${team2.name}`, [
    { name: 'Match ID', value: `#${match.id}`, inline: true },
    { name: 'Teams', value: `${team1.name} vs ${team2.name}`, inline: true },
    { name: 'Scheduled Time', value: `<t:${timestampUnix}:F>`, inline: false },
  ]);

  return { match, team1, team2, caseId };
}

export async function getUpcomingMatches(teamId?: number) {
  const matches = await prisma.match.findMany({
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

export async function getMatchDetails(matchId: number) {
  const match = await prisma.match.findUnique({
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
