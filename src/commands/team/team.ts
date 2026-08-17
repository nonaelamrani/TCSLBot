import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { createTeam, editTeam, deleteTeam, getTeamInfo } from '../../services/teamService';
import { createSuccessEmbed, createErrorEmbed, createInfoEmbed } from '../../utils/embeds';
import { getUserPermissions } from '../../permissions/permissionService';

export const teamCommand = {
  data: new SlashCommandBuilder()
    .setName('team')
    .setDescription('Team management commands')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Create a new team (Admin Only)')
        .addStringOption((opt) => opt.setName('name').setDescription('Team name').setRequired(true))
        .addRoleOption((opt) => opt.setName('role').setDescription('Team Discord role').setRequired(true))
        .addStringOption((opt) => opt.setName('logo').setDescription('Team logo URL').setRequired(false))
    )
    .addSubcommand((sub) =>
      sub
        .setName('edit')
        .setDescription('Edit an existing team (Admin Only)')
        .addIntegerOption((opt) => opt.setName('team').setDescription('Select team ID').setRequired(true).setAutocomplete(true))
        .addStringOption((opt) => opt.setName('name').setDescription('New team name').setRequired(false))
        .addRoleOption((opt) => opt.setName('role').setDescription('New team Discord role').setRequired(false))
        .addStringOption((opt) => opt.setName('logo').setDescription('New team logo URL').setRequired(false))
    )
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Delete a team (Admin Only)')
        .addIntegerOption((opt) => opt.setName('team').setDescription('Select team ID').setRequired(true).setAutocomplete(true))
    )
    .addSubcommand((sub) =>
      sub
        .setName('info')
        .setDescription('View detailed team information')
        .addIntegerOption((opt) => opt.setName('team').setDescription('Select team ID').setRequired(true).setAutocomplete(true))
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand();
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member) return;

    const perms = await getUserPermissions(member);

    try {
      if (subcommand === 'create') {
        if (!perms.isAdmin) {
          return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to perform this action.')], ephemeral: true });
        }

        const name = interaction.options.getString('name', true);
        const role = interaction.options.getRole('role', true);
        const logo = interaction.options.getString('logo') || undefined;

        const team = await createTeam(name, role.id, logo);
        return interaction.reply({
          embeds: [createSuccessEmbed('Team Created', `Successfully created team **${team.name}** linked to role <@&${role.id}>.`)],
        });
      }

      if (subcommand === 'edit') {
        if (!perms.isAdmin) {
          return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to perform this action.')], ephemeral: true });
        }

        const teamId = interaction.options.getInteger('team', true);
        const name = interaction.options.getString('name') || undefined;
        const role = interaction.options.getRole('role');
        const logo = interaction.options.getString('logo') || undefined;

        const updated = await editTeam(teamId, { name, discordRoleId: role?.id, logoUrl: logo });
        return interaction.reply({
          embeds: [createSuccessEmbed('Team Updated', `Successfully updated team **${updated.name}**.`)],
        });
      }

      if (subcommand === 'delete') {
        if (!perms.isAdmin) {
          return interaction.reply({ embeds: [createErrorEmbed('You do not have permission to perform this action.')], ephemeral: true });
        }

        const teamId = interaction.options.getInteger('team', true);
        const deleted = await deleteTeam(teamId);
        return interaction.reply({
          embeds: [createSuccessEmbed('Team Deleted', `Successfully deleted team **${deleted.name}**. Historical records retained.`)],
        });
      }

      if (subcommand === 'info') {
        const teamId = interaction.options.getInteger('team', true);
        const team = await getTeamInfo(teamId);

        const embed = createInfoEmbed(
          `🛡️ ${team.name}`,
          `**Discord Role**: <@&${team.discordRoleId}>\n` +
          `**Manager**: ${team.managerId ? `<@${team.managerId}>` : '*None*'}\n` +
          `**Assistant Manager**: ${team.assistantManagerId ? `<@${team.assistantManagerId}>` : '*None*'}\n` +
          `**Total Players**: ${team.players.length}\n`
        );

        if (team.logoUrl) embed.setThumbnail(team.logoUrl);

        return interaction.reply({ embeds: [embed] });
      }
    } catch (err: any) {
      return interaction.reply({ embeds: [createErrorEmbed(err.message || 'An unexpected error occurred.')], ephemeral: true });
    }
  },
};
