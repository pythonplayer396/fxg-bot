const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { Absence } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');
const config = require('../../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('absence')
        .setDescription('Manage staff absences')
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Log a staff member\'s absence')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('The staff member')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('reason')
                        .setDescription('Reason for absence')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('days')
                        .setDescription('Number of days')
                        .setMinValue(1)
                        .setMaxValue(365)
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('View all current staff absences'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove a user from the absence list')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('The staff member')
                        .setRequired(true)))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    
    cooldown: 5,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'add': {
                    const user = interaction.options.getUser('user');
                    const reason = interaction.options.getString('reason');
                    const days = interaction.options.getInteger('days');

                    // Check if user already has an active absence
                    const existing = await Absence.findOne({
                        where: {
                            guildId: interaction.guild.id,
                            userId: user.id,
                            active: true
                        }
                    });

                    if (existing) {
                        return interaction.reply({
                            content: Messages.error(`This user already has an active absence.`),
                            ephemeral: true
                        });
                    }

                    const endDate = new Date();
                    endDate.setDate(endDate.getDate() + days);

                    await Absence.create({
                        guildId: interaction.guild.id,
                        userId: user.id,
                        reason: reason,
                        endDate: endDate,
                        addedBy: interaction.user.id,
                        active: true
                    });

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Absence Added',
                            `**User:** ${user.tag}\n**Reason:** ${reason}\n**Duration:** ${days} days\n**Returns:** <t:${Math.floor(endDate.getTime() / 1000)}:R>`
                        )]
                    });
                    break;
                }

                case 'list': {
                    const absences = await Absence.find({
                        guildId: interaction.guild.id,
                        active: true
                    }).sort({ endDate: 1 });

                    if (absences.length === 0) {
                        return interaction.reply({
                            content: Messages.info(`No staff members are currently absent.`),
                            ephemeral: true
                        });
                    }

                    const embed = new EmbedBuilder()
                        .setColor(config.botColor)
                        .setTitle('📅 Staff Absences')
                        .setTimestamp();

                    for (const absence of absences) {
                        const user = await interaction.client.users.fetch(absence.userId).catch(() => null);
                        const userName = user ? user.tag : 'Unknown User';
                        const returnDate = Math.floor(absence.endDate.getTime() / 1000);

                        embed.addFields({
                            name: userName,
                            value: `**Reason:** ${absence.reason}\n**Returns:** <t:${returnDate}:R>`,
                            inline: false
                        });
                    }

                    embed.setFooter({ text: `Total: ${absences.length} absent` });

                    await interaction.reply({ embeds: [embed] });
                    break;
                }

                case 'remove': {
                    const user = interaction.options.getUser('user');

                    const result = await Absence.updateMany(
                        {
                            guildId: interaction.guild.id,
                            userId: user.id,
                            active: true
                        },
                        {
                            $set: { active: false }
                        }
                    );

                    if (result.modifiedCount === 0) {
                        return interaction.reply({
                            content: Messages.error(`This user does not have an active absence.`),
                            ephemeral: true
                        });
                    }

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Absence Removed',
                            `Removed absence for ${user.tag}.`
                        )]
                    });
                    break;
                }
            }

        } catch (error) {
            console.error('[ABSENCE] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to manage absence.`),
                ephemeral: true
            });
        }
    },
};
