#!/bin/bash

# 设置正确的环境变量
export DATABASE_URL=postgresql://casino_user:123456@localhost:5432/casino_db
export PGDATABASE=casino_db
export PGHOST=localhost
export PGPASSWORD=123456
export PGPORT=5432
export PGUSER=casino_user
export SESSION_SECRET=dfh123xyz_secret_key_2025
export GAME_CLIENT_ID=ZJngX8vQlvxuQa4S
export GAME_CLIENT_SECRET=Fk7g91cVs3Lm5yPx8hW4jZ6qRt2dN0aB
export GOLDENGGATEX_API_URL=http://134.122.207.42:5000
export NODE_ENV=development
export PORT=5000

echo "环境变量已设置："
echo "GAME_CLIENT_ID=$GAME_CLIENT_ID"
echo "GOLDENGGATEX_API_URL=$GOLDENGGATEX_API_URL"

# 启动应用
npm run dev