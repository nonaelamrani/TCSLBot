import { prisma } from '../database/client';

export async function createCase(
  action: string,
  actorId: string,
  targetId?: string,
  teamId?: number,
  details?: string
): Promise<number> {
  const newCase = await prisma.case.create({
    data: {
      action,
      actorId,
      targetId,
      teamId,
      details,
    },
  });

  return newCase.id;
}
