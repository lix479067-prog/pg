// 测试数据库连接和用户查询
const { Pool } = require('@neondatabase/serverless');

// 设置环境变量
process.env.DATABASE_URL = 'postgresql://postgres:Pg@123456@localhost:5432/dfh123';

async function testConnection() {
  try {
    console.log('测试数据库连接...');
    console.log('DATABASE_URL:', process.env.DATABASE_URL);
    
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    
    // 测试基本连接
    const testResult = await pool.query('SELECT 1');
    console.log('✅ 数据库连接成功');
    
    // 查询users表
    console.log('\n查询users表：');
    const usersResult = await pool.query('SELECT id, username FROM users LIMIT 10');
    console.log('用户数量:', usersResult.rows.length);
    console.log('用户列表:');
    usersResult.rows.forEach(user => {
      console.log(`  - ID: ${user.id}, 用户名: ${user.username}`);
    });
    
    // 测试查询特定用户
    const testUsername = 'test123456';
    console.log(`\n查询用户 "${testUsername}":`);
    const userResult = await pool.query('SELECT * FROM users WHERE username = $1', [testUsername]);
    if (userResult.rows.length > 0) {
      console.log('❌ 用户已存在:', userResult.rows[0]);
    } else {
      console.log('✅ 用户不存在，可以注册');
    }
    
    await pool.end();
  } catch (error) {
    console.error('❌ 数据库错误:', error.message);
    console.error('详细错误:', error);
  }
}

testConnection();