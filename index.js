#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('╔═══════════════════════════════════════════════════════════════╗');
console.log('║              FxG ModBot - Unified Launcher                    ║');
console.log('╚═══════════════════════════════════════════════════════════════╝');
console.log('');

// Check if .env files exist
const botEnvExists = fs.existsSync('.env');
const panelEnvExists = fs.existsSync('web-panel/.env');

if (!botEnvExists) {
    console.log('⚠️  Bot .env file not found!');
    console.log('   Run: cp .env.example .env');
    console.log('');
}

if (!panelEnvExists) {
    console.log('⚠️  Web panel .env file not found!');
    console.log('   Run: cp web-panel/.env.example web-panel/.env');
    console.log('');
}

if (!botEnvExists || !panelEnvExists) {
    console.log('❌ Please create .env files before starting.');
    console.log('   See SETUP.md for instructions.');
    process.exit(1);
}

// Check if node_modules exist
const botModulesExist = fs.existsSync('node_modules');
const panelModulesExist = fs.existsSync('web-panel/node_modules');

if (!botModulesExist) {
    console.log('⚠️  Bot dependencies not installed!');
    console.log('   Run: npm install');
    console.log('');
}

if (!panelModulesExist) {
    console.log('⚠️  Web panel dependencies not installed!');
    console.log('   Run: cd web-panel && npm install');
    console.log('');
}

if (!botModulesExist || !panelModulesExist) {
    console.log('❌ Please install dependencies before starting.');
    process.exit(1);
}

console.log('🚀 Starting FxG ModBot System...');
console.log('');

// Store child processes
const processes = [];

// Start Discord Bot
console.log('📱 Starting Discord Bot...');
const botProcess = spawn('node', ['src/index.js'], {
    cwd: __dirname,
    stdio: 'inherit',
    env: { ...process.env, FORCE_COLOR: '1' }
});

processes.push({ name: 'Discord Bot', process: botProcess });

// Wait a bit before starting web panel
setTimeout(() => {
    console.log('');
    console.log('🌐 Starting Web Panel...');
    
    const panelProcess = spawn('node', ['server.js'], {
        cwd: path.join(__dirname, 'web-panel'),
        stdio: 'inherit',
        env: { ...process.env, FORCE_COLOR: '1' }
    });
    
    processes.push({ name: 'Web Panel', process: panelProcess });
    
    // Show success message after both started
    setTimeout(() => {
        console.log('');
        console.log('╔═══════════════════════════════════════════════════════════════╗');
        console.log('║                    ✅ ALL SYSTEMS ONLINE                      ║');
        console.log('╚═══════════════════════════════════════════════════════════════╝');
        console.log('');
        console.log('📱 Discord Bot: Running');
        console.log('🌐 Web Panel: http://localhost:3000');
        console.log('');
        console.log('Press Ctrl+C to stop all services');
        console.log('');
    }, 3000);
}, 2000);

// Handle process exits
botProcess.on('exit', (code) => {
    console.log('');
    console.log(`❌ Discord Bot exited with code ${code}`);
    cleanup();
});

// Handle errors
botProcess.on('error', (error) => {
    console.error('❌ Discord Bot error:', error.message);
    cleanup();
});

// Cleanup function
function cleanup() {
    console.log('');
    console.log('🛑 Shutting down all services...');
    
    processes.forEach(({ name, process }) => {
        if (process && !process.killed) {
            console.log(`   Stopping ${name}...`);
            process.kill();
        }
    });
    
    setTimeout(() => {
        console.log('');
        console.log('✅ All services stopped');
        process.exit(0);
    }, 1000);
}

// Handle Ctrl+C
process.on('SIGINT', () => {
    console.log('');
    console.log('⚠️  Received shutdown signal...');
    cleanup();
});

process.on('SIGTERM', () => {
    cleanup();
});

// Keep the process running
process.stdin.resume();
