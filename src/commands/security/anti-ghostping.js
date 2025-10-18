const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('anti-ghostping')
        .setDescription('Toggle anti-ghost ping detection')
        .addStringOption(option =>
            option.setName('status')
                .setDescription('Enable or disable anti-ghost ping')
                .setRequired(true)
                .addChoices(
                    { name: 'On', value: 'on' },
                    { name: 'Off', value: 'off' }
                ))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    cooldown: 5,

    async execute(interaction) {
        const status = interaction.options.getString('status');

        try {
            const [guildConfig] = await GuildConfig.findOrCreate({
                where: { guildId: interaction.guild.id },
                defaults: { guildId: interaction.guild.id }
            });

            guildConfig.antiGhostPing = {
                enabled: status === 'on'
            };

            await guildConfig.save();

            if (status === 'on') {
                await interaction.reply({
                    embeds: [CustomEmbedBuilder.success(
                        'Anti-Ghost Ping Enabled',
                        '👻 Ghost ping detection is now **enabled**.\n\nDeleted messages with mentions will be logged.'
                    )]
                });
            } else {
                await interaction.reply({
                    embeds: [CustomEmbedBuilder.success(
                        'Anti-Ghost Ping Disabled',
                        '👻 Ghost ping detection is now **disabled**.'
                    )]
                });
            }

        } catch (error) {
            console.error('[ANTI-GHOSTPING] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to update anti-ghost ping settings.`),
                ephemeral: true
            });
        }
    },
};
