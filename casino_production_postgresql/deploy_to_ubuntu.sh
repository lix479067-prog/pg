#!/bin/bash

echo "=== PostgreSQL版本部署脚本 ==="
echo "此版本使用标准PostgreSQL驱动，不是Neon"

# 检查是否在Ubuntu服务器上
if [ ! -f /etc/os-release ]; then
    echo "请在Ubuntu服务器上运行此脚本"
    exit 1
fi

# 设置部署目录
DEPLOY_DIR="/root/casino_app"
BACKUP_DIR="/root/casino_backup_$(date +%Y%m%d_%H%M%S)"

# 创建备份
if [ -d "$DEPLOY_DIR" ]; then
    echo "备份现有安装到 $BACKUP_DIR"
    mv "$DEPLOY_DIR" "$BACKUP_DIR"
fi

# 创建新的部署目录
mkdir -p "$DEPLOY_DIR"

# 复制文件
echo "复制文件到 $DEPLOY_DIR"
cp -r * "$DEPLOY_DIR/"

# 创建环境变量文件
cat > "$DEPLOY_DIR/.env" << 'EOF'
NODE_ENV=production
DATABASE_URL=postgresql://casino_user:123456@localhost:5432/casino_db
PGDATABASE=casino_db
PGHOST=localhost
PGPASSWORD=123456
PGPORT=5432
PGUSER=casino_user
SESSION_SECRET=dfh123xyz_secret_key_2025
GAME_CLIENT_ID=top0013-thb
GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2
PORT=5000
REPLIT_DEV_DOMAIN=http://134.122.207.42:5000
EOF

# 创建启动脚本
cat > "$DEPLOY_DIR/start.sh" << 'EOF'
#!/bin/bash
cd "$(dirname "$0")"
source .env
export $(cut -d= -f1 .env)
exec node dist/production.js
EOF

chmod +x "$DEPLOY_DIR/start.sh"

# 创建PM2配置
cat > "$DEPLOY_DIR/ecosystem.config.js" << 'EOF'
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
      PORT: '5000',
      REPLIT_DEV_DOMAIN: 'http://134.122.207.42:5000'
    },
    error_file: './logs/error.log',
    out_file: './logs/output.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    instances: 1,
    exec_mode: 'fork'
  }]
};
EOF

# 创建日志目录
mkdir -p "$DEPLOY_DIR/logs"

# 安装依赖
echo ""
echo "=== 安装依赖包 ==="
cd "$DEPLOY_DIR"
npm install --production
echo "依赖安装完成"

echo ""
echo "=== 部署完成 ==="
echo "部署位置: $DEPLOY_DIR"
echo ""
echo "启动应用:"
echo "  cd $DEPLOY_DIR"
echo "  pm2 start ecosystem.config.js"
echo ""
echo "查看状态:"
echo "  pm2 list"
echo "  pm2 logs casino-app"
echo ""
echo "测试访问:"
echo "  curl http://localhost:5000"