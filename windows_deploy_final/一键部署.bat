@echo off
chcp 65001 > nul
echo.
echo ==========================================
echo 🎰 大富豪电子娱乐城 一键部署脚本
echo ==========================================
echo.

echo 正在检查系统环境...

:: 检查Node.js
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js 未安装，请先安装 Node.js 18 或更高版本
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

:: 检查PostgreSQL
psql --version > nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ PostgreSQL 未安装，请先安装 PostgreSQL
    echo 下载地址: https://www.postgresql.org/download/windows/
    pause
    exit /b 1
)

echo ✅ 系统环境检查完成
echo.

echo 正在安装依赖包...
npm install --production

if %errorlevel% neq 0 (
    echo ❌ 依赖包安装失败
    pause
    exit /b 1
)

echo ✅ 依赖包安装完成
echo.

echo 正在初始化数据库...
node init_database.js

if %errorlevel% neq 0 (
    echo ❌ 数据库初始化失败
    echo 请检查数据库连接配置
    pause
    exit /b 1
)

echo ✅ 数据库初始化完成
echo.

echo 正在启动服务器...
echo.
echo ==========================================
echo 🚀 部署完成！正在启动服务器...
echo ==========================================
echo.
echo 📱 访问地址: http://localhost:3000
echo 📊 管理后台: http://localhost:3000/admin
echo 👤 管理员账号: admin / 123456
echo.
echo 按 Ctrl+C 停止服务器
echo ==========================================
echo.

node server.js