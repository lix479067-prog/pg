#!/bin/bash

echo "开始创建完整的ZIP备份文件..."

# 创建临时备份目录
BACKUP_DIR="casino_platform_complete"
rm -rf $BACKUP_DIR
mkdir -p $BACKUP_DIR

echo "1. 复制完整项目结构..."
# 复制所有项目文件夹
for dir in client server shared attached_assets migrations scripts docs; do
    if [ -d "$dir" ]; then
        cp -r "$dir" "$BACKUP_DIR/"
    fi
done

# 复制所有配置文件
for file in *.json *.ts *.js *.md .gitignore .replit; do
    if [ -f "$file" ]; then
        cp "$file" "$BACKUP_DIR/"
    fi
done

echo "2. 导出数据库..."
mkdir -p "$BACKUP_DIR/database"
cp database_backup.sql "$BACKUP_DIR/database/"

# 创建数据库还原说明
cat > "$BACKUP_DIR/database/数据库说明.txt" << 'EOL'
数据库备份说明：

1. database_backup.sql 包含完整的数据库结构和数据
2. 已清空所有交易记录，保留了：
   - 系统设置（客服、充值、活动配置）
   - 管理员账号（admin/123456）
   - 代理账号（agent001/123456）
   - 用户账号（余额已重置为0）

3. 在宝塔面板中还原数据库：
   - 创建数据库：casino_db
   - 导入SQL文件：database_backup.sql
   - 或使用命令：psql -U postgres -d casino_db < database_backup.sql
EOL

echo "3. 创建环境变量文件..."
cat > "$BACKUP_DIR/.env.production" << 'EOL'
# 数据库配置（请根据您的宝塔数据库信息修改）
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/casino_db
PGDATABASE=casino_db
PGHOST=localhost
PGPASSWORD=your_password
PGPORT=5432
PGUSER=postgres

# 游戏API配置（正式环境）
GAME_CLIENT_ID=top0013-thb
GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2

# 会话密钥（请修改为随机字符串）
SESSION_SECRET=please_change_this_to_random_string_use_openssl_rand_hex_32

# 服务器配置
NODE_ENV=production
PORT=5000

# 域名配置（请填写您的域名）
REPLIT_DOMAINS=your-domain.com
EOL

echo "4. 创建宝塔一键部署脚本..."
cat > "$BACKUP_DIR/宝塔一键部署.sh" << 'EOL'
#!/bin/bash

echo "=== 游戏平台宝塔一键部署脚本 ==="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查Node.js
check_nodejs() {
    if ! command -v node &> /dev/null; then
        echo -e "${RED}错误：未安装Node.js${NC}"
        echo "请在宝塔面板的软件商店中安装Node.js 18+"
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        echo -e "${RED}错误：Node.js版本过低${NC}"
        echo "当前版本：$(node -v)"
        echo "需要版本：v18.0.0+"
        exit 1
    fi
    echo -e "${GREEN}✓ Node.js版本检查通过：$(node -v)${NC}"
}

# 检查PostgreSQL
check_postgresql() {
    if ! command -v psql &> /dev/null; then
        echo -e "${YELLOW}警告：未检测到PostgreSQL命令行工具${NC}"
        echo "请确保已在宝塔面板中安装PostgreSQL"
    else
        echo -e "${GREEN}✓ PostgreSQL已安装${NC}"
    fi
}

# 配置环境变量
setup_env() {
    if [ ! -f .env ]; then
        if [ -f .env.production ]; then
            echo "正在配置环境变量..."
            cp .env.production .env
            echo -e "${YELLOW}请编辑 .env 文件，修改以下配置：${NC}"
            echo "1. 数据库密码"
            echo "2. SESSION_SECRET（使用 openssl rand -hex 32 生成）"
            echo "3. 域名信息"
            echo ""
            echo "按任意键继续..."
            read -n 1
        else
            echo -e "${RED}错误：找不到环境变量模板文件${NC}"
            exit 1
        fi
    else
        echo -e "${GREEN}✓ 环境变量文件已存在${NC}"
    fi
}

