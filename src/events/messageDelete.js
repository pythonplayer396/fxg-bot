const { Events, AuditLogEvent } = require('discord.js');
const { GuildConfig } = require('../../web-panel/database');

// Track recent messages for ghost ping detection
const recentMessages = new Map();

module.exports = {
    name: Events.MessageDelete,
    async execute(message) {
        if (!message.guild || message.author?.bot) return;

        const guildConfig = await GuildConfig.findOne({ where: { guildId: message.guild.id } });
        if (!guildConfig?.logChannelId) return;

        const logChannel = message.guild.channels.cache.get(guildConfig.logChannelId);
        if (!logChannel) return;

        // Anti-ghost ping
        if (guildConfig.antiGhostPing?.enabled && message.mentions.users.size > 0) {
            const mentionedUsers = message.mentions.users.map(u => u.tag).join(', ');
            
            logChannel.send({
                embeds: [{
                    color: 0xFF6347,
                    title: '👻 Ghost Ping Detected',
                    fields: [
                        { name: 'Author', value: message.author?.tag || 'Unknown', inline: true },
                        { name: 'Channel', value: `${message.channel}`, inline: true },
                        { name: 'Mentioned Users', value: mentionedUsers, inline: false },
                        { name: 'Content', value: message.content.substring(0, 1024) || 'No content', inline: false }
                    ],
                    timestamp: new Date()
                }]
            });
        }

        // Regular message deletion log
        const embed = {
            color: 0xFF0000,
            title: '🗑️ Message Deleted',
            fields: [
                { name: 'Author', value: message.author?.tag || 'Unknown', inline: true },
                { name: 'Channel', value: `${message.channel}`, inline: true }
            ],
            timestamp: new Date()
        };

        if (message.content) {
            embed.fields.push({ 
                name: 'Content', 
                value: message.content.substring(0, 1024), 
                inline: false 
            });
        }

        if (message.attachments.size > 0) {
            const attachments = message.attachments.map(a => a.url).join('\n');
            embed.fields.push({ 
                name: 'Attachments', 
                value: attachments.substring(0, 1024), 
                inline: false 
            });
        }

        logChannel.send({ embeds: [embed] });
    },
};
