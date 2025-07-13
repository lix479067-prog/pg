#!/bin/bash

# 生产环境部署脚本 - 纯净版本
SERVER_IP="134.122.207.42"
SERVER_USER="root"
APP_DIR="/root/casino_clean"

echo "===== 大富豪电子娱乐城 - 纯净生产环境部署 ====="

# 创建部署包
echo "创建部署包..."
cd ..
tar -czf casino_production_clean.tar.gz casino_production_clean/

# 上传到服务器
echo "上传文件到服务器..."
scp casino_production_clean.tar.gz $SERVER_USER@$SERVER_IP:/tmp/

# 在服务器上执行部署
echo "在服务器上部署..."
ssh $SERVER_USER@$SERVER_IP << 'EOF'
# 停止旧服务
pm2 stop casino-app
pm2 delete casino-app

# 清理并创建新目录
rm -rf /root/casino_clean
mkdir -p /root/casino_clean

# 解压文件
cd /tmp
tar -xzf casino_production_clean.tar.gz
mv casino_production_clean/* /root/casino_clean/

# 进入应用目录
cd /root/casino_clean

# 安装依赖（仅生产依赖）
npm install --production

# 赋予启动脚本执行权限
chmod +x start-production.sh

# 使用PM2启动应用
pm2 start start-production.sh --name casino-app

# 保存PM2配置
pm2 save

# 查看状态
pm2 list
pm2 logs casino-app --lines 10

echo "部署完成！"
echo "访问地址: http://134.122.207.42:5000"
EOF