@echo off
chcp 65001 > nul
echo.
echo ==========================================
echo 🗄️ 数据库创建脚本
echo ==========================================
echo.

echo 正在创建数据库...
echo.
echo 请输入 PostgreSQL 的密码（通常是您安装时设置的密码）
echo 如果密码是 123456，直接按回车即可
echo.

:: 创建数据库
createdb -U postgres -h localhost -p 5432 casino_db

if %errorlevel% neq 0 (
    echo ❌ 数据库创建失败
    echo.
    echo 可能的原因：
    echo 1. PostgreSQL 服务未启动
    echo 2. 用户名或密码错误
    echo 3. 数据库已存在
    echo.
    echo 请检查 PostgreSQL 服务是否运行
    pause
    exit /b 1
)

echo ✅ 数据库创建完成
echo.
echo 数据库信息：
echo 主机: localhost
echo 端口: 5432
echo 用户: postgres
echo 数据库: casino_db
echo.
pause