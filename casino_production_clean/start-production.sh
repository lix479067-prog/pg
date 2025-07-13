#!/bin/bash
export NODE_ENV=production
export DATABASE_URL="postgresql://casino_user:123456@localhost:5432/casino_db"
export PGDATABASE="casino_db"
export PGHOST="localhost"
export PGPASSWORD="123456"
export PGPORT="5432"
export PGUSER="casino_user"
export SESSION_SECRET="dfh123xyz_secret_key_2025"
export GAME_CLIENT_ID="top0013-thb"
export GAME_CLIENT_SECRET="kekNW92EmWcobibglYnTMNEbm9B5vjde"
export GOLDENGGATEX_API_URL="https://dcyqv8f2id.com/api/v2"
export PORT="5000"
export REPLIT_DEV_DOMAIN="http://134.122.207.42:5000"

node dist/production-clean.js