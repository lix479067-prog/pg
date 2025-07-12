#!/bin/bash

# 应用监控脚本
APP_NAME="casino-platform"
APP_PORT=5000

# 检查应用是否运行
if ! pm2 show "$APP_NAME" > /dev/null 2>&1; then
    echo "$(date): 应用未运行，正在重启..." >> /var/log/casino-monitor.log
    pm2 start ecosystem.config.js
    pm2 save
fi

# 检查端口是否可访问
if ! nc -z localhost "$APP_PORT" > /dev/null 2>&1; then
    echo "$(date): 端口$APP_PORT不可访问，正在重启应用..." >> /var/log/casino-monitor.log
    pm2 restart "$APP_NAME"
fi

# 检查数据库连接
if ! pg_isready -q; then
    echo "$(date): 数据库连接失败" >> /var/log/casino-monitor.log
fi

echo "$(date): 应用监控检查完成" >> /var/log/casino-monitor.log
