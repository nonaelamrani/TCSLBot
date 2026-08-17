import { EmbedBuilder } from 'discord.js';

export const COLORS = {
  PRIMARY: 0x1e88e5, // Deep vibrant blue
  SUCCESS: 0x43a047, // Emerald green
  WARNING: 0xfb8c00, // Golden orange
  DANGER: 0xe53935,  // Crimson red
  INFO: 0x8e24aa,     // Royal purple
  DARK: 0x1a1a2e,     // Midnight slate
};

export function createSuccessEmbed(title: string, description: string): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle(`✅ ${title}`)
    .setDescription(description)
    .setColor(COLORS.SUCCESS)
    .setTimestamp();
}

export function createErrorEmbed(message: string): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle('❌ Error')
    .setDescription(message)
    .setColor(COLORS.DANGER)
    .setTimestamp();
}

export function createInfoEmbed(title: string, description: string): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle(`ℹ️ ${title}`)
    .setDescription(description)
    .setColor(COLORS.PRIMARY)
    .setTimestamp();
}

export function createLogEmbed(caseId: number | string, action: string, fields: { name: string; value: string; inline?: boolean }[]): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setTitle(`📋 Case #${caseId} — ${action}`)
    .setColor(COLORS.INFO)
    .setTimestamp();

  for (const field of fields) {
    embed.addFields({ name: field.name, value: field.value, inline: field.inline ?? true });
  }

  return embed;
}
