// PM2 Ecosystem Configuration for Forsate.com Backend
// WARNING: This file should remain stable and only be modified when
// there are specific configuration requirements that necessitate updates
// to the PM2 settings themselves. Do not modify during routine deployments.

module.exports = {
  apps: [{
    name: 'backend',
    script: 'src/server.js',
    cwd: process.cwd(),
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'development',
      PORT: 5001,
      DB_HOST: 'localhost',
      DB_PORT: 5432,
      DB_NAME: 'dream_draw',
      DB_USER: 'dream_draw_user',
      DB_PASSWORD: 'forsate_secure_password_2024',
      DB_SSL: 'false',
      JWT_SECRET: 'local_development_jwt_secret_key_min_32_chars',
      JWT_EXPIRE: '7d',
      JWT_REFRESH_SECRET: 'local_development_refresh_secret_key',
      JWT_REFRESH_EXPIRE: '30d',
      FRONTEND_URL: 'https://forsate.com',
      ADMIN_URL: 'https://admin.forsate.com',
      ALLOWED_ORIGINS: 'https://forsate.com,https://www.forsate.com,https://admin.forsate.com',
      EMAIL_HOST: 'mail.totalflow.com.ua',
      EMAIL_PORT: 465,
      EMAIL_USER: 'noreply@totalflow.com.ua',
      EMAIL_FROM: 'noreply@totalflow.com.ua',
      EMAIL_SECURE: 'true',
      GOOGLE_CLIENT_ID: '',
      GOOGLE_CLIENT_SECRET: ''
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5001,
      DB_HOST: 'localhost',
      DB_PORT: 5432,
      DB_NAME: 'dream_draw',
      DB_USER: 'dream_draw_user',
      DB_PASSWORD: 'forsate_secure_password_2024',
      DB_SSL: 'false',
      JWT_SECRET: 'production_jwt_secret_CHANGE_THIS_TO_RANDOM_64_CHARS_STRING',
      JWT_EXPIRE: '30d',
      JWT_REFRESH_SECRET: 'production_refresh_secret_CHANGE_THIS_TO_RANDOM_64_CHARS',
      JWT_REFRESH_EXPIRE: '90d',
      FRONTEND_URL: 'https://forsate.com',
      ADMIN_URL: 'https://admin.forsate.com',
      ALLOWED_ORIGINS: 'https://forsate.com,https://www.forsate.com,https://admin.forsate.com',
      EMAIL_HOST: 'mail.totalflow.com.ua',
      EMAIL_PORT: 465,
      EMAIL_USER: 'noreply@totalflow.com.ua',
      EMAIL_FROM: 'noreply@totalflow.com.ua',
      EMAIL_SECURE: 'true',
      GOOGLE_CLIENT_ID: '',
      GOOGLE_CLIENT_SECRET: ''
    },
    error_file: '../logs/backend-error.log',
    out_file: '../logs/backend-out.log',
    log_file: '../logs/backend-combined.log',
    time: true,
    watch: false,
    max_memory_restart: '1G',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
