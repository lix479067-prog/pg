#!/bin/bash

# 大富豪电子娱乐城 - 完整生产环境部署脚本
# 此脚本包含所有必要步骤，处理所有已知问题

SERVER_IP="134.122.207.42"
SERVER_USER="root"
APP_DIR="/root/casino_app"

echo "===== 大富豪电子娱乐城 - 完整生产环境部署 ====="
echo "目标服务器: $SERVER_IP"
echo "部署目录: $APP_DIR"
echo ""

# 创建部署包
echo "[1/8] 创建部署包..."
cd ..
tar -czf casino_production_final.tar.gz casino_production_final/
echo "✓ 部署包创建完成"

# 上传到服务器
echo "[2/8] 上传文件到服务器..."
scp casino_production_final.tar.gz $SERVER_USER@$SERVER_IP:/tmp/
echo "✓ 文件上传完成"

# 在服务器上执行部署
echo "[3/8] 连接到服务器并开始部署..."
ssh $SERVER_USER@$SERVER_IP << 'EOF'
echo "===== 服务器端部署开始 ====="

# 停止旧服务
echo "[4/8] 停止现有服务..."
pm2 stop casino-app 2>/dev/null || true
pm2 delete casino-app 2>/dev/null || true
echo "✓ 旧服务已停止"

# 备份旧版本
echo "[5/8] 备份旧版本..."
if [ -d "/root/casino_app" ]; then
    mv /root/casino_app /root/casino_app_backup_$(date +%Y%m%d_%H%M%S)
    echo "✓ 旧版本已备份"
fi

# 创建新目录并解压
echo "[6/8] 部署新版本..."
mkdir -p /root/casino_app
cd /tmp
tar -xzf casino_production_final.tar.gz
cp -r casino_production_final/* /root/casino_app/
rm -rf /tmp/casino_production_final*
echo "✓ 新版本文件已部署"

# 进入应用目录
cd /root/casino_app

# 安装依赖（仅生产依赖）
echo "[7/8] 安装生产依赖..."
npm install --production
echo "✓ 依赖安装完成"

# 赋予启动脚本执行权限
chmod +x start-production.sh

# 使用PM2启动应用
echo "[8/8] 启动应用..."
pm2 start start-production.sh --name casino-app

# 保存PM2配置
pm2 save

# 设置开机自动启动（如果还没设置）
pm2 startup systemd -u root --hp /root 2>/dev/null || true

# 显示状态
echo ""
echo "===== 部署完成 ====="
echo ""
pm2 list
echo ""
echo "查看日志: pm2 logs casino-app"
echo ""
echo "===== 系统信息 ====="
echo "访问地址: http://134.122.207.42:5000"
echo "管理员账号: admin / 123456"
echo "测试用户: testuser / 123456"
echo "代理账号: agent001 / 123456 (邀请码: EXBY9Q)"
echo ""
echo "数据库配置:"
echo "- 数据库名: casino_db"
echo "- 用户名: casino_user"
echo "- 密码: 123456"
echo ""
echo "===== 部署成功！====="
EOF