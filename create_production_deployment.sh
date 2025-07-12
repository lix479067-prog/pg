#!/bin/bash

# 大富豪电子娱乐城 - 完整生产部署包创建脚本
# 包含所有文件、资源、配置和数据库

echo "=== 创建完整生产部署包 ==="

# 设置部署包名称和目录
DEPLOY_NAME="casino_production_$(date +%Y%m%d_%H%M%S)"
DEPLOY_DIR="$DEPLOY_NAME"

# 创建部署目录
mkdir -p "$DEPLOY_DIR"

echo "1. 复制核心项目文件..."
# 复制所有必要的项目文件
cp -r client "$DEPLOY_DIR/"
cp -r server "$DEPLOY_DIR/"
cp -r shared "$DEPLOY_DIR/"
cp -r attached_assets "$DEPLOY_DIR/"

# 复制配置文件
cp package.json "$DEPLOY_DIR/"
cp tsconfig.json "$DEPLOY_DIR/"
cp vite.config.ts "$DEPLOY_DIR/"
cp drizzle.config.ts "$DEPLOY_DIR/"
cp tailwind.config.ts "$DEPLOY_DIR/"
cp postcss.config.js "$DEPLOY_DIR/"
cp components.json "$DEPLOY_DIR/"

echo "2. 创建生产环境配置..."
# 创建生产环境配置
cat > "$DEPLOY_DIR/.env.production" << 'EOF'
# 生产环境配置 - 请根据实际情况修改
DATABASE_URL=postgresql://username:password@localhost:5432/casino_db
PGDATABASE=casino_db
PGHOST=localhost
PGPASSWORD=your_password
PGPORT=5432
PGUSER=your_username

# 会话密钥 - 请更换为随机字符串
SESSION_SECRET=your_super_secret_key_change_this_in_production

# 游戏API配置
GAME_CLIENT_ID=top0013-thb
GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2

# 生产环境设置
NODE_ENV=production
PORT=5000

# 域名配置（替换为你的域名）
DOMAIN=yourdomain.com
EOF

echo "3. 创建数据库初始化脚本..."
# 创建数据库初始化脚本
cat > "$DEPLOY_DIR/init_database.sql" << 'EOF'
-- 大富豪电子娱乐城数据库初始化脚本
-- 创建数据库（如果不存在）
-- CREATE DATABASE casino_db;

-- 删除所有现有表（谨慎使用）
-- DROP TABLE IF EXISTS withdrawal_records CASCADE;
-- DROP TABLE IF EXISTS recharge_records CASCADE;
-- DROP TABLE IF EXISTS user_sessions CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;
-- DROP TABLE IF EXISTS agents CASCADE;
-- DROP TABLE IF EXISTS sessions CASCADE;
-- DROP TABLE IF EXISTS customer_service_settings CASCADE;
-- DROP TABLE IF EXISTS activity_settings CASCADE;
-- DROP TABLE IF EXISTS recharge_settings CASCADE;
-- DROP TABLE IF EXISTS user_game_mapping CASCADE;

-- 会话表
CREATE TABLE IF NOT EXISTS sessions (
    sid VARCHAR PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS IDX_session_expire ON sessions(expire);

-- 代理表
CREATE TABLE IF NOT EXISTS agents (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    invite_code VARCHAR(10) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    balance DECIMAL(10,2) DEFAULT 0.00,
    agent_id INTEGER REFERENCES agents(id),
    invite_code VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户会话表
CREATE TABLE IF NOT EXISTS user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值记录表
CREATE TABLE IF NOT EXISTS recharge_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    original_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_hash TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    order_id VARCHAR(100) UNIQUE
);

-- 提现记录表
CREATE TABLE IF NOT EXISTS withdrawal_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    withdrawal_method VARCHAR(20) NOT NULL DEFAULT 'TRC20',
    trc20_address TEXT,
    bank_card_number TEXT,
    bank_account_name TEXT,
    bank_name TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP,
    order_id VARCHAR(100) UNIQUE
);

