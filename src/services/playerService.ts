import { ActionRowBuilder, ButtonBuilder, ButtonStyle, Client, ComponentType, GuildMember } from 'discord.js';
import { prisma } from '../database/client';
import { createCase } from './caseService';
import { logAction } from './auditService';
import { createInfoEmbed, createSuccessEmbed, createErrorEmbed } from '../utils/embeds';

export async function createOffer(
  client: Client,
  offeringUserId: string,
  targetMember: GuildMember,
  teamId: number
) {
  const team = await prisma.team.findUnique({ where: { id: teamId } });
  if (!team || team.isDeleted) {
    throw new Error('Team not found.');
  }

  // Check if player is already on offering team
  const existingPlayer = await prisma.player.findUnique({
    where: { discordId: targetMember.id },
    include: { team: true },
  });

  if (existingPlayer?.teamId === teamId) {
    throw new Error(`Player <@${targetMember.id}> is already a member of ${team.name}.`);
  }

  // Check for active pending offer from same team
  const pendingOffer = await prisma.offer.findFirst({
    where: {
      playerId: targetMember.id,
      offeringTeamId: teamId,
      status: 'PENDING',
    },
  });

  if (pendingOffer) {
    throw new Error(`There is already an active pending offer to <@${targetMember.id}> from ${team.name}.`);
  }

  // Ensure target player record exists
  await prisma.player.upsert({
    where: { discordId: targetMember.id },
    create: { discordId: targetMember.id },
    update: {},
  });

  const offer = await prisma.offer.create({
    data: {
      playerId: targetMember.id,
      offeringTeamId: teamId,
      currentTeamId: existingPlayer?.teamId || null,
      offeredById: offeringUserId,
      status: 'PENDING',
    },
  });

  // Create DM to Player
  try {
    const embed = createInfoEmbed(
      'Contract Offer Received!',
      `You have received a transfer offer to join **${team.name}**!\n\n` +
      `**Offering Team**: ${team.name}\n` +
      `**Current Team**: ${existingPlayer?.team ? existingPlayer.team.name : 'Free Agent'}\n\n` +
      `Click below to **Accept** or **Reject** this offer.`
    );

    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`offer_accept_${offer.id}`)
        .setLabel('Accept Offer')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`offer_reject_${offer.id}`)
        .setLabel('Reject Offer')
        .setStyle(ButtonStyle.Danger)
    );

    await targetMember.send({ embeds: [embed], components: [buttons] });
  } catch (err) {
    console.error(`Could not DM player ${targetMember.id} offer:`, err);
    throw new Error(`Failed to send DM to <@${targetMember.id}>. The user may have DMs disabled.`);
  }

  return { offer, team };
}

export async function processOfferResponse(
  client: Client,
  offerId: number,
  accepted: boolean,
  userMember: GuildMember
) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      offeringTeam: true,
      currentTeam: true,
    },
  });

  if (!offer || offer.status !== 'PENDING') {
    throw new Error('This contract offer is no longer valid or has already been processed.');
  }

  if (offer.playerId !== userMember.id) {
    throw new Error('You are not authorized to respond to this contract offer.');
  }

  if (!accepted) {
    // Rejection
    await prisma.offer.update({
      where: { id: offerId },
      data: { status: 'REJECTED' },
    });

    const caseId = await createCase('OFFER_REJECTED', userMember.id, offer.offeredById, offer.offeringTeamId, `Offer to join ${offer.offeringTeam.name} rejected`);
    await logAction(client, caseId, 'Offer Rejected', userMember.id, offer.offeredById, offer.offeringTeamId, `Offer to join ${offer.offeringTeam.name} rejected by player`, [
      { name: 'Offering Team', value: offer.offeringTeam.name, inline: true },
    ]);

    return { accepted: false, teamName: offer.offeringTeam.name };
  }

  // Acceptance Workflow with Transaction
  const caseId = await createCase('TRANSFER', userMember.id, offer.offeredById, offer.offeringTeamId, `Transferred to ${offer.offeringTeam.name}`);

  await prisma.$transaction(async (tx) => {
    // Verify offer status in transaction
    const latestOffer = await tx.offer.findUnique({ where: { id: offerId } });
    if (!latestOffer || latestOffer.status !== 'PENDING') {
      throw new Error('Offer already processed.');
    }

    // Update Offer
    await tx.offer.update({
      where: { id: offerId },
      data: { status: 'ACCEPTED', caseId },
    });

    // Create Transfer record
    await tx.transfer.create({
      data: {
        caseId,
        playerId: userMember.id,
        fromTeamId: offer.currentTeamId,
        toTeamId: offer.offeringTeamId,
        approvedBy: offer.offeredById,
      },
    });

    // Update Player
    await tx.player.update({
      where: { discordId: userMember.id },
      data: {
        teamId: offer.offeringTeamId,
        joinedTeamAt: new Date(),
      },
    });
  });

  // Role Swap in Discord
  try {
    if (offer.currentTeam?.discordRoleId) {
      await userMember.roles.remove(offer.currentTeam.discordRoleId).catch(() => null);
    }
    if (offer.offeringTeam.discordRoleId) {
      await userMember.roles.add(offer.offeringTeam.discordRoleId).catch(() => null);
    }
  } catch (err) {
    console.error('Error swapping Discord roles on transfer:', err);
  }

  // Log Action
  await logAction(client, caseId, 'Player Transfer', userMember.id, offer.offeredById, offer.offeringTeamId, `Player transferred to ${offer.offeringTeam.name}`, [
    { name: 'New Team', value: offer.offeringTeam.name, inline: true },
    { name: 'Former Team', value: offer.currentTeam ? offer.currentTeam.name : 'Free Agent', inline: true },
  ]);

  return { accepted: true, teamName: offer.offeringTeam.name, caseId };
}

export async function releasePlayer(
  client: Client,
  releasingUserId: string,
  targetMember: GuildMember,
  reason?: string
) {
  const player = await prisma.player.findUnique({
    where: { discordId: targetMember.id },
    include: { team: true },
  });

  if (!player || !player.team || !player.teamId) {
    throw new Error(`Player <@${targetMember.id}> is not currently assigned to any team.`);
  }

  const team = player.team;
  const caseId = await createCase('RELEASE', releasingUserId, targetMember.id, team.id, reason || `Released from ${team.name}`);

  await prisma.$transaction(async (tx) => {
    await tx.release.create({
      data: {
        caseId,
        playerId: targetMember.id,
        fromTeamId: team.id,
        releasedById: releasingUserId,
        reason,
      },
    });

    await tx.player.update({
      where: { discordId: targetMember.id },
      data: {
        teamId: null,
        joinedTeamAt: null,
      },
    });
  });

  // Remove team role
  try {
    if (team.discordRoleId) {
      await targetMember.roles.remove(team.discordRoleId).catch(() => null);
    }
    await targetMember.send({
      embeds: [
        createInfoEmbed(
          'Contract Released',
          `You have been released from **${team.name}** and are now a Free Agent.`
        ),
      ],
    }).catch(() => null);
  } catch (err) {
    console.error('Error updating Discord role on release:', err);
  }

  await logAction(client, caseId, 'Player Release', releasingUserId, targetMember.id, team.id, `Released from ${team.name}`, [
    { name: 'Team', value: team.name, inline: true },
    { name: 'Reason', value: reason || 'None provided', inline: true },
  ]);

  return { team, caseId };
}

export async function getPlayerInfo(discordId: string) {
  const player = await prisma.player.findUnique({
    where: { discordId },
    include: {
      team: true,
      transfers: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
      releases: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  });

  return player;
}
