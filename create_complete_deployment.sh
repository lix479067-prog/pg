#!/bin/bash

echo "创建完整部署包..."

# 创建临时目录
rm -rf /tmp/casino_deploy_complete
mkdir -p /tmp/casino_deploy_complete

# 复制所有必要文件
cp -r casino_platform_deploy/* /tmp/casino_deploy_complete/

# 安装生产依赖（不包含devDependencies）
cd /tmp/casino_deploy_complete
npm install --production

# 创建数据库初始化SQL文件
cat > /tmp/casino_deploy_complete/init_database.sql << 'EOF'
-- 创建用户表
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

-- 创建代理表
CREATE TABLE IF NOT EXISTS agents (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  invite_code VARCHAR(20) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建会话表
CREATE TABLE IF NOT EXISTS user_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建充值记录表
CREATE TABLE IF NOT EXISTS recharge_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建提现记录表
CREATE TABLE IF NOT EXISTS withdrawal_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  withdrawal_method VARCHAR(20),
  bank_account VARCHAR(255),
  bank_name VARCHAR(255),
  transaction_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建信用历史表
CREATE TABLE IF NOT EXISTS credit_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  amount VARCHAR(20) NOT NULL,
  type VARCHAR(50) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建游戏用户映射表
CREATE TABLE IF NOT EXISTS user_game_mapping (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  username VARCHAR(255) NOT NULL,
  game_user_code VARCHAR(50) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 创建客服设置表
CREATE TABLE IF NOT EXISTS customer_service_settings (
  id SERIAL PRIMARY KEY,
  online_support_link VARCHAR(500),
  online_support_content TEXT,
  telegram_link VARCHAR(500),
  telegram_content TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建活动设置表
CREATE TABLE IF NOT EXISTS activity_settings (
  id SERIAL PRIMARY KEY,
  is_enabled BOOLEAN DEFAULT true,
  title VARCHAR(255),
  description TEXT,
  button_text VARCHAR(100),
  image1_url VARCHAR(500),
  image2_url VARCHAR(500),
  image3_url VARCHAR(500),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建充值设置表
CREATE TABLE IF NOT EXISTS recharge_settings (
  id SERIAL PRIMARY KEY,
  is_recharge_enabled BOOLEAN DEFAULT true,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建初始设置
INSERT INTO customer_service_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
INSERT INTO activity_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
INSERT INTO recharge_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 创建测试代理账号
INSERT INTO agents (username, password, invite_code, status) 
VALUES ('agent001', '$2a$10$YourHashedPasswordHere', 'TEST001', 'active')
ON CONFLICT (username) DO NOTHING;
EOF

# 创建前端构建文件夹（如果有的话）
if [ -d "../../client/dist" ]; then
  echo "复制前端构建文件..."
  cp -r ../../client/dist/* /tmp/casino_deploy_complete/public/
fi

# 创建压缩包
cd /tmp
tar -czf casino_deploy_complete.tar.gz casino_deploy_complete/
mv casino_deploy_complete.tar.gz ~/

# 显示文件大小
echo "部署包创建完成："
ls -lh ~/casino_deploy_complete.tar.gz