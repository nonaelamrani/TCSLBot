import { Client, GatewayIntentBits } from 'discord.js';
import { env } from './config/env';
import { handleReady } from './events/ready';
import { handleInteractionCreate } from './events/interactionCreate';
import { startHealthServer } from './server';

async function main() {
  console.log('🚀 Initializing Discord Football League Management Bot...');

  // Start minimal HTTP health check server for Render Web Service compliance
  startHealthServer();

  // Create Discord Client
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.DirectMessages,
    ],
  });

  client.once('ready', () => handleReady(client));
  client.on('interactionCreate', (interaction) => handleInteractionCreate(interaction));

  if (!env.DISCORD_TOKEN) {
    console.warn('⚠️ DISCORD_TOKEN is missing. Bot client waiting for valid configuration in .env.');
    return;
  }

  await client.login(env.DISCORD_TOKEN);
}

main().catch((err) => {
  console.error('💥 Fatal application error:', err);
  process.exit(1);
});
