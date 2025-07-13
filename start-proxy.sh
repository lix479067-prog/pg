#!/bin/bash

# 游戏API凭据
export GAME_CLIENT_ID="ZJngX8vQlvxuQa4S"
export GAME_CLIENT_SECRET="Fk7g91cVs3Lm5yPx8hW4jZ6qRt2dN0aB"
export GOLDENGGATEX_API_URL="https://goldengateapis.com"
export PORT=5001

echo "Starting Game API Proxy Server..."
echo "Server IP: 134.122.207.42"
echo "Port: 5001"

# 进入代理目录
cd game-api-proxy

# 安装依赖（如果还没安装）
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# 使用PM2启动代理服务器
pm2 delete game-api-proxy 2>/dev/null
pm2 start proxy.js --name game-api-proxy
pm2 save

echo "Proxy server started!"
echo "Test URL: http://134.122.207.42:5001/health"
echo ""
echo "在Replit中使用："
echo "将 GOLDENGGATEX_API_URL 改为 http://134.122.207.42:5001"