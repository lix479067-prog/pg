#!/bin/bash

echo "=== 大富豪电子娱乐城 Ubuntu 一键部署脚本 ==="

# 检查Node.js版本
if ! command -v node &> /dev/null; then
    echo "❌ 未找到Node.js，请先安装Node.js 18+"
    echo "Ubuntu安装命令：curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js版本过低，需要18+，当前版本：$(node -v)"
    exit 1
fi

# 检查PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "❌ 未找到PostgreSQL，请先安装PostgreSQL"
    echo "Ubuntu安装命令：sudo apt update && sudo apt install -y postgresql postgresql-contrib"
    exit 1
fi

echo "✅ 环境检查通过"

echo "📝 1. 配置环境变量..."
if [ ! -f .env ]; then
    echo "📋 复制环境变量配置文件..."
    cp .env.production .env
    echo "⚠️  请编辑 .env 文件，设置正确的数据库连接信息"
    echo "   nano .env"
    echo "   然后重新运行此脚本"
    exit 1
fi

echo "📦 2. 安装依赖..."
npm install

echo "🏗️  3. 构建项目..."
npm run build

echo "🗄️  4. 初始化数据库..."
# 检查数据库连接
source .env
psql "$DATABASE_URL" -c "SELECT 1;" > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "❌ 无法连接到数据库，请检查DATABASE_URL"
    echo "   当前配置：$DATABASE_URL"
    exit 1
fi

# 初始化数据库结构
echo "📊 创建数据库表..."
psql "$DATABASE_URL" -f init_database.sql

echo "🔄 5. 推送数据库模式..."
npm run db:push

echo "⚙️  6. 创建PM2配置..."
cat > ecosystem.config.js << 'PM2EOF'
module.exports = {
  apps: [{
    name: 'casino-platform',
    script: './dist/index.js',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    merge_logs: true
  }]
}
PM2EOF

echo "📁 7. 创建日志目录..."
mkdir -p logs

echo "🚀 8. 启动服务..."
if command -v pm2 &> /dev/null; then
    pm2 start ecosystem.config.js
    pm2 save
    pm2 startup
    echo "✅ 服务已启动！"
else
    echo "⚠️  PM2未安装，请安装PM2：npm install -g pm2"
    echo "   然后运行：pm2 start ecosystem.config.js"
    echo "   或者直接运行：npm start"
fi

echo ""
echo "🎉 部署完成！"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔑 默认账户信息："
echo "   管理员: admin / 123456"
echo "   测试用户: testuser / 123456"
echo "   代理账户: agent001 / 123456 (邀请码: EXBY9Q)"
echo ""
echo "🌐 访问地址："
echo "   网站首页: http://localhost:5000"
echo "   管理后台: http://localhost:5000/admin"
echo "   代理后台: http://localhost:5000/agent"
echo ""
echo "⚠️  重要提醒："
echo "   1. 立即修改所有默认密码"
echo "   2. 配置Nginx反向代理"
echo "   3. 申请SSL证书"
echo "   4. 联系游戏API服务商添加服务器IP到白名单"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
