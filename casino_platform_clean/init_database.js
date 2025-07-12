const { Pool } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL
});

async function initDatabase() {
  console.log('🔧 开始初始化数据库...');
  
  try {
    // 创建用户表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        balance DECIMAL(10,2) DEFAULT 0.00,
        agent_id INTEGER,
        invite_code VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 用户表创建成功');

    // 创建用户会话表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token VARCHAR(255) UNIQUE NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 会话表创建成功');

    // 创建代理表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS agents (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        invite_code VARCHAR(20) UNIQUE NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 代理表创建成功');

    // 创建充值记录表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS recharge_records (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount DECIMAL(10,2) NOT NULL,
        payment_method VARCHAR(50),
        transaction_id VARCHAR(255),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      );
    `);
    console.log('✅ 充值记录表创建成功');

    // 创建提现记录表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS withdrawal_records (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount DECIMAL(10,2) NOT NULL,
        withdrawal_method VARCHAR(20),
        trc20_address VARCHAR(50),
        bank_account VARCHAR(50),
        bank_name VARCHAR(100),
        account_name VARCHAR(100),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      );
    `);
    console.log('✅ 提现记录表创建成功');

    // 创建待处理充值订单表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pending_recharge_orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount DECIMAL(10,2) NOT NULL,
        actual_amount DECIMAL(10,2),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        confirmed_at TIMESTAMP
      );
    `);
    console.log('✅ 待处理充值订单表创建成功');

    // 创建客服设置表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS customer_service_settings (
        id SERIAL PRIMARY KEY,
        online_service_link VARCHAR(500),
        telegram_link VARCHAR(500),
        content TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 客服设置表创建成功');

    // 创建充值设置表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS recharge_settings (
        id SERIAL PRIMARY KEY,
        is_recharge_enabled BOOLEAN DEFAULT true,
        min_amount DECIMAL(10,2) DEFAULT 10.00,
        max_amount DECIMAL(10,2) DEFAULT 50000.00,
        trc20_address VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 充值设置表创建成功');

    // 创建活动设置表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS activity_settings (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255),
        description TEXT,
        button_text VARCHAR(100),
        is_active BOOLEAN DEFAULT false,
        images TEXT[],
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 活动设置表创建成功');

    // 创建积分历史表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS credit_history (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        amount DECIMAL(10,2) NOT NULL,
        type VARCHAR(50) NOT NULL,
        description TEXT,
        balance_before DECIMAL(10,2),
        balance_after DECIMAL(10,2),
        related_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 积分历史表创建成功');

    // 创建游戏交易表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS game_transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        game_provider VARCHAR(20) NOT NULL,
        transaction_type VARCHAR(20) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        balance_before DECIMAL(10,2),
        balance_after DECIMAL(10,2),
        reference_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 游戏交易表创建成功');

    // 创建用户游戏映射表
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_game_mapping (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        username VARCHAR(50) NOT NULL,
        game_user_code VARCHAR(50) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ 用户游戏映射表创建成功');

    // 创建索引
    await pool.query('CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_users_agent_id ON users(agent_id);');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(token);');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_agents_invite_code ON agents(invite_code);');
    console.log('✅ 索引创建成功');

    // 创建管理员账户
    const adminExists = await pool.query('SELECT id FROM users WHERE username = $1', ['admin']);
    if (adminExists.rows.length === 0) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      await pool.query(
        'INSERT INTO users (username, password, balance) VALUES ($1, $2, $3)',
        ['admin', hashedPassword, '999999.99']
      );
      console.log('✅ 管理员账户创建成功 (admin/123456)');
    }

    // 创建测试代理
    const agentExists = await pool.query('SELECT id FROM agents WHERE username = $1', ['agent001']);
    if (agentExists.rows.length === 0) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      await pool.query(
        'INSERT INTO agents (username, password, invite_code) VALUES ($1, $2, $3)',
        ['agent001', hashedPassword, 'EXBY9Q']
      );
      console.log('✅ 测试代理创建成功 (agent001/123456, 邀请码: EXBY9Q)');
    }

    // 初始化默认设置
    const rechargeSettings = await pool.query('SELECT id FROM recharge_settings');
    if (rechargeSettings.rows.length === 0) {
      await pool.query(
        'INSERT INTO recharge_settings (is_recharge_enabled, min_amount, max_amount) VALUES ($1, $2, $3)',
        [true, '10.00', '50000.00']
      );
      console.log('✅ 充值设置初始化成功');
    }

    const customerService = await pool.query('SELECT id FROM customer_service_settings');
    if (customerService.rows.length === 0) {
      await pool.query(
        'INSERT INTO customer_service_settings (content) VALUES ($1)',
        ['如需帮助，请联系客服']
      );
      console.log('✅ 客服设置初始化成功');
    }

    const activitySettings = await pool.query('SELECT id FROM activity_settings');
    if (activitySettings.rows.length === 0) {
      await pool.query(
        'INSERT INTO activity_settings (title, description, is_active) VALUES ($1, $2, $3)',
        ['精彩活动', '敬请期待更多精彩活动', false]
      );
      console.log('✅ 活动设置初始化成功');
    }

    console.log('\n🎉 数据库初始化完成！');
    console.log('📌 默认账户信息：');
    console.log('   管理员: admin / 123456');
    console.log('   测试代理: agent001 / 123456 (邀请码: EXBY9Q)');
    
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDatabase();