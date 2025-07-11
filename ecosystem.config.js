export default {
  apps: [{
    name: 'casino-dfh123',
    script: 'dist/index.js',
    cwd: './',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000,
      DATABASE_URL: 'postgresql://dfh123:Pg@123456@localhost:5432/dfh123',
      PGDATABASE: 'dfh123',
      PGHOST: 'localhost',
      PGPASSWORD: 'Pg@123456',
      PGPORT: '5432',
      PGUSER: 'dfh123',
      SESSION_SECRET: 'dfh123-casino-secret-key-2025-xyz789',
      GAME_CLIENT_ID: 'top0013-thb',
      GAME_CLIENT_SECRET: 'kekNW92EmWcobibglYnTMNEbm9B5vjde',
      GOLDENGGATEX_API_URL: 'https://dcyqv8f2id.com/api/v2'
    }
  }]
};