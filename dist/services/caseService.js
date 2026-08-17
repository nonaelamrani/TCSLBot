"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCase = createCase;
const client_1 = require("../database/client");
async function createCase(action, actorId, targetId, teamId, details) {
    const newCase = await client_1.prisma.case.create({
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
//# sourceMappingURL=caseService.js.map