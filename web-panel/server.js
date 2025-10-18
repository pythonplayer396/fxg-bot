require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { 
    sequelize, 
    User, 
    DiscordUser, 
    Warning, 
    ModLog, 
    Absence, 
    GuildConfig, 
    Statistic,
    initDatabase 
} = require('./database');

const app = express();
const PORT = process.env.WEB_PORT || 3000;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-this',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        httpOnly: true,
        secure: false // Set to true if using HTTPS
    }
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Auth middleware
function requireAuth(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    }
    res.redirect('/login');
}

function requireAdmin(req, res, next) {
    if (req.session && req.session.userId && req.session.userRole === 'admin') {
        return next();
    }
    res.status(403).send('Access denied');
}

// Routes

// Login page
app.get('/login', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }
    res.render('login', { error: null });
});

// Login handler
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const user = await User.findOne({ where: { username } });
        
        if (!user) {
            return res.render('login', { error: 'Invalid username or password' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        
        if (!validPassword) {
            return res.render('login', { error: 'Invalid username or password' });
        }
        
        // Update last login
        user.lastLogin = new Date();
        await user.save();
        
        // Set session
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.userRole = user.role;
        
        res.redirect('/dashboard');
    } catch (error) {
        console.error('[LOGIN] Error:', error);
        res.render('login', { error: 'An error occurred' });
    }
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// Dashboard
app.get('/dashboard', requireAuth, async (req, res) => {
    try {
        const totalWarnings = await Warning.count({ where: { active: true } });
        const totalLogs = await ModLog.count();
        const totalAbsences = await Absence.count({ where: { active: true } });
        const totalGuilds = await GuildConfig.count();
        
        // Recent logs
        const recentLogs = await ModLog.findAll({
            limit: 10,
            order: [['createdAt', 'DESC']]
        });
        
        res.render('dashboard', {
            user: req.session,
            stats: {
                totalWarnings,
                totalLogs,
                totalAbsences,
                totalGuilds
            },
            recentLogs
        });
    } catch (error) {
        console.error('[DASHBOARD] Error:', error);
        res.status(500).send('Error loading dashboard');
    }
});

// Warnings page
app.get('/warnings', requireAuth, async (req, res) => {
    try {
        const warnings = await Warning.findAll({
            where: { active: true },
            order: [['createdAt', 'DESC']],
            limit: 100
        });
        
        res.render('warnings', {
            user: req.session,
            warnings
        });
    } catch (error) {
        console.error('[WARNINGS] Error:', error);
        res.status(500).send('Error loading warnings');
    }
});

// Mod logs page
app.get('/logs', requireAuth, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 50;
        const offset = (page - 1) * limit;
        
        const { count, rows: logs } = await ModLog.findAndCountAll({
            order: [['createdAt', 'DESC']],
            limit,
            offset
        });
        
        const totalPages = Math.ceil(count / limit);
        
        res.render('logs', {
            user: req.session,
            logs,
            currentPage: page,
            totalPages
        });
    } catch (error) {
        console.error('[LOGS] Error:', error);
        res.status(500).send('Error loading logs');
    }
});

// Absences page
app.get('/absences', requireAuth, async (req, res) => {
    try {
        const absences = await Absence.findAll({
            where: { active: true },
            order: [['endDate', 'ASC']]
        });
        
        res.render('absences', {
            user: req.session,
            absences
        });
    } catch (error) {
        console.error('[ABSENCES] Error:', error);
        res.status(500).send('Error loading absences');
    }
});

// Guild config page
app.get('/guilds', requireAuth, async (req, res) => {
    try {
        const guilds = await GuildConfig.findAll({
            order: [['guildName', 'ASC']]
        });
        
        res.render('guilds', {
            user: req.session,
            guilds
        });
    } catch (error) {
        console.error('[GUILDS] Error:', error);
        res.status(500).send('Error loading guilds');
    }
});

// Statistics page
app.get('/statistics', requireAuth, async (req, res) => {
    try {
        const { Op } = require('sequelize');
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const stats = await Statistic.findAll({
            where: {
                date: {
                    [Op.gte]: thirtyDaysAgo
                }
            },
            order: [['date', 'ASC']]
        });
        
        res.render('statistics', {
            user: req.session,
            stats
        });
    } catch (error) {
        console.error('[STATISTICS] Error:', error);
        res.status(500).send('Error loading statistics');
    }
});

// Users management (admin only)
app.get('/users', requireAuth, requireAdmin, async (req, res) => {
    try {
        const users = await User.findAll({
            order: [['username', 'ASC']]
        });
        
        res.render('users', {
            user: req.session,
            users
        });
    } catch (error) {
        console.error('[USERS] Error:', error);
        res.status(500).send('Error loading users');
    }
});

// API Routes

// Get warning details
app.get('/api/warnings/:id', requireAuth, async (req, res) => {
    try {
        const warning = await Warning.findByPk(req.params.id);
        res.json(warning);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching warning' });
    }
});

// Delete warning (admin only)
app.delete('/api/warnings/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
        const warning = await Warning.findByPk(req.params.id);
        if (warning) {
            warning.active = false;
            await warning.save();
            res.json({ success: true });
        } else {
            res.status(404).json({ error: 'Warning not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error deleting warning' });
    }
});

// Root redirect
app.get('/', (req, res) => {
    if (req.session.userId) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/login');
    }
});

// Initialize and start server
async function startServer() {
    try {
        // Initialize database
        const dbConnected = await initDatabase();
        
        if (!dbConnected) {
            console.error('[SERVER] Failed to connect to database. Exiting...');
            process.exit(1);
        }
        
        // Create default admin user if none exists
        const userCount = await User.count();
        if (userCount === 0) {
            const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'changeme123', 10);
            await User.create({
                username: process.env.ADMIN_USERNAME || 'admin',
                password: hashedPassword,
                role: 'admin'
            });
            console.log('[SERVER] Default admin user created');
            console.log(`[SERVER] Username: ${process.env.ADMIN_USERNAME || 'admin'}`);
            console.log(`[SERVER] Password: ${process.env.ADMIN_PASSWORD || 'changeme123'}`);
            console.log('[SERVER] PLEASE CHANGE THE DEFAULT PASSWORD!');
        }
        
        // Start server
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`[SERVER] Web panel running on http://0.0.0.0:${PORT}`);
            console.log(`[SERVER] Login at http://localhost:${PORT}/login`);
            console.log(`[SERVER] Accessible externally on port ${PORT}`);
        });
        
    } catch (error) {
        console.error('[SERVER] Failed to start:', error);
        process.exit(1);
    }
}

startServer();
