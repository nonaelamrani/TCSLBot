import { Collection } from 'discord.js';
import { teamCommand } from './team/team';
import { rosterCommand } from './team/roster';
import { assignCommand } from './management/assign';
import { sackCommand } from './management/sack';
import { managerRoleCommand, assistantRoleCommand } from './management/configRoles';
import { offerCommand } from './player/offer';
import { releaseCommand } from './player/release';
import { demandCommand } from './player/demand';
import { playerInfoCommand } from './player/playerInfo';
import { matchCommand } from './match/match';
import { matchesCommand } from './match/matches';
import { postponementCommand } from './postponement/postponement';
import { logsChannelCommand, adminBackupCommand } from './admin/admin';
import { auditCommand } from './admin/audit';

export const commands = [
  teamCommand,
  rosterCommand,
  assignCommand,
  sackCommand,
  managerRoleCommand,
  assistantRoleCommand,
  offerCommand,
  releaseCommand,
  demandCommand,
  playerInfoCommand,
  matchCommand,
  matchesCommand,
  postponementCommand,
  logsChannelCommand,
  adminBackupCommand,
  auditCommand,
];

export function getCommandsCollection() {
  const collection = new Collection<string, any>();
  for (const cmd of commands) {
    collection.set(cmd.data.name, cmd);
  }
  return collection;
}
