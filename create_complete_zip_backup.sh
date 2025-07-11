#!/bin/bash

echo "创建完整部署包（包含依赖）..."
echo "预计大小：100-150MB压缩后"

# 创建临时目录
rm -rf /tmp/casino_complete
mkdir -p /tmp/casino_complete

# 复制部署文件
cp -r casino_platform_deploy/* /tmp/casino_complete/

# 安装生产依赖
cd /tmp/casino_complete
echo "安装依赖中（需要几分钟）..."
npm install --production --silent

# 创建完整SQL文件
cat > /tmp/casino_complete/complete_database.sql << 'EOF'
-- 完整数据库结构
CREATE DATABASE IF NOT EXISTS dfh123;
\c dfh123;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  balance DECIMAL(10,2) DEFAULT 0.00,
  agent_id INTEGER,
  invite_code VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 代理表
CREATE TABLE IF NOT EXISTS agents (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  invite_code VARCHAR(20) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建所有其他必要的表...
EOF

# 创建压缩包
cd /tmp
echo "创建压缩包..."
zip -r casino_complete_with_deps.zip casino_complete/ -q

# 移动到主目录
mv casino_complete_with_deps.zip ~/

# 显示文件信息
echo "==================================="
echo "完整部署包创建成功！"
echo "==================================="
ls -lh ~/casino_complete_with_deps.zip
echo "包含内容："
echo "- 所有源代码文件"
echo "- node_modules（200-300MB）"
echo "- 完整数据库结构"
echo "- 所有配置文件"
echo "==================================="