@echo off
echo 正在启动大富豪电子娱乐城...

REM 设置环境变量
set DATABASE_URL=postgresql://dfh123:Pg@123456@localhost:5432/dfh123
set GAME_CLIENT_ID=top0013-thb
set GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
set GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2
set SESSION_SECRET=dfh123-casino-secret-key-2025-xyz789
set NODE_ENV=production
set PORT=5000

REM 检查PostgreSQL端口
echo 检查数据库连接...
netstat -an | findstr :5432

REM 启动应用
echo 环境变量设置完成，启动应用...
node dist/index.js

pause