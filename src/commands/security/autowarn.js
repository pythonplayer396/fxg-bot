const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');
const config = require('../../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('autowarn')
        .setDescription('Manage auto-warn triggers')
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Add an auto-warn trigger')
                .addStringOption(option =>
                    option.setName('trigger')
                        .setDescription('The word/phrase that triggers the warning')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('level')
                        .setDescription('Warning level (1-5)')
                        .setMinValue(1)
                        .setMaxValue(5)
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove an auto-warn trigger')
                .addStringOption(option =>
                    option.setName('trigger')
                        .setDescription('The trigger to remove')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List all auto-warn triggers'))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    cooldown: 3,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            const [guildConfig] = await GuildConfig.findOrCreate({
                where: { guildId: interaction.guild.id },
                defaults: { 
                    guildId: interaction.guild.id,
                    autoWarn: []
                }
            });

            if (!guildConfig.autoWarn) {
                guildConfig.autoWarn = [];
            }

            switch (subcommand) {
                case 'add': {
                    const trigger = interaction.options.getString('trigger').toLowerCase();
                    const level = interaction.options.getInteger('level');
                    
                    const existing = guildConfig.autoWarn.find(aw => aw.trigger === trigger);
                    if (existing) {
                        return interaction.reply({
                            content: Messages.error(`This trigger already exists.`),
                            ephemeral: true
                        });
                    }

                    guildConfig.autoWarn.push({
                        trigger: trigger,
                        action: `Level ${level} warning`,
                        level: level
                    });
                    await guildConfig.save();

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Auto-Warn Added',
                            `Added auto-warn trigger:\n**Trigger:** \`${trigger}\`\n**Level:** ${level}`
                        )]
                    });
                    break;
                }

                case 'remove': {
                    const trigger = interaction.options.getString('trigger').toLowerCase();
                    
                    const index = guildConfig.autoWarn.findIndex(aw => aw.trigger === trigger);
                    if (index === -1) {
                        return interaction.reply({
                            content: Messages.error(`This trigger does not exist.`),
                            ephemeral: true
                        });
                    }

                    guildConfig.autoWarn.splice(index, 1);
                    await guildConfig.save();

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Auto-Warn Removed',
                            `Removed auto-warn trigger: \`${trigger}\``
                        )]
                    });
                    break;
                }

                case 'list': {
                    if (guildConfig.autoWarn.length === 0) {
                        return interaction.reply({
                            content: Messages.info(`No auto-warn triggers are configured.`),
                            ephemeral: true
                        });
                    }

                    const embed = new EmbedBuilder()
                        .setColor(config.botColor)
                        .setTitle('⚠️ Auto-Warn Triggers')
                        .setTimestamp();

                    for (const aw of guildConfig.autoWarn) {
                        embed.addFields({
                            name: `\`${aw.trigger}\``,
                            value: `Level: ${aw.level}`,
                            inline: true
                        });
                    }

                    await interaction.reply({ embeds: [embed], ephemeral: true });
                    break;
                }
            }

        } catch (error) {
            console.error('[AUTOWARN] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to update auto-warn settings.`),
                ephemeral: true
            });
        }
    },
};
