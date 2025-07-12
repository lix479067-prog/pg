const path = require('path');
require('dotenv').config();

// 确保使用正确的模块路径
const modulePath = path.join(__dirname, 'node_modules');
require('module').Module._nodeModulePaths = () => [modulePath];

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function checkAndUpdateUser() {
  try {
    // 查找战神999用户
    const result = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      ['战神999']
    );
    
    if (result.rows.length > 0) {
      const user = result.rows[0];
      console.log('找到用户战神999:');
      console.log('用户ID:', user.id);
      console.log('余额:', user.balance);
      
      // 重置密码为123456
      const newPassword = '123456';
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      
      await pool.query(
        'UPDATE users SET password = $1 WHERE username = $2',
        [hashedPassword, '战神999']
      );
      
      console.log('\n密码已重置为: 123456');
      console.log('现在您可以使用以下信息登录:');
      console.log('用户名: 战神999');
      console.log('密码: 123456');
    } else {
      console.log('未找到用户战神999');
      console.log('正在创建新用户...');
      
      const hashedPassword = await bcrypt.hash('123456', 10);
      const insertResult = await pool.query(
        'INSERT INTO users (username, password, balance) VALUES ($1, $2, $3) RETURNING *',
        ['战神999', hashedPassword, 0]
      );
      
      console.log('用户创建成功！');
      console.log('用户名: 战神999');
      console.log('密码: 123456');
      console.log('初始余额: 0');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('错误:', error);
    process.exit(1);
  }
}

checkAndUpdateUser();