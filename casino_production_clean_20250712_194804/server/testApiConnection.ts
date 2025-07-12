import axios from 'axios';

// 测试API连接
async function testApiConnection() {
  const API_URL = process.env.GOLDENGGATEX_API_URL || 'https://dcyqv8f2id.com/api/v2';
  const CLIENT_ID = process.env.GAME_CLIENT_ID!;
  const CLIENT_SECRET = process.env.GAME_CLIENT_SECRET!;

  console.log('测试API连接参数:');
  console.log('URL:', API_URL);
  console.log('CLIENT_ID:', CLIENT_ID);
  console.log('CLIENT_SECRET:', CLIENT_SECRET);

  try {
    // 测试基本连接
    console.log('\n1. 测试基本连接...');
    const response = await axios.get(API_URL, {
      timeout: 5000,
      validateStatus: () => true
    });
    console.log('基本连接状态:', response.status);
    console.log('基本连接响应头:', response.headers);

    // 测试认证接口
    console.log('\n2. 测试认证接口...');
    const authResponse = await axios.post(
      `${API_URL}/auth/createtoken`,
      {
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': '*/*'
        },
        timeout: 10000,
        validateStatus: () => true
      }
    );
    
    console.log('认证响应状态:', authResponse.status);
    console.log('认证响应头:', authResponse.headers);
    console.log('认证响应数据:', authResponse.data);
    
  } catch (error: any) {
    console.error('连接测试失败:', error.message);
    if (error.response) {
      console.error('错误响应:', error.response.data);
      console.error('错误状态:', error.response.status);
    }
  }
}

testApiConnection();