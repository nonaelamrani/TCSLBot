import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { updateConfig } from '../../services/configService';
import { getUserPermissions } from '../../permissions/permissionService';
import { createSuccessEmbed, createErrorEmbed } from '../../utils/embeds';

export const managerRoleCommand = {
  data: new SlashCommandBuilder()
    .setName('manager')
    .setDescription('Manager role configuration')
    .addSubcommand((sub) =>
      sub
        .setName('role')
        .setDescription('Set the Manager Discord role (Admin Only)')
        .addRoleOption((opt) => opt.setName('role').setDescription('Role representing Managers').setRequired(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member) return;

    const perms = await getUserPermissions(member);
    if (!perms.isAdmin) {
      return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to perform this action.')], ephemeral: true });
    }

    const role = interaction.options.getRole('role', true);
    await updateConfig({ managerRoleId: role.id });

    return interaction.reply({
      embeds: [createSuccessEmbed('Configuration Updated', `Manager role configured to <@&${role.id}>.`)],
    });
  },
};

export const assistantRoleCommand = {
  data: new SlashCommandBuilder()
    .setName('assistant')
    .setDescription('Assistant Manager role configuration')
    .addSubcommand((sub) =>
      sub
        .setName('role')
        .setDescription('Set the Assistant Manager Discord role (Admin Only)')
        .addRoleOption((opt) => opt.setName('role').setDescription('Role representing Assistant Managers').setRequired(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member) return;

    const perms = await getUserPermissions(member);
    if (!perms.isAdmin) {
      return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to perform this action.')], ephemeral: true });
    }

    const role = interaction.options.getRole('role', true);
    await updateConfig({ assistantManagerRoleId: role.id });

    return interaction.reply({
      embeds: [createSuccessEmbed('Configuration Updated', `Assistant Manager role configured to <@&${role.id}>.`)],
    });
  },
};
