const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');
const config = require('../../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('role-permission')
        .setDescription('Assign moderation commands to specific roles')
        .addSubcommand(subcommand =>
            subcommand
                .setName('set')
                .setDescription('Set command permissions for a role')
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('The role to configure')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('command')
                        .setDescription('Command name or * for all commands')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove command permissions from a role')
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('The role to configure')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List all role permissions'))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    cooldown: 5,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            const [guildConfig] = await GuildConfig.findOrCreate({
                where: { guildId: interaction.guild.id },
                defaults: { 
                    guildId: interaction.guild.id
                }
            });

            if (!guildConfig.rolePermissions) {
                guildConfig.rolePermissions = [];
            }

            switch (subcommand) {
                case 'set': {
                    const role = interaction.options.getRole('role');
                    const command = interaction.options.getString('command');

                    // Find existing role permission
                    let rolePerm = guildConfig.rolePermissions.find(rp => rp.roleId === role.id);

                    if (rolePerm) {
                        if (!rolePerm.commands.includes(command)) {
                            rolePerm.commands.push(command);
                        }
                    } else {
                        guildConfig.rolePermissions.push({
                            roleId: role.id,
                            commands: [command]
                        });
                    }

                    await guildConfig.save();

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Permission Set',
                            `${role} can now use: \`${command}\``
                        )]
                    });
                    break;
                }

                case 'remove': {
                    const role = interaction.options.getRole('role');

                    const index = guildConfig.rolePermissions.findIndex(rp => rp.roleId === role.id);
                    
                    if (index === -1) {
                        return interaction.reply({
                            content: Messages.error(`This role has no custom permissions.`),
                            ephemeral: true
                        });
                    }

                    guildConfig.rolePermissions.splice(index, 1);
                    await guildConfig.save();

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Permissions Removed',
                            `Removed all custom permissions from ${role}.`
                        )]
                    });
                    break;
                }

                case 'list': {
                    if (guildConfig.rolePermissions.length === 0) {
                        return interaction.reply({
                            content: Messages.info(`No custom role permissions are configured.`),
                            ephemeral: true
                        });
                    }

                    const embed = new EmbedBuilder()
                        .setColor(config.botColor)
                        .setTitle('🔐 Role Permissions')
                        .setTimestamp();

                    for (const rolePerm of guildConfig.rolePermissions) {
                        const role = interaction.guild.roles.cache.get(rolePerm.roleId);
                        if (role) {
                            embed.addFields({
                                name: role.name,
                                value: rolePerm.commands.map(cmd => `\`${cmd}\``).join(', '),
                                inline: false
                            });
                        }
                    }

                    await interaction.reply({ embeds: [embed], ephemeral: true });
                    break;
                }
            }

        } catch (error) {
            console.error('[ROLE-PERMISSION] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to manage role permissions.`),
                ephemeral: true
            });
        }
    },
};
