const { SlashCommandBuilder } = require('discord.js');
const { QueryType } = require('discord-player');
const CustomEmbedBuilder = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('play')
        .setDescription('Play a song from YouTube or Spotify')
        .addStringOption(option =>
            option.setName('query')
                .setDescription('Song name or URL')
                .setRequired(true)),
    
    cooldown: 3,

    async execute(interaction) {
        const query = interaction.options.getString('query');
        const member = interaction.member;

        // Check if user is in a voice channel
        if (!member.voice.channel) {
            return interaction.reply({
                embeds: [CustomEmbedBuilder.error('Not in Voice Channel', 'You need to be in a voice channel to play music!')],
                ephemeral: true
            });
        }

        await interaction.deferReply();

        try {
            const player = interaction.client.player;
            
            // Search for the song
            const searchResult = await player.search(query, {
                requestedBy: interaction.user,
                searchEngine: QueryType.AUTO
            });

            if (!searchResult || !searchResult.tracks.length) {
                return interaction.editReply({
                    embeds: [CustomEmbedBuilder.error('No Results', 'No results found for your query.')]
                });
            }

            // Create or get queue
            const queue = player.nodes.create(interaction.guild, {
                metadata: {
                    channel: interaction.channel,
                    client: interaction.guild.members.me,
                    requestedBy: interaction.user
                },
                selfDeaf: true,
                volume: 50,
                leaveOnEmpty: true,
                leaveOnEmptyCooldown: 300000,
                leaveOnEnd: true,
                leaveOnEndCooldown: 300000
            });

            // Connect to voice channel
            try {
                if (!queue.connection) await queue.connect(member.voice.channel);
            } catch {
                player.nodes.delete(interaction.guild.id);
                return interaction.editReply({
                    embeds: [CustomEmbedBuilder.error('Connection Error', 'Could not join your voice channel!')]
                });
            }

            // Add track(s) to queue
            searchResult.playlist ? queue.addTrack(searchResult.tracks) : queue.addTrack(searchResult.tracks[0]);

            // Play if not already playing
            if (!queue.isPlaying()) await queue.node.play();

            const embed = searchResult.playlist
                ? CustomEmbedBuilder.music(
                    'Playlist Added',
                    `**${searchResult.playlist.title}**\n${searchResult.tracks.length} songs added to the queue`
                )
                : CustomEmbedBuilder.music(
                    'Song Added',
                    `**${searchResult.tracks[0].title}**\n${searchResult.tracks[0].author}\n\nDuration: ${searchResult.tracks[0].duration}`
                );

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('[PLAY] Error:', error);
            await interaction.editReply({
                embeds: [CustomEmbedBuilder.error('Playback Error', 'An error occurred while trying to play the song.')]
            });
        }
    },
};
