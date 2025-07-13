#!/bin/bash
echo "=== 大富豪电子娱乐城 生产环境部署 ==="
echo "环境：生产环境 (NODE_ENV=production)"
echo ""

# 1. 检查当前目录
echo "当前目录: $(pwd)"
echo ""

# 2. 安装依赖
echo "正在安装依赖包..."
npm install --production
echo ""

# 3. 数据库信息
echo "数据库配置："
echo "  数据库: casino_db"
echo "  用户: casino_user"
echo "  密码: 123456"
echo ""

# 4. 执行数据库迁移
echo "执行数据库迁移..."
npm run db:push
echo ""

# 5. 安装PM2（如果没有）
if ! command -v pm2 &> /dev/null; then
    echo "安装PM2进程管理器..."
    sudo npm install -g pm2
fi

# 6. 停止旧服务
pm2 delete casino-app 2>/dev/null || true

# 7. 启动生产服务
echo "启动生产服务..."
pm2 start dist/production.js --name casino-app --env production
pm2 save
sudo pm2 startup systemd -u $USER --hp /home/$USER

echo ""
echo "=== ✅ 部署完成！==="
echo "访问地址: http://$(hostname -I | awk '{print $1}'):5000"
echo ""
echo "管理命令："
echo "  查看状态: pm2 status"
echo "  查看日志: pm2 logs casino-app"
echo "  重启服务: pm2 restart casino-app"
echo ""
echo "测试账号："
echo "  管理员: admin / 123456"
echo "  测试用户: testuser / 123456"
echo "  代理: agent001 / 123456"