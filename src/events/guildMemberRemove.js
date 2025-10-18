const { Events } = require('discord.js');
const { GuildConfig } = require('../../web-panel/database');

module.exports = {
    name: Events.GuildMemberRemove,
    async execute(member) {
        const guild = member.guild;
        const guildConfig = await GuildConfig.findOne({ where: { guildId: guild.id } });
        
        // Log member leave
        if (guildConfig?.logChannelId) {
            const logChannel = guild.channels.cache.get(guildConfig.logChannelId);
            if (logChannel) {
                const roles = member.roles.cache
                    .filter(role => role.id !== guild.id)
                    .map(role => role.name)
                    .join(', ') || 'None';
                
                logChannel.send({
                    embeds: [{
                        color: 0xFF0000,
                        title: '📤 Member Left',
                        fields: [
                            { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
                            { name: 'Roles', value: roles.substring(0, 1024), inline: false },
                            { name: 'Member Count', value: String(guild.memberCount), inline: true }
                        ],
                        timestamp: new Date()
                    }]
                });
            }
        }
    },
};
