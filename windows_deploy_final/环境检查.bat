@echo off
chcp 65001 > nul
echo.
echo ==========================================
echo 🔧 系统环境检查工具
echo ==========================================
echo.

echo 正在检查 Node.js...
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js 未安装或未正确配置
    echo.
    echo 请按照以下步骤安装：
    echo 1. 下载 Node.js：https://nodejs.org/
    echo 2. 下载 LTS 版本（推荐）
    echo 3. 运行安装程序，勾选 "Add to PATH" 选项
    echo 4. 安装完成后重新打开命令提示符
    echo.
    echo 如果已安装但仍然报错，请：
    echo 1. 重新启动电脑
    echo 2. 或者手动添加 Node.js 到系统环境变量
    echo.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
    echo ✅ Node.js 已安装: %NODE_VERSION%
)

echo.
echo 正在检查 npm...
npm --version > nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm 未安装或未正确配置
    echo npm 通常与 Node.js 一起安装，请重新安装 Node.js
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
    echo ✅ npm 已安装: %NPM_VERSION%
)

echo.
echo 正在检查 PostgreSQL...
psql --version > nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ PostgreSQL 未安装或未正确配置
    echo.
    echo 请按照以下步骤安装：
    echo 1. 下载 PostgreSQL：https://www.postgresql.org/download/windows/
    echo 2. 运行安装程序
    echo 3. 记住设置的密码（建议设置为 123456）
    echo 4. 安装完成后重新打开命令提示符
    echo.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('psql --version') do set PSQL_VERSION=%%i
    echo ✅ PostgreSQL 已安装: %PSQL_VERSION%
)

echo.
echo ==========================================
echo ✅ 所有环境检查通过！
echo ==========================================
echo.
echo 现在可以运行部署脚本了
pause