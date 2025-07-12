@echo off
chcp 65001
echo ================================
echo 大富豪电子娱乐城 - 启动程序
echo ================================
echo.

REM 检查Node.js是否安装
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误：未检测到Node.js，请先安装Node.js
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js版本：
node -v
echo.

REM 检查是否已安装依赖
if not exist "node_modules" (
    echo 📦 正在安装依赖包...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败！
        pause
        exit /b 1
    )
    echo ✅ 依赖安装完成
    echo.
)

REM 检查数据库连接
echo 🔍 检查数据库连接...
node -e "require('dotenv').config(); console.log('数据库地址:', process.env.DATABASE_URL ? '已配置' : '未配置');"
echo.

REM 启动服务器
echo 🚀 正在启动服务器...
echo.
node server.js

REM 如果服务器退出，暂停以查看错误
pause