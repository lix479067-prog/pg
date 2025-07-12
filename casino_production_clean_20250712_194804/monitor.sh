#!/bin/bash

# 应用监控脚本
APP_NAME="casino-platform"
APP_PORT=5000
LOG_FILE="/var/log/casino-monitor.log"

# 检查应用是否运行
if ! pm2 show "$APP_NAME" > /dev/null 2>&1; then
    echo "$(date): 应用未运行，正在重启..." >> "$LOG_FILE"
    pm2 start ecosystem.config.js
    pm2 save
fi

# 检查端口是否可访问
if ! nc -z localhost "$APP_PORT" > /dev/null 2>&1; then
    echo "$(date): 端口${APP_PORT}不可访问，正在重启应用..." >> "$LOG_FILE"
    pm2 restart "$APP_NAME"
fi

# 检查数据库连接
if ! pg_isready -q; then
    echo "$(date): 数据库连接失败" >> "$LOG_FILE"
fi

# 检查磁盘空间
DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 80 ]; then
    echo "$(date): 磁盘空间不足，使用率: ${DISK_USAGE}%" >> "$LOG_FILE"
fi

# 检查内存使用
MEM_USAGE=$(free | grep Mem | awk '{printf "%.0f", $3/$2 * 100.0}')
if [ "$MEM_USAGE" -gt 80 ]; then
    echo "$(date): 内存使用率过高: ${MEM_USAGE}%" >> "$LOG_FILE"
fi

echo "$(date): 监控检查完成" >> "$LOG_FILE"
