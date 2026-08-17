"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLORS = void 0;
exports.createSuccessEmbed = createSuccessEmbed;
exports.createErrorEmbed = createErrorEmbed;
exports.createInfoEmbed = createInfoEmbed;
exports.createLogEmbed = createLogEmbed;
const discord_js_1 = require("discord.js");
exports.COLORS = {
    PRIMARY: 0x1e88e5, // Deep vibrant blue
    SUCCESS: 0x43a047, // Emerald green
    WARNING: 0xfb8c00, // Golden orange
    DANGER: 0xe53935, // Crimson red
    INFO: 0x8e24aa, // Royal purple
    DARK: 0x1a1a2e, // Midnight slate
};
function createSuccessEmbed(title, description) {
    return new discord_js_1.EmbedBuilder()
        .setTitle(`✅ ${title}`)
        .setDescription(description)
        .setColor(exports.COLORS.SUCCESS)
        .setTimestamp();
}
function createErrorEmbed(message) {
    return new discord_js_1.EmbedBuilder()
        .setTitle('❌ Error')
        .setDescription(message)
        .setColor(exports.COLORS.DANGER)
        .setTimestamp();
}
function createInfoEmbed(title, description) {
    return new discord_js_1.EmbedBuilder()
        .setTitle(`ℹ️ ${title}`)
        .setDescription(description)
        .setColor(exports.COLORS.PRIMARY)
        .setTimestamp();
}
function createLogEmbed(caseId, action, fields) {
    const embed = new discord_js_1.EmbedBuilder()
        .setTitle(`📋 Case #${caseId} — ${action}`)
        .setColor(exports.COLORS.INFO)
        .setTimestamp();
    for (const field of fields) {
        embed.addFields({ name: field.name, value: field.value, inline: field.inline ?? true });
    }
    return embed;
}
//# sourceMappingURL=embeds.js.map