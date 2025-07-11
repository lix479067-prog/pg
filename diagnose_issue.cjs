// 诊断注册和登录问题
const { Pool } = require('@neondatabase/serverless');

// 使用相同的数据库连接
const DATABASE_URL = 'postgresql://postgres:Pg@123456@localhost:5432/dfh123';
const pool = new Pool({ connectionString: DATABASE_URL });

async function diagnose() {
  console.log('=== 开始诊断 ===\n');
  
  try {
    // 1. 测试数据库连接
    console.log('1. 测试数据库连接...');
    const testResult = await pool.query('SELECT COUNT(*) FROM users');
    console.log('✅ 数据库连接成功，用户数:', testResult.rows[0].count);
    
    // 2. 列出所有用户
    console.log('\n2. 当前所有用户:');
    const users = await pool.query('SELECT id, username FROM users ORDER BY id');
    users.rows.forEach(user => {
      console.log(`   ID: ${user.id}, 用户名: ${user.username}`);
    });
    
    // 3. 测试查询不存在的用户
    const testUsername = 'newuser' + Date.now();
    console.log(`\n3. 测试查询不存在的用户: ${testUsername}`);
    const checkUser = await pool.query('SELECT * FROM users WHERE username = $1', [testUsername]);
    console.log('查询结果数量:', checkUser.rows.length);
    console.log('用户是否存在:', checkUser.rows.length > 0 ? '是' : '否');
    
    // 4. 查看dist/index.js中的存储配置
    console.log('\n4. 检查服务器代码配置...');
    const fs = require('fs');
    const distPath = './dist/index.js';
    
    if (fs.existsSync(distPath)) {
      const content = fs.readFileSync(distPath, 'utf8');
      
      // 查找存储相关代码
      if (content.includes('MemStorage')) {
        console.log('❌ 警告：代码中使用了内存存储 (MemStorage)');
        console.log('   这就是为什么注册总是提示"用户已存在"的原因！');
      } else if (content.includes('DatabaseStorage')) {
        console.log('✅ 代码中使用了数据库存储 (DatabaseStorage)');
      }
      
      // 查找密码哈希方式
      if (content.includes('createHash("sha256")')) {
        console.log('❌ 警告：代码使用SHA256哈希');
      }
      if (content.includes('bcrypt')) {
        console.log('✅ 代码使用bcrypt哈希');
      }
    } else {
      console.log('❌ dist/index.js 文件不存在');
    }
    
    // 5. 建议
    console.log('\n=== 诊断结果和解决方案 ===');
    console.log('如果代码使用了内存存储，执行以下命令：');
    console.log('1. npm run build');
    console.log('2. 重启服务器');
    console.log('\n这将使用数据库存储替换内存存储。');
    
  } catch (error) {
    console.error('诊断错误:', error);
  } finally {
    await pool.end();
  }
}

diagnose();