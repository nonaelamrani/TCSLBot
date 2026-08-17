import { GuildMember, PermissionFlagsBits } from 'discord.js';
import { prisma } from '../database/client';

export interface UserPermissionContext {
  isAdmin: boolean;
  isManager: boolean;
  isAssistantManager: boolean;
  managedTeamId: number | null;
  managedTeamRole: 'MANAGER' | 'ASSISTANT_MANAGER' | null;
}

export async function getUserPermissions(member: GuildMember): Promise<UserPermissionContext> {
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);

  const userId = member.id;

  // Check database for manager or assistant manager role
  const managedTeam = await prisma.team.findFirst({
    where: {
      isDeleted: false,
      OR: [{ managerId: userId }, { assistantManagerId: userId }],
    },
  });

  if (!managedTeam) {
    return {
      isAdmin,
      isManager: false,
      isAssistantManager: false,
      managedTeamId: null,
      managedTeamRole: null,
    };
  }

  const isManager = managedTeam.managerId === userId;
  const isAssistantManager = managedTeam.assistantManagerId === userId;

  return {
    isAdmin,
    isManager,
    isAssistantManager,
    managedTeamId: managedTeam.id,
    managedTeamRole: isManager ? 'MANAGER' : isAssistantManager ? 'ASSISTANT_MANAGER' : null,
  };
}

export function canManageTeam(ctx: UserPermissionContext, teamId: number): boolean {
  if (ctx.isAdmin) return true;
  if (ctx.managedTeamId === teamId && (ctx.isManager || ctx.isAssistantManager)) return true;
  return false;
}
