module.exports = {
  apps: [{
    name: 'casino',
    script: './server/index.js',
    cwd: 'D:/wwwroot/dfh123.xyz',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000,
      DATABASE_URL: 'postgresql://postgres:Pg@123456@localhost:5432/casino_db',
      PGDATABASE: 'casino_db',
      PGHOST: 'localhost',
      PGPASSWORD: 'Pg@123456',
      PGPORT: '5432',
      PGUSER: 'postgres',
      SESSION_SECRET: 'dfh123xyz_secret_key_2025',
      GAME_CLIENT_ID: 'top0013-thb',
      GAME_CLIENT_SECRET: 'kekNW92EmWcobibglYnTMNEbm9B5vjde',
      GOLDENGGATEX_API_URL: 'https://dcyqv8f2id.com/api/v2'
    }
  }]
};