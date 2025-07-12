-- 大富豪电子娱乐城数据库初始化脚本
-- 创建数据库（如果不存在）
-- CREATE DATABASE casino_db;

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
    payment_method VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- 提现记录表
CREATE TABLE IF NOT EXISTS withdrawal_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    withdrawal_method VARCHAR(20) DEFAULT 'TRC20',
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100),
    bank_account VARCHAR(200),
    bank_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- 客服设置表
CREATE TABLE IF NOT EXISTS customer_service_settings (
    id SERIAL PRIMARY KEY,
    online_service_url VARCHAR(500) DEFAULT '',
    telegram_url VARCHAR(500) DEFAULT '',
    service_content TEXT DEFAULT '点击联系客服',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 活动设置表
CREATE TABLE IF NOT EXISTS activity_settings (
    id SERIAL PRIMARY KEY,
    image1_url TEXT DEFAULT '',
    image2_url TEXT DEFAULT '',
    image3_url TEXT DEFAULT '',
    title TEXT DEFAULT '精彩活动',
    description TEXT DEFAULT '更多精彩活动，敬请期待！',
    button_text TEXT DEFAULT '立即参与',
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值设置表
CREATE TABLE IF NOT EXISTS recharge_settings (
    id SERIAL PRIMARY KEY,
    recharge_content TEXT DEFAULT '',
    trc20_address VARCHAR(100) DEFAULT '',
    is_recharge_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户游戏映射表
CREATE TABLE IF NOT EXISTS user_game_mapping (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    username VARCHAR(100) NOT NULL,
    game_user_code VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 游戏表
CREATE TABLE IF NOT EXISTS games (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    category TEXT NOT NULL,
    rtp DECIMAL(5,2) NOT NULL,
    min_bet DECIMAL(10,2) DEFAULT 1.00,
    max_bet DECIMAL(10,2) DEFAULT 100.00,
    is_active BOOLEAN DEFAULT true,
    image_url TEXT
);

-- 游戏设置表
CREATE TABLE IF NOT EXISTS game_settings (
    id SERIAL PRIMARY KEY,
    game_id INTEGER REFERENCES games(id) NOT NULL,
    setting TEXT NOT NULL,
    value TEXT NOT NULL
);

-- 游戏回合表
CREATE TABLE IF NOT EXISTS game_rounds (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    game_id INTEGER REFERENCES games(id) NOT NULL,
    bet_amount DECIMAL(10,2) NOT NULL,
    win_amount DECIMAL(10,2) DEFAULT 0.00,
    result TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 游戏交易表
CREATE TABLE IF NOT EXISTS game_transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    user_code VARCHAR(100) NOT NULL,
    vendor_code VARCHAR(100) NOT NULL,
    game_code VARCHAR(100) NOT NULL,
    game_name VARCHAR(200),
    history_id VARCHAR(100) NOT NULL,
    round_id VARCHAR(100) NOT NULL,
    game_type INTEGER NOT NULL,
    transaction_code VARCHAR(100) NOT NULL,
    is_finished BOOLEAN DEFAULT false,
    is_canceled BOOLEAN DEFAULT false,
    amount DECIMAL(10,2) NOT NULL,
    before_balance DECIMAL(10,2) NOT NULL,
    after_balance DECIMAL(10,2) NOT NULL,
    detail TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 充值订单表
CREATE TABLE IF NOT EXISTS pending_recharge_orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    original_amount DECIMAL(10,2) NOT NULL,
    final_amount DECIMAL(10,2) NOT NULL,
    trc20_address VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    transaction_hash VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    expired_at TIMESTAMP
);

-- 信用记录表
CREATE TABLE IF NOT EXISTS credit_history (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    type VARCHAR(50) NOT NULL,
    description TEXT,
    balance_before DECIMAL(10,2) NOT NULL,
    balance_after DECIMAL(10,2) NOT NULL,
    related_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插入系统配置数据（从当前环境平移）
INSERT INTO customer_service_settings (id, online_service_url, telegram_url, service_content) 
VALUES (1, 'https://ip.900cha.com/', 'https://ip.900cha.com/', '33333333333333333')
ON CONFLICT (id) DO UPDATE SET 
    online_service_url = EXCLUDED.online_service_url,
    telegram_url = EXCLUDED.telegram_url,
    service_content = EXCLUDED.service_content;

INSERT INTO activity_settings (id, image1_url, image2_url, image3_url, title, description, button_text, is_active) 
VALUES (1, '/attached_assets/activity_1_1752203704452.png', '', '', '', '', '', true)
ON CONFLICT (id) DO UPDATE SET 
    image1_url = EXCLUDED.image1_url,
    image2_url = EXCLUDED.image2_url,
    image3_url = EXCLUDED.image3_url,
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    button_text = EXCLUDED.button_text,
    is_active = EXCLUDED.is_active;

INSERT INTO recharge_settings (id, recharge_content, is_recharge_enabled) 
VALUES (1, '充值通道暂不可用 请联系客服充值', true)
ON CONFLICT (id) DO UPDATE SET 
    recharge_content = EXCLUDED.recharge_content,
    is_recharge_enabled = EXCLUDED.is_recharge_enabled;

-- 创建所有现有用户账户（从当前环境平移）
-- 管理员账户 (admin/123456)
INSERT INTO users (username, password, balance) 
VALUES ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00)
ON CONFLICT (username) DO NOTHING;

-- 现有用户账户（密码统一设置为123456方便管理）
INSERT INTO users (username, password, balance) VALUES 
('l1653869940', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00),
('战神999', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00),
('star199406', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00),
('Star199406', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00),
('testuser001', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00),
('test_user_1752210937', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00),
('test_1752210991', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00),
('哈喽123', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0.00)
ON CONFLICT (username) DO NOTHING;

-- 创建所有现有代理账户（从当前环境平移）
INSERT INTO agents (username, password, invite_code, status) VALUES 
('agent001', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'EXBY9Q', 'active'),
('代理001', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'JT9TT3', 'active')
ON CONFLICT (username) DO NOTHING;

COMMIT;
