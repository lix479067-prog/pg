#!/bin/bash

# 大富豪电子娱乐城 - 精简生产部署包创建脚本
# 只包含实际使用的图片资源，专为Ubuntu 20.04 LTS设计

echo "=== 创建精简生产部署包 ==="

# 设置部署包名称和目录
DEPLOY_NAME="casino_production_clean_$(date +%Y%m%d_%H%M%S)"
DEPLOY_DIR="$DEPLOY_NAME"

# 创建部署目录
mkdir -p "$DEPLOY_DIR"

echo "1. 复制核心项目文件..."
# 复制所有必要的项目文件
cp -r client "$DEPLOY_DIR/"
cp -r server "$DEPLOY_DIR/"
cp -r shared "$DEPLOY_DIR/"

# 复制配置文件
cp package.json "$DEPLOY_DIR/"
cp tsconfig.json "$DEPLOY_DIR/"
cp vite.config.ts "$DEPLOY_DIR/"
cp drizzle.config.ts "$DEPLOY_DIR/"
cp tailwind.config.ts "$DEPLOY_DIR/"
cp postcss.config.js "$DEPLOY_DIR/"
cp components.json "$DEPLOY_DIR/"

echo "2. 创建精简的图片资源目录..."
# 创建attached_assets目录
mkdir -p "$DEPLOY_DIR/attached_assets"

# 只复制实际使用的图片资源
USED_IMAGES=(
    "5a7b52531cdf5b23c2a2f9f2af61c7967875680b5483c-E4E4yV_fw658webp_1752207744071.webp"
    "bg_compressed.jpg"
    "golden_button_compressed.png"
    "recharge_bg_correct.png"
    "82392f0cf5baf9187bb2409f36a8e13ea2af37083f22c-k3poD0_fw658webp_1751728495659.webp"
    "couple_bg_compressed.jpg"
    "service_bg_compressed.jpg"
)

for img in "${USED_IMAGES[@]}"; do
    if [ -f "attached_assets/$img" ]; then
        cp "attached_assets/$img" "$DEPLOY_DIR/attached_assets/"
        echo "   ✓ 复制: $img"
    else
        echo "   ⚠️ 未找到: $img"
    fi
done

echo "3. 创建生产环境配置..."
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

echo "4. 创建数据库初始化脚本..."
# 创建数据库初始化脚本
cat > "$DEPLOY_DIR/init_database.sql" << 'EOF'
-- 大富豪电子娱乐城数据库初始化脚本
-- 创建数据库（如果不存在）
-- CREATE DATABASE casino_db;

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
    payment_method VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- 提现记录表
CREATE TABLE IF NOT EXISTS withdrawal_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    withdrawal_method VARCHAR(20) DEFAULT 'TRC20',
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100),
    bank_account VARCHAR(200),
    bank_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- 客服设置表
