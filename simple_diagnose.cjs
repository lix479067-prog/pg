// 简单诊断脚本 - 不使用ws
const fs = require('fs');
const path = require('path');

console.log('=== 检查服务器配置 ===\n');

// 1. 检查dist/index.js是否存在
const distPath = path.join(__dirname, 'dist', 'index.js');
console.log('1. 检查编译文件...');
console.log('   路径:', distPath);
console.log('   存在:', fs.existsSync(distPath) ? '是' : '否');

if (fs.existsSync(distPath)) {
  // 2. 读取文件内容
  const content = fs.readFileSync(distPath, 'utf8');
  
  console.log('\n2. 检查存储配置...');
  
  // 检查存储类型
  if (content.includes('class MemStorage')) {
    console.log('   ❌ 发现内存存储 (MemStorage)');
    console.log('   ⚠️  这就是问题所在！内存存储不会连接数据库！');
  }
  
  if (content.includes('class DatabaseStorage')) {
    console.log('   ✅ 发现数据库存储 (DatabaseStorage)');
  }
  
  // 检查实际使用的存储
  if (content.includes('new MemStorage()')) {
    console.log('   ❌ 正在使用内存存储！');
  }
  
  if (content.includes('new DatabaseStorage()')) {
    console.log('   ✅ 正在使用数据库存储');
  }
  
  // 检查密码验证方式
  console.log('\n3. 检查密码验证方式...');
  if (content.includes('createHash("sha256")')) {
    console.log('   使用SHA256哈希');
  }
  if (content.includes('bcrypt')) {
    console.log('   使用bcrypt哈希');
  }
  
  console.log('\n=== 解决方案 ===');
  console.log('如果使用了内存存储，执行：');
  console.log('1. npm run build');
  console.log('2. 停止服务器 (Ctrl+C)');
  console.log('3. node dist/index.js (重启服务器)');
} else {
  console.log('\n❌ dist/index.js 不存在！');
  console.log('需要先编译：npm run build');
}