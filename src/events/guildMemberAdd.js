const { Events } = require('discord.js');
const { GuildConfig } = require('../../web-panel/database');

// Track recent joins for anti-raid
const recentJoins = new Map();

module.exports = {
    name: Events.GuildMemberAdd,
    async execute(member) {
        const guild = member.guild;
        
        // Get guild config
        const guildConfig = await GuildConfig.findOne({ where: { guildId: guild.id } });
        
        // Anti-raid protection
        if (guildConfig?.antiRaid?.enabled) {
            const guildId = guild.id;
            const now = Date.now();
            
            if (!recentJoins.has(guildId)) {
                recentJoins.set(guildId, []);
            }
            
            const joins = recentJoins.get(guildId);
            joins.push({ userId: member.id, timestamp: now });
            
            // Clean old joins
            const timeWindow = guildConfig.antiRaid.timeWindow || 10000;
            const filtered = joins.filter(j => now - j.timestamp < timeWindow);
            recentJoins.set(guildId, filtered);
            
            // Check if threshold exceeded
            const threshold = guildConfig.antiRaid.joinThreshold || 5;
            if (filtered.length >= threshold) {
                console.log(`[ANTI-RAID] Detected ${filtered.length} joins in ${timeWindow}ms in ${guild.name}`);
                
                // Take action on recent joins
                for (const join of filtered) {
                    try {
                        const targetMember = await guild.members.fetch(join.userId);
                        await targetMember.kick('Anti-raid protection triggered');
                        console.log(`[ANTI-RAID] Kicked ${targetMember.user.tag}`);
                    } catch (error) {
                        console.error('[ANTI-RAID] Error kicking member:', error);
                    }
                }
                
                // Clear the list
                recentJoins.set(guildId, []);
                
                // Notify in log channel
                if (guildConfig.logChannelId) {
                    const logChannel = guild.channels.cache.get(guildConfig.logChannelId);
                    if (logChannel) {
                        logChannel.send(`🛡️ **Anti-Raid Protection Triggered**\nKicked ${filtered.length} users due to rapid joins.`);
                    }
                }
            }
        }
        
        // Log member join
        if (guildConfig?.logChannelId) {
            const logChannel = guild.channels.cache.get(guildConfig.logChannelId);
            if (logChannel) {
                const accountAge = Date.now() - member.user.createdTimestamp;
                const days = Math.floor(accountAge / (1000 * 60 * 60 * 24));
                
                logChannel.send({
                    embeds: [{
                        color: 0x00FF00,
                        title: '📥 Member Joined',
                        fields: [
                            { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
                            { name: 'Account Age', value: `${days} days`, inline: true },
                            { name: 'Member Count', value: String(guild.memberCount), inline: true }
                        ],
                        timestamp: new Date()
                    }]
                });
            }
        }
    },
};