CREATE TABLE IF NOT EXISTS customer_service_settings (
    id SERIAL PRIMARY KEY,
    online_service_url VARCHAR(500) DEFAULT '',
    telegram_url VARCHAR(500) DEFAULT '',
    service_content TEXT DEFAULT '点击联系客服',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 活动设置表
CREATE TABLE IF NOT EXISTS activity_settings (
    id SERIAL PRIMARY KEY,
    image1_url TEXT DEFAULT '',
    image2_url TEXT DEFAULT '',
    image3_url TEXT DEFAULT '',
    title TEXT DEFAULT '精彩活动',
    description TEXT DEFAULT '更多精彩活动，敬请期待！',
    button_text TEXT DEFAULT '立即参与',
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值设置表
CREATE TABLE IF NOT EXISTS recharge_settings (
    id SERIAL PRIMARY KEY,
    recharge_content TEXT DEFAULT '',
    trc20_address VARCHAR(100) DEFAULT '',
    is_recharge_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户游戏映射表
CREATE TABLE IF NOT EXISTS user_game_mapping (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    username VARCHAR(100) NOT NULL,
    game_user_code VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 游戏表
CREATE TABLE IF NOT EXISTS games (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    category TEXT NOT NULL,
    rtp DECIMAL(5,2) NOT NULL,
    min_bet DECIMAL(10,2) DEFAULT 1.00,
    max_bet DECIMAL(10,2) DEFAULT 100.00,
    is_active BOOLEAN DEFAULT true,
    image_url TEXT
);

-- 游戏设置表
CREATE TABLE IF NOT EXISTS game_settings (
    id SERIAL PRIMARY KEY,
    game_id INTEGER REFERENCES games(id) NOT NULL,
    setting TEXT NOT NULL,
    value TEXT NOT NULL
);

-- 游戏回合表
CREATE TABLE IF NOT EXISTS game_rounds (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    game_id INTEGER REFERENCES games(id) NOT NULL,
    bet_amount DECIMAL(10,2) NOT NULL,
    win_amount DECIMAL(10,2) DEFAULT 0.00,
    result TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 游戏交易表
CREATE TABLE IF NOT EXISTS game_transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    user_code VARCHAR(100) NOT NULL,
    vendor_code VARCHAR(100) NOT NULL,
    game_code VARCHAR(100) NOT NULL,
    game_name VARCHAR(200),
    history_id VARCHAR(100) NOT NULL,
    round_id VARCHAR(100) NOT NULL,
    game_type INTEGER NOT NULL,
    transaction_code VARCHAR(100) NOT NULL,
    is_finished BOOLEAN DEFAULT false,
    is_canceled BOOLEAN DEFAULT false,
    amount DECIMAL(10,2) NOT NULL,
    before_balance DECIMAL(10,2) NOT NULL,
    after_balance DECIMAL(10,2) NOT NULL,
    detail TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值订单表
CREATE TABLE IF NOT EXISTS pending_recharge_orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    original_amount DECIMAL(10,2) NOT NULL,
    final_amount DECIMAL(10,2) NOT NULL,
    trc20_address VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    transaction_hash VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    expired_at TIMESTAMP
);

-- 信用记录表
CREATE TABLE IF NOT EXISTS credit_history (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    type VARCHAR(50) NOT NULL,
    description TEXT,
    balance_before DECIMAL(10,2) NOT NULL,
    balance_after DECIMAL(10,2) NOT NULL,
    related_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认数据
INSERT INTO customer_service_settings (id, online_service_url, telegram_url, service_content) 
VALUES (1, '', '', '点击联系客服')
ON CONFLICT (id) DO NOTHING;

INSERT INTO activity_settings (id, is_active, title, description, button_text) 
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

echo "5. 创建Ubuntu部署脚本..."
# 创建Ubuntu部署脚本
cat > "$DEPLOY_DIR/deploy.sh" << 'EOF'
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
EOF

chmod +x "$DEPLOY_DIR/deploy.sh"

echo "6. 创建宝塔面板配置指南..."
cat > "$DEPLOY_DIR/宝塔面板配置.md" << 'EOF'
# 宝塔面板快速部署指南

## 1. 安装宝塔面板
```bash
# Ubuntu 20.04 LTS
wget -O install.sh https://download.bt.cn/install/install-ubuntu_6.0.sh && sudo bash install.sh
```

## 2. 安装必要软件
在宝塔面板中安装：
- **Node.js 18+** (通过Node.js版本管理器)
- **PostgreSQL 14+**
- **Nginx**
- **PM2管理器**

## 3. 创建站点
1. 网站 → 添加站点
2. 域名：填写你的域名
3. 根目录：`/www/wwwroot/casino-platform`
4. PHP版本：纯静态
5. 创建数据库：PostgreSQL，记录用户名和密码

## 4. 上传部署包
将zip文件上传到 `/www/wwwroot/casino-platform` 并解压

## 5. 配置环境变量
```bash
cd /www/wwwroot/casino-platform
cp .env.production .env
nano .env
```

修改数据库连接信息：
```
DATABASE_URL=postgresql://宝塔创建的用户名:密码@localhost:5432/数据库名
DOMAIN=你的域名
```

## 6. 执行部署
```bash
chmod +x deploy.sh
./deploy.sh
```

## 7. 配置Nginx反向代理
在宝塔面板中：
1. 选择你的网站 → 设置 → 反向代理
2. 添加反向代理：
   - 代理名称：nodejs
   - 目标URL：`http://127.0.0.1:5000`
   - 发送域名：`$host`

## 8. 配置SSL证书
1. 网站设置 → SSL → Let's Encrypt
2. 勾选域名，点击申请

## 9. 检查服务状态
```bash
pm2 status
pm2 logs casino-platform
```

## 常见问题
1. **数据库连接失败**：检查宝塔面板中PostgreSQL是否启动
2. **权限问题**：确保www-data用户有项目目录的读写权限
3. **端口冲突**：确保5000端口未被占用

## 游戏API配置
部署完成后，获取服务器IP：
```bash
curl ifconfig.me
```
将IP发送给游戏API服务商添加到白名单。
EOF

echo "7. 创建监控脚本..."
cat > "$DEPLOY_DIR/monitor.sh" << 'EOF'
#!/bin/bash

# 应用监控脚本
APP_NAME="casino-platform"
APP_PORT=5000
LOG_FILE="/var/log/casino-monitor.log"

# 检查应用是否运行
if ! pm2 show "$APP_NAME" > /dev/null 2>&1; then
    echo "$(date): 应用未运行，正在重启..." >> "$LOG_FILE"
    pm2 start ecosystem.config.js
    pm2 save
fi

# 检查端口是否可访问
if ! nc -z localhost "$APP_PORT" > /dev/null 2>&1; then
    echo "$(date): 端口${APP_PORT}不可访问，正在重启应用..." >> "$LOG_FILE"
    pm2 restart "$APP_NAME"
fi

# 检查数据库连接
if ! pg_isready -q; then
    echo "$(date): 数据库连接失败" >> "$LOG_FILE"
fi

# 检查磁盘空间
DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 80 ]; then
    echo "$(date): 磁盘空间不足，使用率: ${DISK_USAGE}%" >> "$LOG_FILE"
fi

# 检查内存使用
MEM_USAGE=$(free | grep Mem | awk '{printf "%.0f", $3/$2 * 100.0}')
if [ "$MEM_USAGE" -gt 80 ]; then
    echo "$(date): 内存使用率过高: ${MEM_USAGE}%" >> "$LOG_FILE"
fi

echo "$(date): 监控检查完成" >> "$LOG_FILE"
EOF

chmod +x "$DEPLOY_DIR/monitor.sh"

echo "8. 创建备份脚本..."
cat > "$DEPLOY_DIR/backup.sh" << 'EOF'
#!/bin/bash

# 数据库备份脚本
BACKUP_DIR="/var/backups/casino-platform"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 加载环境变量
source .env

# 备份数据库
echo "开始备份数据库..."
pg_dump "$DATABASE_URL" > "$BACKUP_DIR/database_backup_$DATE.sql"

# 备份应用文件
echo "开始备份应用文件..."
tar -czf "$BACKUP_DIR/app_backup_$DATE.tar.gz" \
    --exclude=node_modules \
    --exclude=logs \
    --exclude=.git \
    --exclude=dist \
    .

# 清理30天前的备份
find "$BACKUP_DIR" -name "*.sql" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete

echo "备份完成: $DATE"
echo "数据库备份: $BACKUP_DIR/database_backup_$DATE.sql"
echo "应用备份: $BACKUP_DIR/app_backup_$DATE.tar.gz"
EOF

chmod +x "$DEPLOY_DIR/backup.sh"

echo "9. 创建README..."
cat > "$DEPLOY_DIR/README.md" << 'EOF'
# 大富豪电子娱乐城 - 精简生产部署包

## 📦 包含内容
- ✅ 完整的项目源代码
- ✅ 7个核心图片资源（去除聊天截图）
- ✅ 完整数据库结构和默认数据
- ✅ 生产环境配置模板
- ✅ Ubuntu 20.04 LTS 一键部署脚本
- ✅ 宝塔面板配置指南
- ✅ 监控和备份脚本

## 🚀 快速部署

### 方法一：直接部署
```bash
# 1. 解压文件
unzip casino_production_clean_*.zip
cd casino_production_clean_*

# 2. 配置环境变量
cp .env.production .env
nano .env  # 编辑数据库连接信息

# 3. 一键部署
chmod +x deploy.sh
./deploy.sh
```

### 方法二：宝塔面板部署
参考 `宝塔面板配置.md` 详细步骤

## 🔑 默认账户
- **管理员**: admin / 123456
- **测试用户**: testuser / 123456
- **代理账户**: agent001 / 123456 (邀请码: EXBY9Q)

## 🖼️ 包含的图片资源
- 网站背景图片
- 按钮样式图片
- 充值页面背景
- 服务页面背景
- 熊猫图标
- 用户头像
- 活动图片

## ⚠️ 部署前准备
1. Ubuntu 20.04 LTS 服务器
2. Node.js 18+ 
3. PostgreSQL 14+
4. 域名解析到服务器
5. 开放5000端口

## 🎯 部署后配置
1. 修改所有默认密码
2. 配置Nginx反向代理
3. 申请SSL证书
4. 联系游戏API服务商添加服务器IP到白名单

## 📚 文档
- `宝塔面板配置.md` - 详细配置步骤
- `monitor.sh` - 应用监控脚本
- `backup.sh` - 数据库备份脚本

## 📞 技术支持
如遇问题，请检查：
- Node.js和PostgreSQL是否正确安装
- 数据库连接信息是否正确
- 防火墙是否开放5000端口
- 游戏API服务是否可访问
EOF

echo "10. 创建Nginx配置示例..."
cat > "$DEPLOY_DIR/nginx.conf" << 'EOF'
# Nginx配置示例
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    # SSL证书配置
    ssl_certificate /path/to/your/cert.pem;
    ssl_certificate_key /path/to/your/private.key;
    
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
    }
    
    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://127.0.0.1:5000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

echo "11. 打包文件..."
# 创建压缩包
zip -r "${DEPLOY_NAME}.zip" "$DEPLOY_DIR"

echo ""
echo "=== 精简部署包创建完成 ==="
echo "📂 文件夹: $DEPLOY_DIR"
echo "📦 压缩包: ${DEPLOY_NAME}.zip"
echo ""
echo "📊 部署包包含:"
echo "   - 完整项目源代码"
echo "   - $(ls $DEPLOY_DIR/attached_assets | wc -l) 个实际使用的图片资源"
echo "   - 数据库初始化脚本"
echo "   - Ubuntu 20.04 LTS 一键部署脚本"
echo "   - 宝塔面板配置指南"
echo "   - 监控和备份脚本"
echo ""
echo "🚀 现在你可以将 ${DEPLOY_NAME}.zip 上传到服务器进行部署！"
EOF

chmod +x create_clean_production_package.sh