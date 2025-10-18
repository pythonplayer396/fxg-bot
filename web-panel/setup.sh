#!/bin/bash

echo "=========================================="
echo "FxG ModBot Web Panel Setup"
echo "=========================================="
echo ""

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL is not installed!"
    echo ""
    echo "Install it with:"
    echo "  Ubuntu/Debian: sudo apt install postgresql postgresql-contrib"
    echo "  macOS: brew install postgresql"
    exit 1
fi

echo "✅ PostgreSQL is installed"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file with your database credentials!"
    echo "   nano .env"
    echo ""
else
    echo "✅ .env file already exists"
    echo ""
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo "✅ Dependencies installed"
echo ""

echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Create PostgreSQL database:"
echo "   sudo -u postgres psql"
echo "   CREATE DATABASE fxg_modbot;"
echo "   CREATE USER fxg_admin WITH PASSWORD 'your_password';"
echo "   GRANT ALL PRIVILEGES ON DATABASE fxg_modbot TO fxg_admin;"
echo "   \\q"
echo ""
echo "2. Edit .env file with your credentials:"
echo "   nano .env"
echo ""
echo "3. Start the web panel:"
echo "   npm start"
echo ""
echo "4. Access at: http://localhost:3000"
echo ""
echo "Default login:"
echo "   Username: admin"
echo "   Password: changeme123"
echo ""
echo "⚠️  CHANGE THE DEFAULT PASSWORD AFTER FIRST LOGIN!"
echo ""
