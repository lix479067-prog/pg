const crypto = require('crypto');

// 测试不同的密码哈希方式
const password = '123456';

// SHA256 哈希（当前代码使用的）
const sha256Hash = crypto.createHash('sha256').update(password).digest('hex');
console.log('SHA256 哈希结果:', sha256Hash);

// 如果您知道数据库中admin用户的密码哈希值，可以在这里比较
// 例如：检查数据库中的密码是否匹配SHA256哈希

console.log('\n请执行以下SQL查询来检查admin用户的密码哈希：');
console.log("SELECT username, password FROM users WHERE username = 'admin';");
console.log('\n然后比较数据库中的密码哈希是否等于:', sha256Hash);