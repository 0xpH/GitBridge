module.exports = {
  apps: [{
    name: 'gh-bridge',
    script: 'bun',
    args: 'run index.ts',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env_file: './.env',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL,
      GITHUB_WEBHOOK_SECRET: process.env.GITHUB_WEBHOOK_SECRET
    },
    env_development: {
      NODE_ENV: 'development',
      PORT: 3000,
      DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL || '',
      GITHUB_WEBHOOK_SECRET: process.env.GITHUB_WEBHOOK_SECRET || ''
    },
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};