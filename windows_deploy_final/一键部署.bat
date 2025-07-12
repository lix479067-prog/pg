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
    echo ❌ Node.js 未安装或未正确配置
    echo.
    echo 请先运行 "环境检查.bat" 来检查和修复环境问题
    echo.
    echo 如果您已经安装了 Node.js，请：
    echo 1. 重新启动电脑
    echo 2. 或者以管理员身份运行此脚本
    echo.
    pause
    exit /b 1
)

:: 检查PostgreSQL
psql --version > nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ PostgreSQL 未安装或未正确配置
    echo.
    echo 请先运行 "环境检查.bat" 来检查和修复环境问题
    echo.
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