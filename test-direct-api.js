import axios from 'axios';

async function testDirectAPI() {
  try {
    // 测试文档中的API端点
    const apiUrl = 'https://dcyqv8f2id.com/api/v2';
    
    console.log('Testing API endpoint:', apiUrl);
    
    // 1. 获取token
    const tokenResponse = await axios.post(
      `${apiUrl}/auth/createtoken`,
      {
        clientId: process.env.GAME_CLIENT_ID,
        clientSecret: process.env.GAME_CLIENT_SECRET
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': '*/*'
        }
      }
    );
    
    console.log('\n=== Token Response ===');
    console.log('Success:', !!tokenResponse.data.token);
    console.log('Token (first 20 chars):', tokenResponse.data.token?.substring(0, 20) + '...');
    
    // 2. 测试API状态
    const statusResponse = await axios.get(`${apiUrl}/status`);
    console.log('\n=== API Status ===');
    console.log(statusResponse.data);
    
  } catch (error) {
    console.error('\n=== Error ===');
    console.error('Error:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    }
  }
}

testDirectAPI();