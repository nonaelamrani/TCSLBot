"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logAction = logAction;
const client_1 = require("../database/client");
const configService_1 = require("./configService");
const embeds_1 = require("../utils/embeds");
async function logAction(client, caseId, action, actorId, targetId, teamId, details, fields) {
    // 1. Record in PostgreSQL AuditLog table
    await client_1.prisma.auditLog.create({
        data: {
            caseId,
            action,
            actorId,
            targetId,
            teamId,
            details,
        },
    });
    // 2. Dispatch rich embed log to configured Discord channel
    try {
        const config = await (0, configService_1.getConfig)();
        if (!config.logsChannelId)
            return;
        const channel = await client.channels.fetch(config.logsChannelId).catch(() => null);
        if (channel && channel.isTextBased()) {
            const embed = (0, embeds_1.createLogEmbed)(caseId, action, [
                { name: 'Acting User', value: `<@${actorId}>`, inline: true },
                ...(targetId ? [{ name: 'Target User', value: `<@${targetId}>`, inline: true }] : []),
                ...fields,
            ]);
            await channel.send({ embeds: [embed] });
        }
    }
    catch (error) {
        console.error('Failed to dispatch log to Discord channel:', error);
    }
}
//# sourceMappingURL=auditService.js.map