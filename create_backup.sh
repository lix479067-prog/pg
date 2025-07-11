#!/bin/bash

echo "开始创建项目完整备份..."

# 创建备份目录
BACKUP_DIR="project_backup_$(date +%Y%m%d_%H%M%S)"
mkdir -p $BACKUP_DIR

# 复制源代码
echo "1. 复制源代码..."
cp -r client $BACKUP_DIR/
cp -r server $BACKUP_DIR/
cp -r shared $BACKUP_DIR/
cp -r attached_assets $BACKUP_DIR/
cp -r scripts $BACKUP_DIR/
cp -r migrations $BACKUP_DIR/

# 复制配置文件
echo "2. 复制配置文件..."
cp package.json $BACKUP_DIR/
cp package-lock.json $BACKUP_DIR/
cp tsconfig.json $BACKUP_DIR/
cp vite.config.ts $BACKUP_DIR/
cp drizzle.config.ts $BACKUP_DIR/
cp postcss.config.js $BACKUP_DIR/
cp tailwind.config.ts $BACKUP_DIR/
cp components.json $BACKUP_DIR/
cp .gitignore $BACKUP_DIR/
cp replit.md $BACKUP_DIR/

# 创建环境变量示例文件
echo "3. 创建环境变量文件..."
cat > $BACKUP_DIR/.env.production << EOL
# 数据库连接
DATABASE_URL=postgresql://username:password@localhost:5432/casino_db
PGDATABASE=casino_db
PGHOST=localhost
PGPASSWORD=your_password
PGPORT=5432
PGUSER=your_user

# 游戏API凭据
GAME_CLIENT_ID=your_client_id
GAME_CLIENT_SECRET=your_client_secret
GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2

# 会话密钥（请生成一个随机字符串）
SESSION_SECRET=your_random_session_secret

# 服务器配置
NODE_ENV=production
PORT=5000

# 域名配置（部署后填写）
REPLIT_DOMAINS=your-domain.com
EOL

# 导出数据库结构
echo "4. 导出数据库结构..."
mkdir -p $BACKUP_DIR/database
cat > $BACKUP_DIR/database/schema.sql << 'EOL'
-- 创建数据库
CREATE DATABASE IF NOT EXISTS casino_db;

-- 使用数据库
\c casino_db;

-- 数据库结构会在运行 npm run db:push 时自动创建
-- 这里只是提供结构参考
EOL

# 创建部署脚本
echo "5. 创建部署脚本..."
cat > $BACKUP_DIR/deploy.sh << 'EOL'
#!/bin/bash

echo "开始部署项目..."

# 安装依赖
echo "安装项目依赖..."
npm install

# 构建项目
echo "构建项目..."
npm run build

# 推送数据库结构
echo "创建数据库表..."
npm run db:push

# 启动项目
echo "启动项目..."
npm start
EOL
chmod +x $BACKUP_DIR/deploy.sh

# 创建PM2配置文件
cat > $BACKUP_DIR/ecosystem.config.js << 'EOL'
module.exports = {
  apps: [{
    name: 'casino-platform',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
}
EOL

# 创建部署说明文档
cat > $BACKUP_DIR/部署说明.md << 'EOL'
# 游戏平台部署说明

## 服务器要求
- Node.js 18+ 
- PostgreSQL 14+
- 至少2GB内存
- Ubuntu 20.04+ 或 CentOS 7+

## 宝塔面板部署步骤

### 1. 安装宝塔面板
```bash
# Ubuntu/Debian
wget -O install.sh https://download.bt.cn/install/install-ubuntu_6.0.sh && sudo bash install.sh ed8484bec

# CentOS
wget -O install.sh https://download.bt.cn/install/install_6.0.sh && sh install.sh ed8484bec
```

### 2. 在宝塔面板中安装软件
- 进入宝塔面板 → 软件商店
- 安装 Nginx
- 安装 PostgreSQL 14+
- 安装 PM2管理器
- 安装 Node.js版本管理器，选择Node.js 18+

### 3. 创建网站
- 网站 → 添加站点
- 域名：填写您的域名
- 根目录：选择 /www/wwwroot/casino-platform
- PHP版本：纯静态
- 创建数据库：选择PostgreSQL，记住数据库名和密码

### 4. 上传项目文件
- 将备份文件上传到 /www/wwwroot/casino-platform
- 解压文件

### 5. 配置环境变量
- 复制 .env.production 为 .env
- 修改数据库连接信息
- 填写游戏API凭据
- 生成SESSION_SECRET（可使用：openssl rand -hex 32）

### 6. 安装依赖并构建
```bash
cd /www/wwwroot/casino-platform
npm install
npm run build
npm run db:push
```

### 7. 配置PM2
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 8. 配置Nginx反向代理
在宝塔面板中，选择您的网站 → 配置文件，添加：

```nginx
location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

### 9. 配置SSL证书
- 在宝塔面板中申请Let's Encrypt免费证书
- 强制HTTPS

### 10. 配置防火墙
- 确保开放80、443端口
- PostgreSQL端口（5432）仅本地访问

## 维护命令
- 查看日志：`pm2 logs casino-platform`
- 重启应用：`pm2 restart casino-platform`
- 更新代码后：`npm run build && pm2 restart casino-platform`

## 默认管理员账号
- 用户名：admin
- 密码：123456

## 注意事项
1. 部署后立即修改管理员密码
2. 确保服务器IP已添加到游戏API白名单
3. 定期备份数据库
4. 监控服务器资源使用情况
EOL

# 压缩文件
echo "6. 压缩备份文件..."
zip -r "${BACKUP_DIR}.zip" $BACKUP_DIR

# 清理临时目录
rm -rf $BACKUP_DIR

echo "备份完成！文件名：${BACKUP_DIR}.zip"
echo "文件大小：$(du -h ${BACKUP_DIR}.zip | cut -f1)"