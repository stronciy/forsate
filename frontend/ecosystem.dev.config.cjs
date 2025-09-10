// PM2 Ecosystem Configuration for Forsate.com Frontend (Development)
// WARNING: This file should remain stable and only be modified when
// there are specific configuration requirements that necessitate updates
// to the PM2 settings themselves. Do not modify during routine deployments.

module.exports = {
  apps: [{
    name: 'frontend',
    script: 'node_modules/next/dist/bin/next',
    args: 'dev',
    cwd: process.cwd(),
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'development',
      PORT: 3010,
      NEXT_PUBLIC_API_URL: 'http://api.forsate.loc/api/v1',
      NEXTAUTH_URL: 'http://localhost:3010',
      NEXTAUTH_SECRET: 'local_development_nextauth_secret_key'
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
