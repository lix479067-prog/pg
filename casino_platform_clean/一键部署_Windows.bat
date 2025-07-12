@echo off
chcp 65001
echo ====================================
echo 大富豪电子娱乐城 - Windows一键部署
echo ====================================
echo.

REM 检查node是否安装
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到Node.js，请先安装Node.js
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)

echo [1/5] 检测到Node.js版本：
node --version
echo.

echo [2/5] 安装项目依赖（需要下载约300MB）...
echo 这需要几分钟时间，请耐心等待...
call npm install
if %errorlevel% neq 0 (
    echo [错误] 依赖安装失败
    pause
    exit /b 1
)

echo.
echo [3/5] 检查数据库连接...
echo 请确保PostgreSQL已启动，并且.env文件配置正确

echo.
echo [4/5] 检查环境配置...
if not exist .env (
    echo [警告] 未找到.env文件，正在从模板创建...
    copy .env.example .env
    echo 请编辑.env文件，配置数据库连接信息
    notepad .env
    pause
)

echo.
echo [5/5] 启动服务...
echo ====================================
echo 部署完成！服务启动中...
echo 访问地址：http://localhost:5000
echo 管理后台：http://localhost:5000/admin
echo 按Ctrl+C可停止服务
echo ====================================
echo.

REM 启动服务
node server.js