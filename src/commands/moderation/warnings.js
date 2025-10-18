const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { Warning } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');
const config = require('../../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warnings')
        .setDescription('View all active warnings for a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to check warnings for')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    
    cooldown: 3,

    async execute(interaction) {
        const targetUser = interaction.options.getUser('user');

        try {
            // Fetch all active warnings
            const warnings = await Warning.find({
                guildId: interaction.guild.id,
                userId: targetUser.id,
                active: true
            }).sort({ timestamp: -1 });

            if (warnings.length === 0) {
                return interaction.reply({
                    embeds: [CustomEmbedBuilder.info(
                        'No Warnings',
                        `${targetUser.tag} has no active warnings.`
                    )],
                    ephemeral: true
                });
            }

            // Create embed with warnings
            const embed = new EmbedBuilder()
                .setColor(config.botColor)
                .setTitle(`${config.emojis.warning} Warnings for ${targetUser.tag}`)
                .setThumbnail(targetUser.displayAvatarURL())
                .setDescription(`Total Active Warnings: **${warnings.length}**`)
                .setTimestamp();

            // Add warning fields (max 25 fields)
            const maxWarnings = Math.min(warnings.length, 25);
            for (let i = 0; i < maxWarnings; i++) {
                const warning = warnings[i];
                const moderator = await interaction.client.users.fetch(warning.moderatorId).catch(() => null);
                const date = warning.timestamp.toLocaleDateString();
                
                embed.addFields({
                    name: `Warning #${i + 1} - ${date}`,
                    value: `**Reason:** ${warning.reason}\n**Moderator:** ${moderator ? moderator.tag : 'Unknown'}`,
                    inline: false
                });
            }

            if (warnings.length > 25) {
                embed.setFooter({ text: `Showing 25 of ${warnings.length} warnings` });
            }

            await interaction.reply({ embeds: [embed], ephemeral: true });

        } catch (error) {
            console.error('[WARNINGS] Error:', error);
            await interaction.reply({
                content: Messages.error(`An error occurred while fetching warnings.`),
                ephemeral: true
            });
        }
    },
};
