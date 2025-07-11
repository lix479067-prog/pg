module.exports = {
  apps: [{
    name: 'casino-dfh123',
    script: 'dist/index.js',
    instances: 1,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000,
      DATABASE_URL: 'postgresql://dfh123:Pg@123456@localhost:5432/dfh123',
      GAME_CLIENT_ID: 'top0013-thb',
      GAME_CLIENT_SECRET: 'kekNW92EmWcobibglYnTMNEbm9B5vjde',
      GOLDENGGATEX_API_URL: 'https://api.goldenggatex.com',
      SESSION_SECRET: 'your-secret-key-here-change-this-to-random-string',
      PGHOST: 'localhost',
      PGPORT: 5432,
      PGUSER: 'dfh123',
      PGPASSWORD: 'Pg@123456',
      PGDATABASE: 'dfh123'
    },
    error_file: './logs/casino-error.log',
    out_file: './logs/casino-out.log',
    log_file: './logs/casino.log',
    time: true,
    max_memory_restart: '1G',
    restart_delay: 3000,
    max_restarts: 10,
    min_uptime: '10s',
    watch: false,
    ignore_watch: [
      'node_modules',
      'logs',
      'dist'
    ]
  }]
};