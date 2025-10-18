const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');
const config = require('../../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('report')
        .setDescription('Submit a private report to the server staff')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to report')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the report')
                .setRequired(true)),
    
    cooldown: 60,

    async execute(interaction) {
        const targetUser = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');

        if (targetUser.id === interaction.user.id) {
            return interaction.reply({
                content: Messages.error(`You cannot report yourself.`),
                ephemeral: true
            });
        }

        try {
            const guildConfig = await GuildConfig.findOne({ where: { guildId: interaction.guild.id } });

            if (!guildConfig || !guildConfig.logChannelId) {
                return interaction.reply({
                    content: Messages.error(`This server has not set up a log channel for reports.`),
                    ephemeral: true
                });
            }

            const logChannel = interaction.guild.channels.cache.get(guildConfig.logChannelId);
            
            if (!logChannel) {
                return interaction.reply({
                    content: Messages.error(`The configured log channel no longer exists.`),
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('📢 User Report')
                .addFields(
                    { name: 'Reported User', value: `${targetUser.tag} (${targetUser.id})`, inline: true },
                    { name: 'Reported By', value: `${interaction.user.tag} (${interaction.user.id})`, inline: true },
                    { name: 'Reason', value: reason, inline: false }
                )
                .setTimestamp();

            await logChannel.send({ embeds: [embed] });

            await interaction.reply({
                embeds: [CustomEmbedBuilder.success(
                    'Report Submitted',
                    'Your report has been sent to the server staff. Thank you for helping keep the server safe.'
                )],
                ephemeral: true
            });

        } catch (error) {
            console.error('[REPORT] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to submit report.`),
                ephemeral: true
            });
        }
    },
};
