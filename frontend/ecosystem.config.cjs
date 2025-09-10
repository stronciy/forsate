// PM2 Ecosystem Configuration for Forsate.com Frontend (Production)
// WARNING: This file should remain stable and only be modified when
// there are specific configuration requirements that necessitate updates
// to the PM2 settings themselves. Do not modify during routine deployments.

// Load environment variables from .env file
require('dotenv').config();

module.exports = {
  apps: [{
    name: 'frontend',
    script: 'node_modules/next/dist/bin/next',
    args: 'start',
    cwd: process.cwd(),
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'development',
      PORT: 3010,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1',
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010',
      NEXTAUTH_URL: process.env.NEXTAUTH_URL || 'http://localhost:3010',
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'development_secret'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3010,
      NEXT_PUBLIC_API_URL: 'https://api.forsate.com',
      NEXT_PUBLIC_SITE_URL: 'https://forsate.com',
      NEXTAUTH_URL: 'https://forsate.com',
      NEXTAUTH_SECRET: 'production_nextauth_secret_CHANGE_THIS_TO_RANDOM_STRING',
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
      GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || ''
    },
    error_file: '../logs/frontend-error.log',
    out_file: '../logs/frontend-out.log',
    log_file: '../logs/frontend-combined.log',
    time: true,
    watch: false,
    max_memory_restart: '1G',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