-- 客服设置表
CREATE TABLE IF NOT EXISTS customer_service_settings (
    id SERIAL PRIMARY KEY,
    online_service_link TEXT DEFAULT '',
    online_service_content TEXT DEFAULT '点击联系在线客服',
    telegram_link TEXT DEFAULT '',
    telegram_content TEXT DEFAULT '点击联系Telegram客服',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 活动设置表
CREATE TABLE IF NOT EXISTS activity_settings (
    id SERIAL PRIMARY KEY,
    is_enabled BOOLEAN DEFAULT false,
    title TEXT DEFAULT '精彩活动',
    description TEXT DEFAULT '更多精彩活动，敬请期待！',
    button_text TEXT DEFAULT '立即参与',
    image_url_1 TEXT DEFAULT '',
    image_url_2 TEXT DEFAULT '',
    image_url_3 TEXT DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值设置表
CREATE TABLE IF NOT EXISTS recharge_settings (
    id SERIAL PRIMARY KEY,
    is_recharge_enabled BOOLEAN DEFAULT true,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户游戏映射表
CREATE TABLE IF NOT EXISTS user_game_mapping (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    username TEXT NOT NULL,
    game_user_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认数据
INSERT INTO customer_service_settings (id, online_service_link, online_service_content, telegram_link, telegram_content) 
VALUES (1, '', '点击联系在线客服', '', '点击联系Telegram客服')
ON CONFLICT (id) DO NOTHING;

INSERT INTO activity_settings (id, is_enabled, title, description, button_text) 
VALUES (1, false, '精彩活动', '更多精彩活动，敬请期待！', '立即参与')
ON CONFLICT (id) DO NOTHING;

INSERT INTO recharge_settings (id, is_recharge_enabled) 
VALUES (1, true)
ON CONFLICT (id) DO NOTHING;

-- 创建默认管理员账户 (admin/123456)
-- 密码哈希: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
INSERT INTO users (username, password, balance) 
VALUES ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00)
ON CONFLICT (username) DO NOTHING;

-- 创建默认代理账户 (agent001/123456)
-- 邀请码: EXBY9Q
INSERT INTO agents (username, password, invite_code, status) 
VALUES ('agent001', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'EXBY9Q', 'active')
ON CONFLICT (username) DO NOTHING;

-- 创建测试用户 (testuser/123456)
INSERT INTO users (username, password, balance) 
VALUES ('testuser', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 100.00)
ON CONFLICT (username) DO NOTHING;

COMMIT;
EOF

echo "4. 创建部署脚本..."
# 创建Ubuntu部署脚本
cat > "$DEPLOY_DIR/deploy_ubuntu.sh" << 'EOF'
#!/bin/bash

echo "=== 大富豪电子娱乐城 Ubuntu 部署脚本 ==="

# 检查Node.js版本
if ! command -v node &> /dev/null; then
    echo "错误：未找到Node.js，请先安装Node.js 18+"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "错误：Node.js版本过低，需要18+，当前版本：$(node -v)"
    exit 1
fi

# 检查PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "错误：未找到PostgreSQL，请先安装PostgreSQL"
    exit 1
fi

echo "1. 配置环境变量..."
if [ ! -f .env ]; then
    echo "复制环境变量配置文件..."
    cp .env.production .env
    echo "请编辑 .env 文件，设置正确的数据库连接信息"
    echo "然后重新运行此脚本"
    exit 1
fi

echo "2. 安装依赖..."
npm install

echo "3. 构建项目..."
npm run build

echo "4. 初始化数据库..."
# 检查数据库连接
source .env
psql "$DATABASE_URL" -c "SELECT 1;" > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "错误：无法连接到数据库，请检查DATABASE_URL"
    exit 1
fi

# 初始化数据库结构
psql "$DATABASE_URL" -f init_database.sql

echo "5. 推送数据库模式..."
npm run db:push

echo "6. 创建PM2配置..."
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

echo "7. 创建日志目录..."
mkdir -p logs

echo "8. 启动服务..."
if command -v pm2 &> /dev/null; then
    pm2 start ecosystem.config.js
    pm2 save
    pm2 startup
    echo "服务已启动！"
else
    echo "PM2未安装，请安装PM2：npm install -g pm2"
    echo "然后运行：pm2 start ecosystem.config.js"
fi

echo ""
echo "部署完成！"
echo "管理员账户: admin / 123456"
echo "测试用户: testuser / 123456"
echo "代理账户: agent001 / 123456 (邀请码: EXBY9Q)"
echo "访问地址: http://localhost:5000"
echo "管理后台: http://localhost:5000/admin"
EOF

chmod +x "$DEPLOY_DIR/deploy_ubuntu.sh"

echo "5. 创建Windows部署脚本..."
# 创建Windows部署脚本
cat > "$DEPLOY_DIR/deploy_windows.bat" << 'EOF'
@echo off
echo === 大富豪电子娱乐城 Windows 部署脚本 ===

:: 检查Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误：未找到Node.js，请先安装Node.js 18+
    pause
    exit /b 1
)

:: 检查PostgreSQL
psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误：未找到PostgreSQL，请先安装PostgreSQL
    pause
    exit /b 1
)

echo 1. 配置环境变量...
if not exist .env (
    echo 复制环境变量配置文件...
    copy .env.production .env
    echo 请编辑 .env 文件，设置正确的数据库连接信息
    echo 然后重新运行此脚本
    pause
    exit /b 1
)

echo 2. 安装依赖...
npm install

echo 3. 构建项目...
npm run build

echo 4. 初始化数据库...
psql -f init_database.sql

echo 5. 推送数据库模式...
npm run db:push

echo 6. 启动服务...
echo 服务将在 http://localhost:5000 启动
npm start

pause
EOF

echo "6. 创建宝塔面板配置..."
# 创建宝塔面板配置指南
cat > "$DEPLOY_DIR/宝塔面板配置指南.md" << 'EOF'
# 宝塔面板部署指南

## 1. 环境准备

### 安装宝塔面板
```bash
# Ubuntu/Debian
wget -O install.sh https://download.bt.cn/install/install-ubuntu_6.0.sh && sudo bash install.sh

# CentOS
wget -O install.sh https://download.bt.cn/install/install_6.0.sh && sh install.sh
```

### 安装软件
在宝塔面板中安装：
- Node.js 18+ (通过Node.js版本管理器)
- PostgreSQL 14+
- Nginx
- PM2管理器

## 2. 创建站点

1. 点击【网站】→【添加站点】
2. 域名：填写你的域名
3. 根目录：选择 `/www/wwwroot/casino-platform`
4. PHP版本：纯静态
5. 创建数据库：PostgreSQL

## 3. 上传文件

将部署包上传到 `/www/wwwroot/casino-platform` 目录

## 4. 配置环境变量

编辑 `.env` 文件，修改以下内容：
```
DATABASE_URL=postgresql://数据库用户名:数据库密码@localhost:5432/数据库名
DOMAIN=你的域名
```

## 5. 部署

在网站目录中运行：
```bash
chmod +x deploy_ubuntu.sh
./deploy_ubuntu.sh
```

## 6. 配置Nginx反向代理

在宝塔面板中：
1. 选择你的网站
2. 点击【设置】→【反向代理】
3. 添加反向代理：
   - 代理名称：nodejs
   - 目标URL：http://127.0.0.1:5000
   - 发送域名：$host

## 7. 配置SSL证书

在宝塔面板中：
1. 选择你的网站
2. 点击【设置】→【SSL】
3. 申请Let's Encrypt免费证书

## 8. 启动服务

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 默认账户信息
- 管理员：admin / 123456
- 测试用户：testuser / 123456
- 代理账户：agent001 / 123456 (邀请码: EXBY9Q)
EOF

echo "7. 创建游戏API配置说明..."
cat > "$DEPLOY_DIR/游戏API配置说明.md" << 'EOF'
# 游戏API配置说明

## 当前配置
- 游戏API地址：https://dcyqv8f2id.com/api/v2
- 客户端ID：top0013-thb
- 客户端密钥：kekNW92EmWcobibglYnTMNEbm9B5vjde

## 重要事项

### 1. IP白名单设置
部署到生产服务器后，需要联系游戏API提供商，将服务器IP添加到白名单中。

### 2. 获取服务器IP
```bash
# 获取服务器外网IP
curl ifconfig.me
```

### 3. 联系游戏API服务商
将获取的服务器IP发送给游戏API服务商，请求添加到白名单。

### 4. 测试API连接
部署完成后，可以通过以下方式测试API连接：
```bash
# 在服务器上测试
curl -X POST https://dcyqv8f2id.com/api/v2/auth/token \
  -H "Content-Type: application/json" \
  -d '{"clientId":"top0013-thb","clientSecret":"kekNW92EmWcobibglYnTMNEbm9B5vjde"}'
```

### 5. 常见问题
- 如果返回401错误，说明IP未加入白名单
- 如果返回403错误，说明认证信息错误
- 如果返回超时，说明网络连接有问题

## 备用API地址
如果主API地址不可用，可以尝试：
- https://api.goldenggatex.com/api/v2
- https://backup.goldenggatex.com/api/v2

记得同时更新 `.env` 文件中的 `GOLDENGGATEX_API_URL` 配置。
EOF

echo "8. 创建部署检查清单..."
cat > "$DEPLOY_DIR/部署检查清单.md" << 'EOF'
# 部署检查清单

## 部署前检查
- [ ] 服务器已安装Node.js 18+
- [ ] 服务器已安装PostgreSQL 14+
- [ ] 域名已解析到服务器IP
- [ ] SSL证书已配置（生产环境必需）
- [ ] 防火墙已开放5000端口

## 配置检查
- [ ] `.env` 文件已配置正确的数据库连接
- [ ] `SESSION_SECRET` 已设置为随机字符串
- [ ] `DOMAIN` 已设置为正确的域名
- [ ] 游戏API配置已确认

## 部署步骤
- [ ] 上传文件到服务器
- [ ] 运行 `deploy_ubuntu.sh` 或 `deploy_windows.bat`
- [ ] 检查数据库是否正常初始化
- [ ] 检查服务是否正常启动
- [ ] 配置Nginx反向代理

## 功能测试
- [ ] 网站可以正常访问
- [ ] 用户注册/登录功能正常
- [ ] 管理员后台可以访问 (http://域名/admin)
- [ ] 代理系统功能正常
- [ ] 充值/提现功能正常
- [ ] 游戏列表可以正常显示

## 游戏API测试
- [ ] 服务器IP已添加到API白名单
- [ ] 游戏Token可以正常获取
- [ ] 游戏用户可以正常创建
- [ ] 游戏余额可以正常查询
- [ ] 游戏URL可以正常生成

## 生产环境检查
- [ ] 日志文件正常生成
- [ ] PM2进程守护正常运行
- [ ] 数据库备份策略已配置
- [ ] 监控系统已配置
- [ ] 错误报警已配置

## 默认账户
- 管理员：admin / 123456
- 测试用户：testuser / 123456  
- 代理账户：agent001 / 123456 (邀请码: EXBY9Q)

## 重要提醒
1. 部署完成后，立即修改所有默认密码
2. 定期备份数据库
3. 监控服务器资源使用情况
4. 定期更新SSL证书
5. 关注游戏API服务状态
EOF

echo "9. 创建Nginx配置..."
cat > "$DEPLOY_DIR/nginx.conf" << 'EOF'
# Nginx配置文件示例
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # 重定向到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL证书配置
    ssl_certificate /path/to/your/cert.pem;
    ssl_certificate_key /path/to/your/private.key;
    
    # SSL配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    
    # 安全头
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    
    # 代理到Node.js应用
    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }
    
    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://127.0.0.1:5000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # 游戏资源文件
    location /attached_assets/ {
        proxy_pass http://127.0.0.1:5000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

echo "10. 创建系统服务配置..."
cat > "$DEPLOY_DIR/casino-platform.service" << 'EOF'
[Unit]
Description=Casino Platform Node.js App
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/www/wwwroot/casino-platform
Environment=NODE_ENV=production
Environment=PORT=5000
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=casino-platform

[Install]
WantedBy=multi-user.target
EOF

echo "11. 创建备份脚本..."
cat > "$DEPLOY_DIR/backup.sh" << 'EOF'
#!/bin/bash

# 数据库备份脚本
BACKUP_DIR="/var/backups/casino-platform"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 备份数据库
pg_dump "$DATABASE_URL" > "$BACKUP_DIR/database_backup_$DATE.sql"

# 备份应用文件
tar -czf "$BACKUP_DIR/app_backup_$DATE.tar.gz" \
    --exclude=node_modules \
    --exclude=logs \
    --exclude=.git \
    /www/wwwroot/casino-platform/

# 清理30天前的备份
find "$BACKUP_DIR" -name "*.sql" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete

echo "备份完成: $DATE"
EOF

chmod +x "$DEPLOY_DIR/backup.sh"

echo "12. 创建监控脚本..."
cat > "$DEPLOY_DIR/monitor.sh" << 'EOF'
#!/bin/bash

# 应用监控脚本
APP_NAME="casino-platform"
APP_PORT=5000

# 检查应用是否运行
if ! pm2 show "$APP_NAME" > /dev/null 2>&1; then
    echo "$(date): 应用未运行，正在重启..." >> /var/log/casino-monitor.log
    pm2 start ecosystem.config.js
    pm2 save
fi

# 检查端口是否可访问
if ! nc -z localhost "$APP_PORT" > /dev/null 2>&1; then
    echo "$(date): 端口$APP_PORT不可访问，正在重启应用..." >> /var/log/casino-monitor.log
    pm2 restart "$APP_NAME"
fi

# 检查数据库连接
if ! pg_isready -q; then
    echo "$(date): 数据库连接失败" >> /var/log/casino-monitor.log
fi

echo "$(date): 应用监控检查完成" >> /var/log/casino-monitor.log
EOF

chmod +x "$DEPLOY_DIR/monitor.sh"

echo "13. 创建README..."
cat > "$DEPLOY_DIR/README.md" << 'EOF'
# 大富豪电子娱乐城 - 生产部署包

## 包含内容
- 完整的项目源代码
- 所有图片资源文件
- 数据库初始化脚本
- 生产环境配置文件
- 部署自动化脚本
- 详细的部署文档

## 快速部署

### Ubuntu/Debian系统
```bash
# 1. 解压文件
unzip casino_production_*.zip
cd casino_production_*

# 2. 配置环境变量
cp .env.production .env
nano .env  # 编辑数据库连接信息

# 3. 运行部署脚本
chmod +x deploy_ubuntu.sh
./deploy_ubuntu.sh
```

### Windows系统
```batch
# 1. 解压文件到目标目录
# 2. 复制 .env.production 为 .env
# 3. 编辑 .env 文件，设置数据库连接
# 4. 运行 deploy_windows.bat
```

## 默认账户
- **管理员**: admin / 123456
- **测试用户**: testuser / 123456
- **代理账户**: agent001 / 123456 (邀请码: EXBY9Q)

## 重要提醒
1. 部署前请先配置 `.env` 文件中的数据库连接信息
2. 确保服务器IP已添加到游戏API白名单
3. 部署完成后立即修改所有默认密码
4. 配置SSL证书以确保安全访问

## 文档说明
- `宝塔面板配置指南.md` - 宝塔面板详细配置步骤
- `游戏API配置说明.md` - 游戏API配置和IP白名单说明
- `部署检查清单.md` - 完整的部署检查列表
- `backup.sh` - 数据库和应用备份脚本
- `monitor.sh` - 应用监控脚本

## 技术支持
如遇到部署问题，请检查：
1. Node.js版本是否为18+
2. PostgreSQL是否正常运行
3. 数据库连接信息是否正确
4. 防火墙是否开放5000端口
5. 游戏API服务是否可访问

## 更新日志
- 包含最新的代理系统和财务管理功能
- 完整的用户认证和会话管理
- 优化的数据库连接池配置
- 完善的错误处理和日志记录
EOF

echo "14. 打包文件..."
# 创建压缩包
tar -czf "${DEPLOY_NAME}.tar.gz" "$DEPLOY_DIR"
zip -r "${DEPLOY_NAME}.zip" "$DEPLOY_DIR"

echo ""
echo "=== 部署包创建完成 ==="
echo "文件夹: $DEPLOY_DIR"
echo "压缩包: ${DEPLOY_NAME}.tar.gz"
echo "压缩包: ${DEPLOY_NAME}.zip"
echo ""
echo "部署包包含:"
echo "- 完整项目源代码"
echo "- 所有图片资源 ($(ls attached_assets | wc -l) 个文件)"
echo "- 数据库初始化脚本"
echo "- 生产环境配置模板"
echo "- 自动化部署脚本"
echo "- 详细部署文档"
echo ""
echo "请选择 .tar.gz 或 .zip 格式上传到服务器！"
EOF

chmod +x create_production_deployment.sh