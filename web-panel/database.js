require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Sequelize, DataTypes } = require('sequelize');

// Initialize Sequelize with PostgreSQL
const sequelize = new Sequelize(
    process.env.DB_NAME || 'fxg_modbot',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        dialect: 'postgres',
        logging: false,
        pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000
        }
    }
);

// Define Models

// Users (for web panel login)
const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    username: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.ENUM('admin', 'moderator', 'viewer'),
        defaultValue: 'viewer'
    },
    lastLogin: {
        type: DataTypes.DATE
    }
}, {
    tableName: 'users',
    timestamps: true
});

// Discord Users
const DiscordUser = sequelize.define('DiscordUser', {
    id: {
        type: DataTypes.STRING,
        primaryKey: true
    },
    username: {
        type: DataTypes.STRING,
        allowNull: false
    },
    discriminator: {
        type: DataTypes.STRING
    },
    avatar: {
        type: DataTypes.STRING
    },
    guildId: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    tableName: 'discord_users',
    timestamps: true
});

// Warnings
const Warning = sequelize.define('Warning', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    guildId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    moderatorId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    reason: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'warnings',
    timestamps: true
});

// Moderation Logs
const ModLog = sequelize.define('ModLog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    guildId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    action: {
        type: DataTypes.ENUM('ban', 'unban', 'kick', 'softban', 'timeout', 'warn', 'purge', 'lockdown', 'unlock'),
        allowNull: false
    },
    targetId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    moderatorId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    reason: {
        type: DataTypes.TEXT,
        defaultValue: 'No reason provided'
    },
    additionalInfo: {
        type: DataTypes.JSONB,
        defaultValue: {}
    }
}, {
    tableName: 'mod_logs',
    timestamps: true
});

// Staff Absences
const Absence = sequelize.define('Absence', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    guildId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    reason: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    startDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    endDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    addedBy: {
        type: DataTypes.STRING,
        allowNull: false
    },
    active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'absences',
    timestamps: true
});

// Guild Configuration
const GuildConfig = sequelize.define('GuildConfig', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    guildId: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    },
    guildName: {
        type: DataTypes.STRING
    },
    logChannelId: {
        type: DataTypes.STRING
    },
    antiRaid: {
        type: DataTypes.JSONB,
        defaultValue: {
            enabled: false,
            joinThreshold: 5,
            timeWindow: 10000
        }
    },
    antiGhostPing: {
        type: DataTypes.JSONB,
        defaultValue: {
            enabled: false
        }
    },
    wordFilter: {
        type: DataTypes.JSONB,
        defaultValue: {
            enabled: true,
            words: []
        }
    },
    autoWarn: {
        type: DataTypes.JSONB,
        defaultValue: []
    }
}, {
    tableName: 'guild_configs',
    timestamps: true
});

// Statistics
const Statistic = sequelize.define('Statistic', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    guildId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    date: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    totalBans: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    totalKicks: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    totalWarnings: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    totalTimeouts: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    messagesDeleted: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    }
}, {
    tableName: 'statistics',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['guildId', 'date']
        }
    ]
});

// Initialize database
async function initDatabase() {
    try {
        await sequelize.authenticate();
        console.log('[DATABASE] PostgreSQL connection established successfully.');
        
        // Sync all models
        await sequelize.sync({ alter: true });
        console.log('[DATABASE] All models synchronized.');
        
        return true;
    } catch (error) {
        console.error('[DATABASE] Unable to connect:', error);
        return false;
    }
}

module.exports = {
    sequelize,
    User,
    DiscordUser,
    Warning,
    ModLog,
    Absence,
    GuildConfig,
    Statistic,
    initDatabase
};
