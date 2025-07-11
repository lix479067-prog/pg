#!/bin/bash

echo "开始创建项目完整备份（宝塔部署版）..."

# 创建备份目录
BACKUP_DIR="casino_platform_deploy"
rm -rf $BACKUP_DIR
mkdir -p $BACKUP_DIR

# 复制所有源代码和配置
echo "1. 复制项目文件..."
# 源代码目录
cp -r client $BACKUP_DIR/
cp -r server $BACKUP_DIR/
cp -r shared $BACKUP_DIR/
cp -r attached_assets $BACKUP_DIR/

# 配置文件
cp package.json $BACKUP_DIR/
cp package-lock.json $BACKUP_DIR/
cp tsconfig.json $BACKUP_DIR/
cp vite.config.ts $BACKUP_DIR/
cp drizzle.config.ts $BACKUP_DIR/
cp postcss.config.js $BACKUP_DIR/
cp tailwind.config.ts $BACKUP_DIR/
cp components.json $BACKUP_DIR/
cp .gitignore $BACKUP_DIR/

# 创建环境变量模板
echo "2. 创建环境变量配置..."
cat > $BACKUP_DIR/.env.example << 'EOL'
# 数据库配置（请根据宝塔创建的数据库信息填写）
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/casino_db
PGDATABASE=casino_db
PGHOST=localhost
PGPASSWORD=your_password
PGPORT=5432
PGUSER=postgres

# 游戏API配置（必填）
GAME_CLIENT_ID=top0013-thb
GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2

# 会话密钥（必须修改为随机字符串）
SESSION_SECRET=your_random_session_secret_change_this

# 服务器配置
NODE_ENV=production
PORT=5000

# 域名配置（部署后填写您的域名）
REPLIT_DOMAINS=your-domain.com
EOL

# 创建数据库初始化SQL
echo "3. 创建数据库脚本..."
mkdir -p $BACKUP_DIR/database
cat > $BACKUP_DIR/database/init.sql << 'EOL'
-- 创建数据库（如果需要）
-- CREATE DATABASE casino_db;

-- 初始管理员账号会在首次运行时自动创建
-- 用户名：admin
-- 密码：123456

-- 初始代理账号示例（可选）
-- 用户名：agent001
-- 密码：123456
-- 邀请码：EXBY9Q
EOL

# 创建宝塔部署脚本
echo "4. 创建部署脚本..."
cat > $BACKUP_DIR/install.sh << 'EOL'
#!/bin/bash

echo "=== 游戏平台宝塔部署脚本 ==="
echo ""

# 检查Node.js版本
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "错误：需要Node.js 18或更高版本"
    echo "请在宝塔面板中安装Node.js 18+"
    exit 1
fi

# 检查是否存在.env文件
if [ ! -f .env ]; then
    echo "请先配置环境变量："
    echo "1. 复制 .env.example 为 .env"
    echo "2. 修改数据库连接信息"
    echo "3. 设置SESSION_SECRET为随机字符串"
    echo "4. 填写您的域名"
    exit 1
fi

echo "1. 安装依赖..."
npm install

echo "2. 构建前端..."
npm run build

echo "3. 初始化数据库..."
npm run db:push

