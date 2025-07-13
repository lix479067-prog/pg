module.exports = {
  apps: [{
    name: 'casino-app',
    script: './dist/production.js',
    env: {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://casino_user:123456@localhost:5432/casino_db',
      PGDATABASE: 'casino_db',
      PGHOST: 'localhost',
      PGPASSWORD: '123456',
      PGPORT: '5432',
      PGUSER: 'casino_user',
      SESSION_SECRET: 'dfh123xyz_secret_key_2025',
      GAME_CLIENT_ID: 'top0013-thb',
      GAME_CLIENT_SECRET: 'kekNW92EmWcobibglYnTMNEbm9B5vjde',
      GOLDENGGATEX_API_URL: 'https://dcyqv8f2id.com/api/v2',
      PORT: '5000'
    }
  }]
}