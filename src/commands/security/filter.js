const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const Messages = require('../../utils/messages');
const config = require('../../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('filter')
        .setDescription('Manage the word filter/blacklist')
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Add a word to the blacklist')
                .addStringOption(option =>
                    option.setName('word')
                        .setDescription('The word or phrase to blacklist')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove a word from the blacklist')
                .addStringOption(option =>
                    option.setName('word')
                        .setDescription('The word or phrase to remove')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('Show all blacklisted words'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('toggle')
                .setDescription('Enable or disable the word filter')
                .addStringOption(option =>
                    option.setName('status')
                        .setDescription('Enable or disable')
                        .setRequired(true)
                        .addChoices(
                            { name: 'On', value: 'on' },
                            { name: 'Off', value: 'off' }
                        )))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    
    cooldown: 3,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            const [guildConfig] = await GuildConfig.findOrCreate({
                where: { guildId: interaction.guild.id },
                defaults: { 
                    guildId: interaction.guild.id,
                    wordFilter: { enabled: true, words: [] }
                }
            });

            if (!guildConfig.wordFilter) {
                guildConfig.wordFilter = { enabled: true, words: [] };
            }

            switch (subcommand) {
                case 'add': {
                    const word = interaction.options.getString('word').toLowerCase();
                    
                    if (guildConfig.wordFilter.words.includes(word)) {
                        return interaction.reply({
                            content: Messages.error(`This word is already in the blacklist.`),
                            ephemeral: true
                        });
                    }

                    guildConfig.wordFilter.words.push(word);
                    await guildConfig.save();

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Word Added',
                            `Added \`${word}\` to the blacklist.`
                        )],
                        ephemeral: true
                    });
                    break;
                }

                case 'remove': {
                    const word = interaction.options.getString('word').toLowerCase();
                    
                    const index = guildConfig.wordFilter.words.indexOf(word);
                    if (index === -1) {
                        return interaction.reply({
                            content: Messages.error(`This word is not in the blacklist.`),
                            ephemeral: true
                        });
                    }

                    guildConfig.wordFilter.words.splice(index, 1);
                    await guildConfig.save();

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            'Word Removed',
                            `Removed \`${word}\` from the blacklist.`
                        )],
                        ephemeral: true
                    });
                    break;
                }

                case 'list': {
                    if (guildConfig.wordFilter.words.length === 0) {
                        return interaction.reply({
                            content: Messages.info(`No words are currently blacklisted.`),
                            ephemeral: true
                        });
                    }

                    const embed = new EmbedBuilder()
                        .setColor(config.botColor)
                        .setTitle('🛡️ Blacklisted Words')
                        .setDescription(guildConfig.wordFilter.words.map((word, i) => `${i + 1}. \`${word}\``).join('\n'))
                        .setFooter({ text: `Total: ${guildConfig.wordFilter.words.length} words` })
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed], ephemeral: true });
                    break;
                }

                case 'toggle': {
                    const status = interaction.options.getString('status');
                    guildConfig.wordFilter.enabled = status === 'on';
                    await guildConfig.save();

                    await interaction.reply({
                        embeds: [CustomEmbedBuilder.success(
                            status === 'on' ? 'Filter Enabled' : 'Filter Disabled',
                            `Word filter is now **${status === 'on' ? 'enabled' : 'disabled'}**.`
                        )]
                    });
                    break;
                }
            }

        } catch (error) {
            console.error('[FILTER] Error:', error);
            await interaction.reply({
                content: Messages.error(`Failed to update filter settings.`),
                ephemeral: true
            });
        }
    },
};
