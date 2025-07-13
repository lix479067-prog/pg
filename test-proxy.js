// 测试代理连接的脚本
const axios = require('axios');

async function testProxy() {
  console.log('测试代理服务器连接...');
  
  try {
    // 1. 测试健康检查
    console.log('\n1. 测试健康检查:');
    const healthResponse = await axios.get('http://134.122.207.42:5000/health');
    console.log('健康检查响应:', healthResponse.data);
    
    // 2. 测试游戏API认证
    console.log('\n2. 测试游戏API认证:');
    const authResponse = await axios.post('http://134.122.207.42:5000/api/v2/auth/createtoken', {
      clientId: 'ZJngX8vQlvxuQa4S',
      clientSecret: 'Fk7g91cVs3Lm5yPx8hW4jZ6qRt2dN0aB'
    });
    console.log('认证响应:', authResponse.data);
    
    console.log('\n✅ 代理服务器工作正常！');
    console.log('游戏API可以通过固定IP访问了。');
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

testProxy();