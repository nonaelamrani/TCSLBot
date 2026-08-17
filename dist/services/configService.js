"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConfig = getConfig;
exports.updateConfig = updateConfig;
const client_1 = require("../database/client");
const env_1 = require("../config/env");
async function getConfig() {
    let config = await client_1.prisma.config.findUnique({
        where: { guildId: env_1.env.GUILD_ID || 'default' },
    });
    if (!config) {
        config = await client_1.prisma.config.create({
            data: {
                guildId: env_1.env.GUILD_ID || 'default',
            },
        });
    }
    return config;
}
async function updateConfig(data) {
    const current = await getConfig();
    return client_1.prisma.config.update({
        where: { id: current.id },
        data,
    });
}
//# sourceMappingURL=configService.js.map