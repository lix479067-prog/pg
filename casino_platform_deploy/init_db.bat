@echo off
chcp 65001
echo ================================
echo 大富豪电子娱乐城 - 数据库初始化
echo ================================
echo.

echo 🔧 准备初始化数据库...
echo.
echo ⚠️  警告：此操作将创建所有必要的数据库表
echo 如果表已存在，将跳过创建
echo.

set /p confirm=确定要继续吗？(Y/N): 
if /i "%confirm%" neq "Y" (
    echo 操作已取消
    pause
    exit /b 0
)

echo.
node init_database.js

echo.
echo 完成！按任意键退出...
pause