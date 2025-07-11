const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// 测试密码
const testPassword = '123456';

console.log('测试密码:', testPassword);
console.log('');

// 1. 生成SHA256哈希
const sha256Hash = crypto.createHash('sha256').update(testPassword).digest('hex');
console.log('SHA256哈希:', sha256Hash);
console.log('长度:', sha256Hash.length);
console.log('');

// 2. 生成bcrypt哈希
bcrypt.hash(testPassword, 10, (err, bcryptHash) => {
  if (err) {
    console.error('Bcrypt错误:', err);
    return;
  }
  
  console.log('Bcrypt哈希:', bcryptHash);
  console.log('长度:', bcryptHash.length);
  console.log('');
  
  // 3. 测试验证
  const dbHash = '$2b$10$N9qo8uLOickgx2ZMRZoEK.OuZjGdWfKGVqGkCaJ9GJhXiPiPMW9nFK';
  console.log('数据库中的哈希:', dbHash);
  
  // 验证密码
  bcrypt.compare(testPassword, dbHash, (err, result) => {
    if (err) {
      console.error('比较错误:', err);
      return;
    }
    console.log('密码123456是否匹配数据库哈希:', result);
  });
  
  // 测试其他常见密码
  const commonPasswords = ['admin', 'password', '12345678', 'casino888'];
  
  console.log('\n测试其他常见密码:');
  commonPasswords.forEach(pwd => {
    bcrypt.compare(pwd, dbHash, (err, result) => {
      if (result) {
        console.log(`✅ 密码 "${pwd}" 匹配!`);
      } else {
        console.log(`❌ 密码 "${pwd}" 不匹配`);
      }
    });
  });
});