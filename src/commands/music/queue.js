const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const CustomEmbedBuilder = require('../../utils/embedBuilder');
const config = require('../../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('queue')
        .setDescription('Display the current music queue'),
    
    cooldown: 5,

    async execute(interaction) {
        const queue = interaction.client.player.nodes.get(interaction.guild.id);

        if (!queue || !queue.isPlaying()) {
            return interaction.reply({
                embeds: [CustomEmbedBuilder.error('Nothing Playing', 'There is no music playing right now.')],
                ephemeral: true
            });
        }

        const tracks = queue.tracks.toArray();
        const currentTrack = queue.currentTrack;

        const embed = new EmbedBuilder()
            .setColor('#9B59B6')
            .setTitle('🎵 Music Queue')
            .setDescription(`**Now Playing:**\n${currentTrack.title} - ${currentTrack.author}\n\n**Up Next:**`)
            .setTimestamp();

        if (tracks.length === 0) {
            embed.setDescription(`**Now Playing:**\n${currentTrack.title} - ${currentTrack.author}\n\n**Up Next:**\nNo songs in queue`);
        } else {
            const queueList = tracks.slice(0, 10).map((track, i) => 
                `${i + 1}. ${track.title} - ${track.author}`
            ).join('\n');

            embed.addFields({ name: 'Queue', value: queueList });

            if (tracks.length > 10) {
                embed.setFooter({ text: `And ${tracks.length - 10} more...` });
            }
        }

        await interaction.reply({ embeds: [embed] });
    },
};
