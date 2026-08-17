"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.commands = void 0;
exports.getCommandsCollection = getCommandsCollection;
const discord_js_1 = require("discord.js");
const team_1 = require("./team/team");
const roster_1 = require("./team/roster");
const assign_1 = require("./management/assign");
const sack_1 = require("./management/sack");
const configRoles_1 = require("./management/configRoles");
const offer_1 = require("./player/offer");
const release_1 = require("./player/release");
const demand_1 = require("./player/demand");
const playerInfo_1 = require("./player/playerInfo");
const match_1 = require("./match/match");
const matches_1 = require("./match/matches");
const postponement_1 = require("./postponement/postponement");
const admin_1 = require("./admin/admin");
const audit_1 = require("./admin/audit");
exports.commands = [
    team_1.teamCommand,
    roster_1.rosterCommand,
    assign_1.assignCommand,
    sack_1.sackCommand,
    configRoles_1.managerRoleCommand,
    configRoles_1.assistantRoleCommand,
    offer_1.offerCommand,
    release_1.releaseCommand,
    demand_1.demandCommand,
    playerInfo_1.playerInfoCommand,
    match_1.matchCommand,
    matches_1.matchesCommand,
    postponement_1.postponementCommand,
    admin_1.logsChannelCommand,
    admin_1.adminBackupCommand,
    audit_1.auditCommand,
];
function getCommandsCollection() {
    const collection = new discord_js_1.Collection();
    for (const cmd of exports.commands) {
        collection.set(cmd.data.name, cmd);
    }
    return collection;
}
//# sourceMappingURL=index.js.map