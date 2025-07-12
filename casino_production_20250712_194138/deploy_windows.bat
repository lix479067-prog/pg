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
