-- 大富豪电子娱乐城数据库初始化脚本
-- 创建数据库（如果不存在）
-- CREATE DATABASE casino_db;

-- 删除所有现有表（谨慎使用）
-- DROP TABLE IF EXISTS withdrawal_records CASCADE;
-- DROP TABLE IF EXISTS recharge_records CASCADE;
-- DROP TABLE IF EXISTS user_sessions CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;
-- DROP TABLE IF EXISTS agents CASCADE;
-- DROP TABLE IF EXISTS sessions CASCADE;
-- DROP TABLE IF EXISTS customer_service_settings CASCADE;
-- DROP TABLE IF EXISTS activity_settings CASCADE;
-- DROP TABLE IF EXISTS recharge_settings CASCADE;
-- DROP TABLE IF EXISTS user_game_mapping CASCADE;

-- 会话表
CREATE TABLE IF NOT EXISTS sessions (
    sid VARCHAR PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS IDX_session_expire ON sessions(expire);

-- 代理表
CREATE TABLE IF NOT EXISTS agents (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    invite_code VARCHAR(10) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    balance DECIMAL(10,2) DEFAULT 0.00,
    agent_id INTEGER REFERENCES agents(id),
    invite_code VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户会话表
CREATE TABLE IF NOT EXISTS user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值记录表
CREATE TABLE IF NOT EXISTS recharge_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    original_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_hash TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    order_id VARCHAR(100) UNIQUE
);

-- 提现记录表
CREATE TABLE IF NOT EXISTS withdrawal_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    withdrawal_method VARCHAR(20) NOT NULL DEFAULT 'TRC20',
    trc20_address TEXT,
    bank_card_number TEXT,
    bank_account_name TEXT,
    bank_name TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP,
    order_id VARCHAR(100) UNIQUE
);

-- 客服设置表
CREATE TABLE IF NOT EXISTS customer_service_settings (
    id SERIAL PRIMARY KEY,
    online_service_link TEXT DEFAULT '',
    online_service_content TEXT DEFAULT '点击联系在线客服',
    telegram_link TEXT DEFAULT '',
    telegram_content TEXT DEFAULT '点击联系Telegram客服',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 活动设置表
CREATE TABLE IF NOT EXISTS activity_settings (
    id SERIAL PRIMARY KEY,
    is_enabled BOOLEAN DEFAULT false,
    title TEXT DEFAULT '精彩活动',
    description TEXT DEFAULT '更多精彩活动，敬请期待！',
    button_text TEXT DEFAULT '立即参与',
    image_url_1 TEXT DEFAULT '',
    image_url_2 TEXT DEFAULT '',
    image_url_3 TEXT DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值设置表
CREATE TABLE IF NOT EXISTS recharge_settings (
    id SERIAL PRIMARY KEY,
    is_recharge_enabled BOOLEAN DEFAULT true,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户游戏映射表
CREATE TABLE IF NOT EXISTS user_game_mapping (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    username TEXT NOT NULL,
    game_user_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认数据
INSERT INTO customer_service_settings (id, online_service_link, online_service_content, telegram_link, telegram_content) 
VALUES (1, '', '点击联系在线客服', '', '点击联系Telegram客服')
ON CONFLICT (id) DO NOTHING;

INSERT INTO activity_settings (id, is_enabled, title, description, button_text) 
VALUES (1, false, '精彩活动', '更多精彩活动，敬请期待！', '立即参与')
ON CONFLICT (id) DO NOTHING;

INSERT INTO recharge_settings (id, is_recharge_enabled) 
VALUES (1, true)
ON CONFLICT (id) DO NOTHING;

-- 创建默认管理员账户 (admin/123456)
-- 密码哈希: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
INSERT INTO users (username, password, balance) 
VALUES ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00)
ON CONFLICT (username) DO NOTHING;

-- 创建默认代理账户 (agent001/123456)
-- 邀请码: EXBY9Q
INSERT INTO agents (username, password, invite_code, status) 
VALUES ('agent001', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'EXBY9Q', 'active')
ON CONFLICT (username) DO NOTHING;

-- 创建测试用户 (testuser/123456)
INSERT INTO users (username, password, balance) 
VALUES ('testuser', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 100.00)
ON CONFLICT (username) DO NOTHING;

COMMIT;
