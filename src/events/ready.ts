import { Client, REST, Routes } from 'discord.js';
import { env } from '../config/env';
import { commands } from '../commands';

export async function handleReady(client: Client) {
  console.log(`🤖 Discord Bot logged in as ${client.user?.tag}!`);

  if (!env.DISCORD_TOKEN || !env.CLIENT_ID || !env.GUILD_ID) {
    console.warn('⚠️ Environment variables missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID. Slash commands registration skipped.');
    return;
  }

  const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN);

  try {
    console.log('🔄 Registering Application Slash Commands...');
    const body = commands.map((cmd) => cmd.data.toJSON());

    await rest.put(
      Routes.applicationGuildCommands(env.CLIENT_ID, env.GUILD_ID),
      { body }
    );

    console.log(`✅ Successfully registered ${commands.length} slash commands in Guild ${env.GUILD_ID}.`);
  } catch (error) {
    console.error('❌ Failed to register slash commands:', error);
  }
}
