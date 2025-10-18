const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Warning } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('clear-warnings')
        .setDescription('Remove all warnings from a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to clear warnings for')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
    cooldown: 5,

    async execute(interaction) {
        const targetUser = interaction.options.getUser('user');

        try {
            // Count active warnings
            const warningCount = await Warning.countDocuments({
                guildId: interaction.guild.id,
                userId: targetUser.id,
                active: true
            });

            if (warningCount === 0) {
                return interaction.reply({
                    embeds: [CustomEmbedBuilder.info(
                        'No Warnings',
                        `${targetUser.tag} has no active warnings to clear.`
                    )],
                    ephemeral: true
                });
            }

            // Deactivate all warnings
            await Warning.updateMany(
                {
                    guildId: interaction.guild.id,
                    userId: targetUser.id,
                    active: true
                },
                {
                    $set: { active: false }
                }
            );

            // Try to DM the user
            try {
                await targetUser.send({
                    embeds: [CustomEmbedBuilder.success(
                        'Warnings Cleared',
                        `Your warnings in **${interaction.guild.name}** have been cleared by ${interaction.user.tag}.`
                    )]
                });
            } catch (error) {
                console.log(`Could not DM ${targetUser.tag}`);
            }

            // Send confirmation
            await interaction.reply({
                embeds: [CustomEmbedBuilder.success(
                    'Warnings Cleared',
                    `Cleared **${warningCount}** warning(s) for ${targetUser.tag}.`
                )]
            });

        } catch (error) {
            console.error('[CLEAR-WARNINGS] Error:', error);
            await interaction.reply({
                content: Messages.error(`An error occurred while clearing warnings.`),
                ephemeral: true
            });
        }
    },
};
