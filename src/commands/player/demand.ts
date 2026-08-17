import { SlashCommandBuilder, ChatInputCommandInteraction, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { prisma } from '../../database/client';
import { createErrorEmbed } from '../../utils/embeds';

export const demandCommand = {
  data: new SlashCommandBuilder()
    .setName('demand')
    .setDescription('Request a forced release from your current team (Player Only)'),

  async execute(interaction: ChatInputCommandInteraction) {
    const userId = interaction.user.id;

    const player = await prisma.player.findUnique({
      where: { discordId: userId },
      include: { team: true },
    });

    if (!player || !player.team || !player.teamId) {
      return interaction.reply({ embeds: [createErrorEmbed('You are not currently signed to any team.')], ephemeral: true });
    }

    const modal = new ModalBuilder()
      .setCustomId(`demand_modal_${player.teamId}`)
      .setTitle('Submit Release Demand');

    const reasonInput = new TextInputBuilder()
      .setCustomId('demand_reason')
      .setLabel('Reason for demanding release')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('State why you are requesting a forced release...')
      .setRequired(true)
      .setMaxLength(500);

    const firstRow = new ActionRowBuilder<TextInputBuilder>().addComponents(reasonInput);
    modal.addComponents(firstRow);

    await interaction.showModal(modal);
  },
};
