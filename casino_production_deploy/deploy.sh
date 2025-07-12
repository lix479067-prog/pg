#!/bin/bash
echo "=== 大富豪电子娱乐城 生产环境部署脚本 ==="

# 1. 检查Node.js
echo "检查Node.js..."
if ! command -v node &> /dev/null; then
    echo "安装Node.js 20..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi
echo "Node.js版本: $(node -v)"

# 2. 创建项目目录
PROJECT_DIR="/var/www/casino"
echo "创建项目目录: $PROJECT_DIR"
sudo mkdir -p $PROJECT_DIR
sudo chown -R $USER:$USER $PROJECT_DIR

# 3. 复制文件
echo "复制文件到项目目录..."
cp -r * $PROJECT_DIR/
cd $PROJECT_DIR

# 4. 配置环境变量
echo "配置环境变量..."
if [ -f ".env.production" ]; then
    cp .env.production .env
    echo "请检查 .env 文件中的数据库连接配置"
fi

# 5. 安装依赖
echo "安装依赖包..."
npm install

# 6. 数据库迁移
echo "准备数据库迁移..."
echo "数据库信息："
echo "  数据库名: casino_db"
echo "  用户名: casino_user"
echo "  密码: 123456"
echo ""
read -p "数据库已准备好？(y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    npm run db:push
fi

# 7. 安装PM2
echo "安装PM2进程管理器..."
sudo npm install -g pm2

# 8. 启动服务
echo "启动生产服务..."
pm2 start dist/production.js --name casino-app
pm2 save
sudo pm2 startup systemd -u $USER --hp /home/$USER

echo ""
echo "=== 部署完成 ==="
echo "服务运行在: http://localhost:5000"
echo "查看日志: pm2 logs casino-app"
echo "停止服务: pm2 stop casino-app"
echo "重启服务: pm2 restart casino-app"