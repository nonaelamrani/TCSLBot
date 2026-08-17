"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleReady = handleReady;
const discord_js_1 = require("discord.js");
const env_1 = require("../config/env");
const commands_1 = require("../commands");
async function handleReady(client) {
    console.log(`🤖 Discord Bot logged in as ${client.user?.tag}!`);
    if (!env_1.env.DISCORD_TOKEN || !env_1.env.CLIENT_ID || !env_1.env.GUILD_ID) {
        console.warn('⚠️ Environment variables missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID. Slash commands registration skipped.');
        return;
    }
    const rest = new discord_js_1.REST({ version: '10' }).setToken(env_1.env.DISCORD_TOKEN);
    try {
        console.log('🔄 Registering Application Slash Commands...');
        const body = commands_1.commands.map((cmd) => cmd.data.toJSON());
        await rest.put(discord_js_1.Routes.applicationGuildCommands(env_1.env.CLIENT_ID, env_1.env.GUILD_ID), { body });
        console.log(`✅ Successfully registered ${commands_1.commands.length} slash commands in Guild ${env_1.env.GUILD_ID}.`);
    }
    catch (error) {
        console.error('❌ Failed to register slash commands:', error);
    }
}
//# sourceMappingURL=ready.js.map