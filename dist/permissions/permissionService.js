"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserPermissions = getUserPermissions;
exports.canManageTeam = canManageTeam;
const discord_js_1 = require("discord.js");
const client_1 = require("../database/client");
async function getUserPermissions(member) {
    const isAdmin = member.permissions.has(discord_js_1.PermissionFlagsBits.Administrator);
    const userId = member.id;
    // Check database for manager or assistant manager role
    const managedTeam = await client_1.prisma.team.findFirst({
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
function canManageTeam(ctx, teamId) {
    if (ctx.isAdmin)
        return true;
    if (ctx.managedTeamId === teamId && (ctx.isManager || ctx.isAssistantManager))
        return true;
    return false;
}
//# sourceMappingURL=permissionService.js.map