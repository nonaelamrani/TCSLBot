"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const env_1 = require("./config/env");
const ready_1 = require("./events/ready");
const interactionCreate_1 = require("./events/interactionCreate");
const server_1 = require("./server");
async function main() {
    console.log('🚀 Initializing Discord Football League Management Bot...');
    // Start minimal HTTP health check server for Render Web Service compliance
    (0, server_1.startHealthServer)();
    // Create Discord Client
    const client = new discord_js_1.Client({
        intents: [
            discord_js_1.GatewayIntentBits.Guilds,
            discord_js_1.GatewayIntentBits.GuildMembers,
            discord_js_1.GatewayIntentBits.GuildMessages,
            discord_js_1.GatewayIntentBits.DirectMessages,
        ],
    });
    client.once('ready', () => (0, ready_1.handleReady)(client));
    client.on('interactionCreate', (interaction) => (0, interactionCreate_1.handleInteractionCreate)(interaction));
    if (!env_1.env.DISCORD_TOKEN) {
        console.warn('⚠️ DISCORD_TOKEN is missing. Bot client waiting for valid configuration in .env.');
        return;
    }
    await client.login(env_1.env.DISCORD_TOKEN);
}
main().catch((err) => {
    console.error('💥 Fatal application error:', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map