echo "4. 创建PM2配置..."
cat > ecosystem.config.js << 'PM2'
module.exports = {
  apps: [{
    name: 'casino-platform',
    script: 'npm',
    args: 'start',
    cwd: __dirname,
    env: {
      NODE_ENV: 'production'
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    error_file: 'logs/error.log',
    out_file: 'logs/out.log',
    log_file: 'logs/combined.log',
    time: true
  }]
}
PM2

echo "5. 创建日志目录..."
mkdir -p logs

echo ""
echo "安装完成！请执行以下命令启动服务："
echo "pm2 start ecosystem.config.js"
echo "pm2 save"
echo "pm2 startup"
echo ""
echo "默认管理员账号："
echo "用户名：admin"
echo "密码：123456"
EOL
chmod +x $BACKUP_DIR/install.sh

# 创建详细的宝塔部署文档
echo "5. 创建部署文档..."
cat > $BACKUP_DIR/宝塔部署指南.md << 'EOL'
# 游戏平台宝塔面板部署指南

## 一、准备工作

### 1.1 服务器要求
- 操作系统：Ubuntu 20.04+ 或 CentOS 7+
- 内存：最少2GB，建议4GB
- CPU：最少2核
- 硬盘：最少20GB

### 1.2 安装宝塔面板
```bash
# Ubuntu/Debian系统
wget -O install.sh https://download.bt.cn/install/install-ubuntu_6.0.sh && sudo bash install.sh ed8484bec

# CentOS系统
wget -O install.sh https://download.bt.cn/install/install_6.0.sh && sh install.sh ed8484bec
```

## 二、宝塔面板配置

### 2.1 安装必要软件
登录宝塔面板后，在【软件商店】中安装：
1. **Nginx** - Web服务器
2. **PostgreSQL 14+** - 数据库
3. **PM2管理器** - Node.js进程管理
4. **Node.js版本管理器** - 选择v18或更高版本

### 2.2 创建网站
1. 点击【网站】→【添加站点】
2. 域名：填写您的域名（如：game.example.com）
3. 根目录：/www/wwwroot/casino-platform
4. PHP版本：选择【纯静态】
5. 创建数据库：选择PostgreSQL，记住数据库信息

### 2.3 创建数据库
1. 点击【数据库】→【添加数据库】
2. 数据库名：casino_db
3. 用户名：casino_user
4. 密码：设置强密码并记住

## 三、部署项目

### 3.1 上传项目文件
1. 将项目压缩包上传到 /www/wwwroot/ 目录
2. 解压到 casino-platform 文件夹

### 3.2 配置环境变量
```bash
cd /www/wwwroot/casino-platform
cp .env.example .env
```

编辑 .env 文件，修改以下配置：
```
# 数据库配置（使用宝塔创建的数据库信息）
DATABASE_URL=postgresql://casino_user:your_password@localhost:5432/casino_db
PGDATABASE=casino_db
PGHOST=localhost
PGPASSWORD=your_password
PGPORT=5432
PGUSER=casino_user

# 游戏API配置
GAME_CLIENT_ID=top0013-thb
GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde

# 生成随机SESSION_SECRET
SESSION_SECRET=$(openssl rand -hex 32)

# 填写您的域名
REPLIT_DOMAINS=game.example.com
```

### 3.3 安装部署
```bash
# 运行安装脚本
chmod +x install.sh
./install.sh
```

### 3.4 配置Nginx反向代理
在宝塔面板中：
1. 点击网站名称 → 【配置文件】
2. 在 server 块中添加：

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
    
    # WebSocket支持
    proxy_read_timeout 86400;
}

# 静态文件缓存
location ~* \.(jpg|jpeg|png|gif|ico|css|js|woff|woff2|ttf|svg|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 3.5 启动应用
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 四、配置SSL证书

1. 在宝塔面板中点击网站 → SSL
2. 申请Let's Encrypt免费证书
3. 开启强制HTTPS

## 五、安全配置

### 5.1 配置防火墙
在宝塔面板【安全】中：
- 放行端口：80, 443
- PostgreSQL端口5432仅允许本地访问

### 5.2 修改默认密码
首次登录后立即修改：
- 管理员密码
- 数据库密码

### 5.3 IP白名单
将服务器IP添加到游戏API白名单中

## 六、维护命令

```bash
# 查看应用状态
pm2 status

# 查看日志
pm2 logs casino-platform

# 重启应用
pm2 restart casino-platform

# 更新代码后重新构建
npm run build
pm2 restart casino-platform

# 数据库备份
pg_dump -U casino_user casino_db > backup_$(date +%Y%m%d).sql
```

## 七、常见问题

### Q1：502 Bad Gateway
检查PM2是否正常运行：`pm2 status`

### Q2：数据库连接失败
检查.env中的数据库配置是否正确

### Q3：游戏无法加载
检查服务器IP是否已添加到API白名单

## 八、性能优化

1. 开启Nginx Gzip压缩
2. 配置Redis缓存（可选）
3. 使用CDN加速静态资源
4. 定期清理日志文件

## 支持信息

如遇到问题，请检查：
- PM2日志：`pm2 logs`
- Nginx错误日志：`/www/wwwlogs/`
- 数据库连接状态
EOL

# 创建PM2配置
cat > $BACKUP_DIR/ecosystem.config.js << 'EOL'
module.exports = {
  apps: [{
    name: 'casino-platform',
    script: 'npm',
    args: 'start',
    cwd: __dirname,
    env: {
      NODE_ENV: 'production'
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    error_file: 'logs/error.log',
    out_file: 'logs/out.log',
    log_file: 'logs/combined.log',
    time: true
  }]
}
EOL

# 创建.gitignore（确保不包含敏感信息）
cat > $BACKUP_DIR/.gitignore << 'EOL'
node_modules/
.env
.env.local
dist/
build/
logs/
*.log
.DS_Store
EOL

# 使用tar创建压缩文件
echo "6. 创建压缩包..."
tar -czf "${BACKUP_DIR}.tar.gz" $BACKUP_DIR

# 清理临时目录
rm -rf $BACKUP_DIR

echo ""
echo "==================================="
echo "备份完成！"
echo "文件名：${BACKUP_DIR}.tar.gz"
echo "文件大小：$(du -h ${BACKUP_DIR}.tar.gz | cut -f1)"
echo ""
echo "部署步骤："
echo "1. 上传到宝塔面板"
echo "2. 解压文件"
echo "3. 按照《宝塔部署指南.md》操作"
echo "==================================="