const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function initDatabase() {
  try {
    console.log('开始初始化数据库...');
    
    // 创建用户表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        balance DECIMAL(10,2) DEFAULT 0.00,
        agent_id INTEGER REFERENCES agents(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 创建代理表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS agents (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        invite_code VARCHAR(20) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 创建交易记录表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        type VARCHAR(50) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 创建充值记录表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS recharge_records (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        amount DECIMAL(10,2) NOT NULL,
        actual_amount DECIMAL(10,2) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        transaction_hash VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        confirmed_at TIMESTAMP
      )
    `);
    
    // 创建提现记录表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS withdrawal_records (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        amount DECIMAL(10,2) NOT NULL,
        method VARCHAR(20) NOT NULL,
        trc20_address VARCHAR(255),
        card_number VARCHAR(50),
        account_name VARCHAR(100),
        bank_name VARCHAR(100),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      )
    `);
    
    // 创建活动设置表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS activity_settings (
        id SERIAL PRIMARY KEY,
        is_enabled BOOLEAN DEFAULT false,
        title VARCHAR(255) DEFAULT '精彩活动',
        description TEXT DEFAULT '更多精彩活动敬请期待',
        button_text VARCHAR(100) DEFAULT '立即参与',
        images TEXT[] DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 创建客服设置表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS customer_service_settings (
        id SERIAL PRIMARY KEY,
        online_link VARCHAR(500) DEFAULT '',
        telegram_link VARCHAR(500) DEFAULT '',
        online_content VARCHAR(255) DEFAULT '联系在线客服',
        telegram_content VARCHAR(255) DEFAULT '联系Telegram客服',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 创建充值设置表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS recharge_settings (
        id SERIAL PRIMARY KEY,
        is_recharge_enabled BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // 创建用户游戏映射表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_game_mapping (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        username VARCHAR(50) NOT NULL,
        game_user_code VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, game_user_code)
      )
    `);
    
    // 插入默认数据
    await pool.query(`
      INSERT INTO activity_settings (id, is_enabled, title, description, button_text, images)
      VALUES (1, false, '精彩活动', '更多精彩活动敬请期待', '立即参与', '{}')
      ON CONFLICT (id) DO NOTHING
    `);
    
    await pool.query(`
      INSERT INTO customer_service_settings (id, online_link, telegram_link, online_content, telegram_content)
      VALUES (1, '', '', '联系在线客服', '联系Telegram客服')
      ON CONFLICT (id) DO NOTHING
    `);
    
    await pool.query(`
      INSERT INTO recharge_settings (id, is_recharge_enabled)
      VALUES (1, true)
      ON CONFLICT (id) DO NOTHING
    `);
    
    console.log('✅ 数据库初始化完成！');
    console.log('✅ 所有表创建成功！');
    console.log('✅ 默认数据插入完成！');
    
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDatabase();