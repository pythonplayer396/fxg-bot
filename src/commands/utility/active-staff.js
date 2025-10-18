const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { GuildConfig } = require('../../../web-panel/database');
const config = require('../../config');
const Messages = require('../../utils/messages');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('active-staff')
        .setDescription('Shows which staff members are currently online'),
    
    cooldown: 10,

    async execute(interaction) {
        await interaction.deferReply();

        try {
            const guildConfig = await GuildConfig.findOne({ where: { guildId: interaction.guild.id } });
            
            // Fetch all members
            await interaction.guild.members.fetch();

            let staffMembers = interaction.guild.members.cache.filter(member => {
                // Check if member has mod/admin permissions
                if (member.permissions.has(PermissionFlagsBits.ModerateMembers) ||
                    member.permissions.has(PermissionFlagsBits.KickMembers) ||
                    member.permissions.has(PermissionFlagsBits.BanMembers) ||
                    member.permissions.has(PermissionFlagsBits.Administrator)) {
                    return true;
                }

                // Check if member has configured mod/admin roles
                if (guildConfig) {
                    if (guildConfig.modRoles.some(roleId => member.roles.cache.has(roleId))) return true;
                    if (guildConfig.adminRoles.some(roleId => member.roles.cache.has(roleId))) return true;
                }

                return false;
            });

            // Filter by online status
            const onlineStaff = staffMembers.filter(member => 
                member.presence?.status === 'online' || 
                member.presence?.status === 'idle' || 
                member.presence?.status === 'dnd'
            );

            const embed = new EmbedBuilder()
                .setColor(config.botColor)
                .setTitle('👥 Active Staff Members')
                .setTimestamp();

            if (onlineStaff.size === 0) {
                embed.setDescription('No staff members are currently online.');
            } else {
                const statusEmojis = {
                    online: '🟢',
                    idle: '🟡',
                    dnd: '🔴'
                };

                const staffList = onlineStaff.map(member => {
                    const emoji = statusEmojis[member.presence?.status] || '⚪';
                    return `${emoji} ${member.user.tag}`;
                }).join('\n');

                embed.setDescription(staffList);
                embed.setFooter({ text: `${onlineStaff.size} staff online` });
            }

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('[ACTIVE-STAFF] Error:', error);
            await interaction.editReply({
                content: Messages.error(`Failed to fetch staff members.`)
            });
        }
    },
};
