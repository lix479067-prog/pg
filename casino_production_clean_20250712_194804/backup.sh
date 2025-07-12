#!/bin/bash

# 数据库备份脚本
BACKUP_DIR="/var/backups/casino-platform"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 加载环境变量
source .env

# 备份数据库
echo "开始备份数据库..."
pg_dump "$DATABASE_URL" > "$BACKUP_DIR/database_backup_$DATE.sql"

# 备份应用文件
echo "开始备份应用文件..."
tar -czf "$BACKUP_DIR/app_backup_$DATE.tar.gz" \
    --exclude=node_modules \
    --exclude=logs \
    --exclude=.git \
    --exclude=dist \
    .

# 清理30天前的备份
find "$BACKUP_DIR" -name "*.sql" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete

echo "备份完成: $DATE"
echo "数据库备份: $BACKUP_DIR/database_backup_$DATE.sql"
echo "应用备份: $BACKUP_DIR/app_backup_$DATE.tar.gz"
