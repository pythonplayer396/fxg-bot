const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('anti-raid')
        .setDescription('Toggle anti-raid protection')
        .addStringOption(option =>
            option.setName('status')
                .setDescription('Enable or disable anti-raid')
                .setRequired(true)
                .addChoices(
                    { name: 'On', value: 'on' },
                    { name: 'Off', value: 'off' }
                ))
        .addIntegerOption(option =>
            option.setName('threshold')
                .setDescription('Number of joins to trigger (default: 5)')
                .setMinValue(3)
                .setMaxValue(20)
                .setRequired(false))
        .addIntegerOption(option =>
            option.setName('timewindow')
                .setDescription('Time window in seconds (default: 10)')
                .setMinValue(5)
                .setMaxValue(60)
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    cooldown: 5,

    async execute(interaction) {
        const status = interaction.options.getString('status');
        const threshold = interaction.options.getInteger('threshold') || 5;
        const timeWindow = (interaction.options.getInteger('timewindow') || 10) * 1000;

        try {
            const [guildConfig] = await GuildConfig.findOrCreate({
                where: { guildId: interaction.guild.id },
                defaults: { guildId: interaction.guild.id }
            });

            guildConfig.antiRaid = {
                enabled: status === 'on',
                joinThreshold: threshold,
                timeWindow: timeWindow
            };

            await guildConfig.save();

            if (status === 'on') {
                await interaction.reply({
                    embeds: [CustomEmbedBuilder.success(
                        'Anti-Raid Enabled',
                        `🛡️ Anti-raid protection is now **enabled**.\n\n**Settings:**\n• Threshold: ${threshold} joins\n• Time Window: ${timeWindow / 1000} seconds\n\nUsers will be automatically kicked if the threshold is exceeded.`
                    )]
                });
            } else {
                await interaction.reply({
                    embeds: [CustomEmbedBuilder.success(
                        'Anti-Raid Disabled',
                        '🛡️ Anti-raid protection is now **disabled**.'
                    )]
                });
            }

        } catch (error) {
            console.error('[ANTI-RAID] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to update anti-raid settings.`),
                ephemeral: true
            });
        }
    },
};
