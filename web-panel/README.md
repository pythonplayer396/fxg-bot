# FxG ModBot Web Panel

A beautiful web-based admin panel for managing your Discord bot with PostgreSQL database.

## Features

✨ **Dashboard** - Overview of bot statistics and recent actions
📊 **Statistics** - Track moderation actions over time
⚠️ **Warnings** - View and manage user warnings
📋 **Mod Logs** - Complete history of all moderation actions
📅 **Absences** - Staff absence tracking
🏠 **Guilds** - Guild configuration management
👥 **Users** - Web panel user management (admin only)

## Prerequisites

- Node.js 16.11.0 or higher
- PostgreSQL 12 or higher
- Discord Bot (from main project)

## Installation

### 1. Install PostgreSQL

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**macOS:**
```bash
brew install postgresql
brew services start postgresql
```

**Windows:**
Download and install from https://www.postgresql.org/download/windows/

### 2. Create Database

```bash
# Login to PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE fxg_modbot;
CREATE USER fxg_admin WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE fxg_modbot TO fxg_admin;
\q
```

### 3. Configure Web Panel

```bash
cd web-panel
cp .env.example .env
nano .env
```

Edit `.env`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=fxg_modbot
DB_USER=fxg_admin
DB_PASSWORD=your_secure_password

WEB_PORT=3000
SESSION_SECRET=generate_random_string_here

ADMIN_USERNAME=admin
ADMIN_PASSWORD=changeme123
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Start Web Panel

```bash
npm start
```

The panel will be available at: **http://localhost:3000**

## First Login

1. Go to http://localhost:3000/login
2. Login with:
   - **Username:** admin (or what you set in .env)
   - **Password:** changeme123 (or what you set in .env)
3. **IMPORTANT:** Change the default password immediately!

## Development Mode

Run with auto-reload:
```bash
npm run dev
```

## Database Schema

The panel automatically creates these tables:

- **users** - Web panel users
- **discord_users** - Discord user cache
- **warnings** - User warnings
- **mod_logs** - Moderation action logs
- **absences** - Staff absences
- **guild_configs** - Guild settings
- **statistics** - Daily statistics

## Security

- ✅ Password hashing with bcrypt
- ✅ Session-based authentication
- ✅ Rate limiting
- ✅ Role-based access control
- ✅ SQL injection protection (Sequelize ORM)

## User Roles

- **admin** - Full access to everything
- **moderator** - View logs and warnings
- **viewer** - Read-only access

## API Endpoints

### Authentication
- `GET /login` - Login page
- `POST /login` - Login handler
- `GET /logout` - Logout

### Pages
- `GET /dashboard` - Main dashboard
- `GET /warnings` - Warnings list
- `GET /logs` - Moderation logs
- `GET /absences` - Staff absences
- `GET /guilds` - Guild configurations
- `GET /statistics` - Statistics
- `GET /users` - User management (admin only)

### API
- `GET /api/warnings/:id` - Get warning details
- `DELETE /api/warnings/:id` - Delete warning (admin only)

## Connecting to Discord Bot

The web panel uses the same PostgreSQL database as your Discord bot. To connect them:

1. Update your Discord bot to use PostgreSQL instead of MongoDB
2. Use the same database credentials
3. Both will share the same data

## Troubleshooting

### Can't connect to database
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Check if database exists
sudo -u postgres psql -l
```

### Port already in use
Change `WEB_PORT` in `.env` to a different port (e.g., 3001, 8080)

### Permission denied
Make sure the database user has proper permissions:
```sql
GRANT ALL PRIVILEGES ON DATABASE fxg_modbot TO fxg_admin;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO fxg_admin;
```

## Production Deployment

### Using PM2
```bash
npm install -g pm2
pm2 start server.js --name "fxg-web-panel"
pm2 save
pm2 startup
```

### Using Nginx (Reverse Proxy)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Enable HTTPS
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## Screenshots

### Dashboard
![Dashboard](https://via.placeholder.com/800x400?text=Dashboard+Screenshot)

### Warnings
![Warnings](https://via.placeholder.com/800x400?text=Warnings+Screenshot)

### Logs
![Logs](https://via.placeholder.com/800x400?text=Logs+Screenshot)

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review PostgreSQL logs: `sudo journalctl -u postgresql`
3. Check web panel logs in the console

## License

MIT