# 主安装流程
main() {
    echo "开始部署检查..."
    echo ""
    
    # 环境检查
    check_nodejs
    check_postgresql
    
    # 配置环境
    setup_env
    
    # 安装依赖
    echo ""
    echo "安装项目依赖..."
    npm install
    
    # 构建项目
    echo ""
    echo "构建生产版本..."
    npm run build
    
    # 数据库初始化
    echo ""
    echo "初始化数据库..."
    echo "是否导入数据库备份？(y/n)"
    read -n 1 import_db
    echo ""
    
    if [ "$import_db" = "y" ]; then
        if [ -f database/database_backup.sql ]; then
            echo "请输入数据库名称（默认：casino_db）："
            read db_name
            db_name=${db_name:-casino_db}
            
            echo "正在导入数据库..."
            psql -U postgres -d $db_name < database/database_backup.sql
            echo -e "${GREEN}✓ 数据库导入完成${NC}"
        else
            echo -e "${RED}错误：找不到数据库备份文件${NC}"
        fi
    else
        echo "使用 npm run db:push 创建数据库结构..."
        npm run db:push
    fi
    
    # 创建PM2配置
    echo ""
    echo "创建PM2配置..."
    cat > ecosystem.config.js << 'PM2EOF'
module.exports = {
  apps: [{
    name: 'casino-platform',
    script: 'npm',
    args: 'start',
    cwd: process.cwd(),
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
PM2EOF
    
    # 创建日志目录
    mkdir -p logs
    
    echo ""
    echo -e "${GREEN}=== 部署完成！===${NC}"
    echo ""
    echo "下一步操作："
    echo "1. 启动应用：pm2 start ecosystem.config.js"
    echo "2. 保存PM2配置：pm2 save"
    echo "3. 设置开机启动：pm2 startup"
    echo "4. 在宝塔面板中配置Nginx反向代理"
    echo "5. 申请SSL证书"
    echo ""
    echo "默认账号："
    echo "管理员：admin / 123456"
    echo "代理：agent001 / 123456"
}

# 执行主函数
main
EOL
chmod +x "$BACKUP_DIR/宝塔一键部署.sh"

echo "5. 创建项目说明文件..."
cat > "$BACKUP_DIR/项目文件说明.txt" << 'EOL'
游戏平台完整备份文件说明

一、文件结构：
casino_platform_complete/
├── client/                 # 前端React代码
├── server/                 # 后端Express代码
├── shared/                 # 前后端共享的类型定义
├── attached_assets/        # 静态资源文件（图片等）
├── database/              # 数据库备份
│   ├── database_backup.sql # 完整数据库备份
│   └── 数据库说明.txt
├── package.json           # 项目依赖配置
├── package-lock.json      # 依赖版本锁定
├── tsconfig.json          # TypeScript配置
├── vite.config.ts         # Vite构建配置
├── drizzle.config.ts      # 数据库ORM配置
├── .env.production        # 环境变量模板
├── 宝塔一键部署.sh        # 自动部署脚本
└── 其他配置文件

二、当前项目状态：
1. 代码状态：与当前运行版本完全一致
2. 数据库状态：已清空交易数据，保留系统配置
3. 游戏API：已配置正式环境凭据
4. 功能完整性：所有功能均可正常使用

三、包含的功能模块：
- 用户注册/登录系统
- 游戏大厅（PG电子游戏）
- 充值/提现系统（TRC20+银行卡）
- 代理邀请系统
- 管理员后台
- 中泰双语切换
- 活动中心配置

四、部署注意事项：
1. 需要Node.js 18+和PostgreSQL 14+
2. 服务器IP需添加到游戏API白名单
3. 修改.env中的数据库密码和SESSION_SECRET
4. 使用宝塔一键部署脚本可简化部署流程
EOL

echo "6. 创建快速部署指南..."
cat > "$BACKUP_DIR/快速部署指南.txt" << 'EOL'
快速部署步骤（宝塔面板）

准备工作：
1. 安装宝塔面板
2. 在软件商店安装：Nginx、PostgreSQL、PM2管理器、Node.js 18+

部署步骤：
1. 上传本ZIP文件到 /www/wwwroot/
2. 解压文件
3. 进入项目目录：cd /www/wwwroot/casino_platform_complete
4. 运行部署脚本：./宝塔一键部署.sh
5. 按提示操作即可

配置Nginx：
在宝塔网站配置中添加反向代理：
location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
}

完成！
EOL

# 安装zip工具
echo "7. 安装压缩工具..."
sudo apt-get update -qq && sudo apt-get install -y zip -qq

# 创建ZIP文件
echo "8. 创建ZIP压缩包..."
zip -r "casino_platform_complete.zip" "$BACKUP_DIR"

# 检查文件大小
FILE_SIZE=$(du -h casino_platform_complete.zip | cut -f1)

# 清理
rm -rf $BACKUP_DIR
rm -f database_backup.sql

echo ""
echo "======================================"
echo "✅ ZIP备份文件创建成功！"
echo "文件名：casino_platform_complete.zip"
echo "文件大小：$FILE_SIZE"
echo ""
echo "包含内容："
echo "- 完整源代码（与当前状态一致）"
echo "- 数据库完整备份（已清理交易数据）"
echo "- 环境配置模板"
echo "- 一键部署脚本"
echo "- 详细部署文档"
echo ""
echo "直接上传到宝塔面板即可部署！"
echo "======================================="