#!/bin/bash
echo "=== 清理旧文件并部署新版本 ==="

# 1. 清理旧文件
echo "清理旧的部署文件..."
cd /root
rm -rf attached_assets client server shared
rm -f snap backup.sh casino_production_* components.json deploy.sh
rm -f development_validation_log.txt drizzle.config.ts init_database.sql
rm -f monitor.sh nginx.conf package.json postcss.config.js
rm -f README.md tailwind.config.ts tsconfig.json
echo "旧文件已清理"

# 2. 解压新的部署包
echo "解压新的部署包..."
tar -xzf casino_production_v2.tar.gz
cd casino_production_deploy

# 3. 创建项目目录
PROJECT_DIR="/var/www/casino"
echo "创建项目目录: $PROJECT_DIR"
sudo mkdir -p $PROJECT_DIR
sudo chown -R $USER:$USER $PROJECT_DIR

# 4. 复制文件到项目目录
echo "复制文件..."
cp -r * $PROJECT_DIR/
cd $PROJECT_DIR

# 5. 配置环境变量
echo "配置数据库连接..."
if [ -f ".env.production" ]; then
    sed -i 's/localhost/127.0.0.1/g' .env.production
    cp .env.production .env
fi

# 6. 安装依赖
echo "安装项目依赖..."
npm install

# 7. 数据库迁移
echo "执行数据库迁移..."
echo "使用已存在的数据库: casino_db (casino_user/123456)"
npm run db:push

# 8. 安装PM2（如果没有）
if ! command -v pm2 &> /dev/null; then
    echo "安装PM2..."
    sudo npm install -g pm2
fi

# 9. 停止旧的服务（如果有）
pm2 delete casino-app 2>/dev/null || true

# 10. 启动新服务
echo "启动生产服务..."
pm2 start dist/production.js --name casino-app
pm2 save
sudo pm2 startup systemd -u $USER --hp /home/$USER

# 11. 清理临时文件
cd /root
rm -rf casino_production_deploy

echo ""
echo "=== 部署完成 ==="
echo "项目位置: $PROJECT_DIR"
echo "服务地址: http://你的服务器IP:5000"
echo ""
echo "常用命令："
echo "查看状态: pm2 status"
echo "查看日志: pm2 logs casino-app"
echo "重启服务: pm2 restart casino-app"
echo "停止服务: pm2 stop casino-app"