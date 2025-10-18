const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('logging')
        .setDescription('Set the channel for moderation logs')
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('The channel to send logs to')
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    cooldown: 5,

    async execute(interaction) {
        const channel = interaction.options.getChannel('channel');

        try {
            const [guildConfig] = await GuildConfig.findOrCreate({
                where: { guildId: interaction.guild.id },
                defaults: { guildId: interaction.guild.id }
            });

            guildConfig.logChannelId = channel.id;
            await guildConfig.save();

            // Send test message to the log channel
            await channel.send({
                embeds: [CustomEmbedBuilder.success(
                    'Logging Enabled',
                    `This channel has been set as the moderation log channel by ${interaction.user.tag}.`
                )]
            });

            await interaction.reply({
                embeds: [CustomEmbedBuilder.success(
                    'Log Channel Set',
                    `Moderation logs will now be sent to ${channel}.`
                )],
                ephemeral: true
            });

        } catch (error) {
            console.error('[LOGGING] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to set log channel.`),
                ephemeral: true
            });
        }
    },
};
