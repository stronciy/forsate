// PM2 Ecosystem Configuration for Forsate.com Admin Panel
// WARNING: This file should remain stable and only be modified when
// there are specific configuration requirements that necessitate updates
// to the PM2 settings themselves. Do not modify during routine deployments.

// Load environment variables from .env file
require('dotenv').config();

module.exports = {
  apps: [{
    name: 'admin',
    script: '.next/standalone/server.js',
    cwd: __dirname,
    instances: 1,
    exec_mode: 'fork',
    env_production: {
      NODE_ENV: 'production',
      PORT: 3011,
      NEXT_PUBLIC_API_URL: 'https://forsate.com/api/v1',
      NEXT_PUBLIC_SITE_URL: 'https://admin.forsate.com',
      NEXTAUTH_URL: 'https://admin.forsate.com',
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'production_secret'
    },
    env: {
      NODE_ENV: 'production',
      PORT: 3011,
      NEXT_PUBLIC_API_URL: 'https://forsate.com/api/v1',
      NEXT_PUBLIC_SITE_URL: 'https://admin.forsate.com',
      NEXTAUTH_URL: 'https://admin.forsate.com',
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'production_secret'
    },
    env_development: {
      NODE_ENV: 'development',
      PORT: 3011,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1',
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3011',
      NEXTAUTH_URL: process.env.NEXTAUTH_URL || 'http://localhost:3011',
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'development_secret'
    },
    error_file: '../logs/admin-error.log',
    out_file: '../logs/admin-out.log',
    log_file: '../logs/admin-combined.log',
    time: true,
    watch: false,
    max_memory_restart: '1G',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
