const { Events } = require('discord.js');
const { GuildConfig, Warning } = require('../../web-panel/database');
const Logger = require('../utils/logger');

module.exports = {
    name: Events.MessageCreate,
    async execute(message) {
        // Ignore bots and DMs
        if (message.author.bot || !message.guild) return;

        const guildConfig = await GuildConfig.findOne({ where: { guildId: message.guild.id } });
        if (!guildConfig) return;

        // Word filter
        if (guildConfig.wordFilter?.enabled && guildConfig.wordFilter.words.length > 0) {
            const content = message.content.toLowerCase();
            const foundWord = guildConfig.wordFilter.words.find(word => 
                content.includes(word.toLowerCase())
            );

            if (foundWord) {
                try {
                    await message.delete();
                    
                    const warning = await message.channel.send({
                        content: `${message.author}, your message was deleted for containing a blacklisted word.`,
                    });

                    setTimeout(() => warning.delete().catch(() => {}), 5000);

                    // Log the filtered message
                    if (guildConfig.logChannelId) {
                        const logChannel = message.guild.channels.cache.get(guildConfig.logChannelId);
                        if (logChannel) {
                            logChannel.send({
                                embeds: [{
                                    color: 0xFFA500,
                                    title: '🛡️ Message Filtered',
                                    fields: [
                                        { name: 'User', value: `${message.author.tag}`, inline: true },
                                        { name: 'Channel', value: `${message.channel}`, inline: true },
                                        { name: 'Filtered Word', value: foundWord, inline: true }
                                    ],
                                    timestamp: new Date()
                                }]
                            });
                        }
                    }
                } catch (error) {
                    console.error('[FILTER] Error deleting message:', error);
                }
            }
        }

        // Auto-warn system
        if (guildConfig.autoWarn && guildConfig.autoWarn.length > 0) {
            const content = message.content.toLowerCase();
            
            for (const autoWarnRule of guildConfig.autoWarn) {
                if (content.includes(autoWarnRule.trigger.toLowerCase())) {
                    try {
                        // Create warning
                        await Warning.create({
                            guildId: message.guild.id,
                            userId: message.author.id,
                            moderatorId: message.client.user.id,
                            reason: `Auto-warn: ${autoWarnRule.trigger}`,
                            active: true
                        });

                        const totalWarnings = await Warning.countDocuments({
                            guildId: message.guild.id,
                            userId: message.author.id,
                            active: true
                        });

                        await message.channel.send({
                            content: `${message.author}, you have been automatically warned. Total warnings: ${totalWarnings}`,
                        });

                        // Log the auto-warn
                        await Logger.log(message.guild, 'warn', {
                            targetId: message.author.id,
                            moderatorId: message.client.user.id,
                            reason: `Auto-warn: ${autoWarnRule.trigger}`,
                            additionalInfo: { totalWarnings }
                        });

                        break;
                    } catch (error) {
                        console.error('[AUTO-WARN] Error creating warning:', error);
                    }
                }
            }
        }
    },
};
