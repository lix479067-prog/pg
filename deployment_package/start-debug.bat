@echo off
echo 正在启动大富豪电子娱乐城（调试模式）...

REM 设置环境变量
set DATABASE_URL=postgresql://dfh123:Pg@123456@localhost:5432/dfh123
set GAME_CLIENT_ID=top0013-thb
set GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
set GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2
set SESSION_SECRET=dfh123-casino-secret-key-2025-xyz789
set NODE_ENV=production
set PORT=5000

REM 检查文件是否存在
echo.
echo 检查dist/index.js文件...
if exist dist\index.js (
    echo dist/index.js 文件存在
) else (
    echo 错误：dist/index.js 文件不存在！
    pause
    exit /b 1
)

REM 启动应用并显示错误
echo.
echo 启动应用...
node dist/index.js 2>&1

echo.
echo 应用已退出，按任意键关闭窗口...
pause