-- 大富豪电子娱乐城数据库初始化脚本
-- 创建数据库和用户

-- 创建数据库
CREATE DATABASE dfh123;

-- 创建用户
CREATE USER dfh123 WITH PASSWORD 'Pg@123456';

-- 授权
GRANT ALL PRIVILEGES ON DATABASE dfh123 TO dfh123;

-- 连接到新数据库
\c dfh123;

-- 授权模式权限
GRANT ALL ON SCHEMA public TO dfh123;

-- 插入测试数据
INSERT INTO users (username, password, balance) VALUES 
  ('admin', '$2b$10$8K1p/a0dUzsAC2P.qfVhauGMvIWKqF7bKUEcPcG8.iHZJ4fJfOxrK', 10000.00),
  ('testuser', '$2b$10$8K1p/a0dUzsAC2P.qfVhauGMvIWKqF7bKUEcPcG8.iHZJ4fJfOxrK', 1000.00),
  ('agent001', '$2b$10$8K1p/a0dUzsAC2P.qfVhauGMvIWKqF7bKUEcPcG8.iHZJ4fJfOxrK', 5000.00);

-- 插入代理设置
INSERT INTO agent_settings (agent_id, invite_code) VALUES 
  (3, 'EXBY9Q');

-- 插入充值设置
INSERT INTO recharge_settings (is_recharge_enabled, min_amount, max_amount, fee_rate) VALUES 
  (true, 10.00, 50000.00, 0.00);

-- 插入客服设置
INSERT INTO customer_service_settings (online_service_link, telegram_link, telegram_content) VALUES 
  ('https://example.com/chat', 'https://t.me/example', '点击联系客服');

-- 创建用户游戏映射
INSERT INTO user_game_mapping (user_id, username, game_user_code) VALUES 
  (1, 'admin', 'u_21232f29'),
  (2, 'testuser', 'u_247a59f2'),
  (3, 'agent001', 'u_89b38a3d');

-- 创建管理员token
INSERT INTO admin_tokens (token, created_at, expires_at) VALUES 
  ('admin_token_2024', NOW(), NOW() + INTERVAL '1 year');

COMMIT;