const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const CustomEmbedBuilder = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nowplaying')
        .setDescription('Display information about the current song'),
    
    cooldown: 5,

    async execute(interaction) {
        const queue = interaction.client.player.nodes.get(interaction.guild.id);

        if (!queue || !queue.isPlaying()) {
            return interaction.reply({
                embeds: [CustomEmbedBuilder.error('Nothing Playing', 'There is no music playing right now.')],
                ephemeral: true
            });
        }

        const track = queue.currentTrack;
        const progress = queue.node.createProgressBar();

        const embed = new EmbedBuilder()
            .setColor('#9B59B6')
            .setTitle('🎵 Now Playing')
            .setDescription(`**${track.title}**\n${track.author}`)
            .addFields(
                { name: 'Duration', value: track.duration, inline: true },
                { name: 'Requested By', value: track.requestedBy.tag, inline: true },
                { name: 'Progress', value: progress, inline: false }
            )
            .setThumbnail(track.thumbnail)
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },
};
