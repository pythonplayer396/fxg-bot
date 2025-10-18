const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Warning } = require('../../../web-panel/database');
const Logger = require('../../utils/logger');
const PermissionHandler = require('../../utils/permissions');
const Messages = require('../../utils/messages');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Issue a formal warning to a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to warn')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the warning')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    
    cooldown: 3,

    async execute(interaction) {
        const targetUser = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');

        // Fetch member
        let targetMember;
        try {
            targetMember = await interaction.guild.members.fetch(targetUser.id);
        } catch (error) {
            return interaction.reply({
                content: Messages.error(`This user is not in the server.`),
                ephemeral: true
            });
        }

        // Check if we can moderate this user
        if (!PermissionHandler.canModerate(interaction.member, targetMember)) {
            return interaction.reply({
                content: Messages.error(`You cannot warn this user due to role hierarchy.`),
                ephemeral: true
            });
        }

        try {
            // Create warning
            await Warning.create({
                guildId: interaction.guild.id,
                userId: targetUser.id,
                moderatorId: interaction.user.id,
                reason: reason,
                active: true
            });

            // Count total warnings
            const totalWarnings = await Warning.countDocuments({
                guildId: interaction.guild.id,
                userId: targetUser.id,
                active: true
            });

            // Try to DM the user
            try {
                await targetUser.send({
                    embeds: [CustomEmbedBuilder.warning(
                        'You have been warned',
                        `**Server:** ${interaction.guild.name}\n**Reason:** ${reason}\n**Total Warnings:** ${totalWarnings}\n**Moderator:** ${interaction.user.tag}`
                    )]
                });
            } catch (error) {
                console.log(`Could not DM ${targetUser.tag}`);
            }

            // Log the action
            await Logger.log(interaction.guild, 'warn', {
                targetId: targetUser.id,
                moderatorId: interaction.user.id,
                reason: reason,
                additionalInfo: { totalWarnings }
            });

            // Send confirmation
            await interaction.reply({
                embeds: [CustomEmbedBuilder.success(
                    'User Warned',
                    `**User:** ${targetUser.tag} (${targetUser.id})\n**Reason:** ${reason}\n**Total Warnings:** ${totalWarnings}/3`
                )]
            });

            // Auto-action based on warning count
            if (totalWarnings >= 3) {
                try {
                    await targetMember.timeout(3600000, `Automatic timeout: 3+ warnings`);
                    await interaction.followUp({
                        embeds: [CustomEmbedBuilder.warning(
                            'Auto-Action Triggered',
                            `${targetUser.tag} has been automatically timed out for 1 hour due to reaching 3 warnings.`
                        )]
                    });
                } catch (error) {
                    console.error('[WARN] Auto-timeout error:', error);
                }
            }

        } catch (error) {
            console.error('[WARN] Error:', error);
            await interaction.reply({
                content: Messages.error(`An error occurred while trying to warn the user.`),
                ephemeral: true
            });
        }
    },
};
