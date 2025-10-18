# Railway Deployment Guide

## Overview
Your bot now uses **PostgreSQL only** (no MongoDB) and is ready for Railway deployment. Both the Discord bot and web panel share the same PostgreSQL database.

## Prerequisites
- Railway account (https://railway.app)
- GitHub repository (optional but recommended)

## Deployment Steps

### 1. Create a New Project on Railway
1. Go to https://railway.app
2. Click "New Project"
3. Choose "Deploy from GitHub repo" (or "Empty Project" if deploying manually)

### 2. Add PostgreSQL Database
1. In your Railway project, click "New"
2. Select "Database" → "PostgreSQL"
3. Railway will automatically create a PostgreSQL instance
4. The database connection variables will be auto-generated

### 3. Deploy the Bot
1. Click "New" → "GitHub Repo" (or "Empty Project")
2. Select your FxG-modbot repository
3. Railway will detect it as a Node.js project

### 4. Configure Environment Variables
In your Railway service settings, add these variables:

```env
# Discord Bot
DISCORD_TOKEN=your_actual_bot_token
CLIENT_ID=your_client_id
GUILD_ID=your_guild_id

# PostgreSQL (Railway auto-provides these, but you can also set manually)
DB_HOST=${{Postgres.PGHOST}}
DB_PORT=${{Postgres.PGPORT}}
DB_NAME=${{Postgres.PGDATABASE}}
DB_USER=${{Postgres.PGUSER}}
DB_PASSWORD=${{Postgres.PGPASSWORD}}

# Web Panel
WEB_PORT=3000
SESSION_SECRET=your_random_secret_key_here_change_this

# Admin Account
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password_here

# Bot Settings
PREFIX=/
BOT_COLOR=#5865F2

# Optional
GENIUS_API_KEY=your_genius_api_key_if_you_have_one
```

**Important:** Railway provides database connection variables automatically. You can reference them using `${{Postgres.VARIABLE_NAME}}` syntax.

### 5. Set Start Command
In Railway settings, set the start command:
```bash
node index.js
```

This will start both the bot and web panel together.

### 6. Expose Web Panel Port
1. In your Railway service settings, go to "Settings"
2. Under "Networking", click "Generate Domain"
3. Railway will assign a public URL like `https://your-app.up.railway.app`
4. The web panel will be accessible at this URL

### 7. Deploy Commands
After first deployment, you need to register Discord slash commands:
1. Go to Railway service logs
2. Or run locally: `npm run deploy`

## Project Structure
```
FxG-modbot/
├── src/              # Bot source code
├── web-panel/        # Web panel (Express server)
├── index.js          # Main entry point (starts both bot & panel)
├── package.json      # Dependencies
└── .env             # Environment variables (create from .env.example)
```

## Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up PostgreSQL
Install PostgreSQL locally or use a cloud service:
- **Local:** https://www.postgresql.org/download/
- **Cloud:** Railway, Supabase, ElephantSQL, Neon

### 3. Create .env File
```bash
cp .env.example .env
```
Edit `.env` with your actual values.

### 4. Start the Bot
```bash
npm start
```

This starts both:
- Discord bot
- Web panel at http://localhost:3000

## Web Panel Access
- **Local:** http://localhost:3000
- **Railway:** https://your-app.up.railway.app
- **Default login:** admin / changeme123 (change this!)

## Database Management
Railway provides a built-in database browser:
1. Click on your PostgreSQL service
2. Go to "Data" tab
3. View/edit tables directly

## Troubleshooting

### Bot won't start
- Check `DISCORD_TOKEN` is correct
- Verify database connection variables
- Check Railway logs for errors

### Web panel not accessible
- Ensure port 3000 is exposed
- Check if domain is generated in Railway
- Verify `WEB_PORT` environment variable

### Database connection failed
- Verify PostgreSQL service is running
- Check database credentials
- Ensure bot and database are in same Railway project

### Commands not working
- Run `npm run deploy` to register slash commands
- Check bot has proper permissions in Discord server
- Verify `CLIENT_ID` and `GUILD_ID` are correct

## Cost
- **Railway Free Tier:** $5 credit/month (usually enough for small bots)
- **PostgreSQL:** Included in free tier
- **Hobby Plan:** $5/month for more resources

## Security Notes
1. **Change default admin password** immediately
2. Use strong `SESSION_SECRET`
3. Never commit `.env` file to git
4. Enable 2FA on Railway account
5. Regularly update dependencies

## Support
- Railway Docs: https://docs.railway.app
- Discord.js Guide: https://discordjs.guide
- PostgreSQL Docs: https://www.postgresql.org/docs/

## Migration from MongoDB
✅ **Already done!** Your bot now uses PostgreSQL exclusively.
- All Mongoose models converted to Sequelize
- Single database for bot + web panel
- Ready for Railway deployment
