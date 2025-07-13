-- 数据库初始化脚本
-- 用于在新服务器上初始化数据库

-- 创建数据库（如果不存在）
-- 注意：这个命令需要在psql中以postgres用户执行
-- CREATE DATABASE casino_db;

-- 创建用户（如果不存在）
-- CREATE USER casino_user WITH PASSWORD '123456';

-- 授予权限
-- GRANT ALL PRIVILEGES ON DATABASE casino_db TO casino_user;

-- 以下是创建初始管理员和测试数据的SQL
-- 在运行应用程序后执行

-- 插入管理员账号（密码已使用bcrypt加密，原始密码：123456）
INSERT INTO agents (username, password, invite_code, status)
VALUES ('agent001', '$2a$10$8K1p0S0GQnOOHCrkF7qMBeZQiScFSJK0RnGv5e0r3CqVqM.Apo6DO', 'EXBY9Q', 'active')
ON CONFLICT (username) DO NOTHING;

-- 插入测试用户（密码已使用bcrypt加密，原始密码：123456）
INSERT INTO users (username, password, balance, agent_id, invite_code)
VALUES ('testuser', '$2a$10$8K1p0S0GQnOOHCrkF7qMBeZQiScFSJK0RnGv5e0r3CqVqM.Apo6DO', 1000.00, 
        (SELECT id FROM agents WHERE username = 'agent001'), 'EXBY9Q')
ON CONFLICT (username) DO NOTHING;

-- 插入客服设置
INSERT INTO customer_service_settings (id, online_service_url, telegram_url, service_content)
VALUES (1, '', '', '客服工作时间：24小时在线')
ON CONFLICT (id) DO UPDATE SET 
    service_content = EXCLUDED.service_content;

-- 插入充值设置
INSERT INTO recharge_settings (id, recharge_content, trc20_address, is_recharge_enabled)
VALUES (1, '充值说明：支持TRC20 USDT充值', '', true)
ON CONFLICT (id) DO UPDATE SET 
    recharge_content = EXCLUDED.recharge_content,
    is_recharge_enabled = EXCLUDED.is_recharge_enabled;

-- 插入活动设置
INSERT INTO activity_settings (id, title, description, button_text, is_active)
VALUES (1, '精彩活动', '敬请期待更多精彩活动', '敬请期待', true)
ON CONFLICT (id) DO UPDATE SET 
    title = EXCLUDED.title,
    description = EXCLUDED.description;