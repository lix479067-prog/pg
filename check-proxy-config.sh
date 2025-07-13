#!/bin/bash
# 查看代理服务器的配置

echo "=== 检查代理服务器配置 ==="
echo "代理服务器在 Ubuntu 134.122.207.42:5000"
echo ""
echo "代理配置代码："
echo "const gameUrl = process.env.GOLDENGGATEX_API_URL || 'https://goldengateapis.com';"
echo ""
echo "说明："
echo "1. 如果设置了 GOLDENGGATEX_API_URL 环境变量，使用该值"
echo "2. 否则默认使用 https://goldengateapis.com"
echo ""
echo "您需要在Ubuntu服务器上检查："
echo "1. cd /path/to/game-api-proxy"
echo "2. cat .env 或 echo \$GOLDENGGATEX_API_URL"
echo "3. 查看实际的API端点配置"