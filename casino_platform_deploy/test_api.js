require('dotenv').config();
const axios = require('axios');

const CLIENT_ID = process.env.GAME_CLIENT_ID || 'top0013-thb';
const CLIENT_SECRET = process.env.GAME_CLIENT_SECRET || 'kekNW92EmWcobibglYnTMNEbm9B5vjde';
const API_URL = process.env.GOLDENGGATEX_API_URL || 'https://dcyqv8f2id.com/api/v2';

console.log('测试游戏API连接...');
console.log('CLIENT_ID:', CLIENT_ID);
console.log('API_URL:', API_URL);
console.log('-------------------');

async function testAPI() {
  try {
    // 1. 测试获取token
    console.log('1. 测试获取Token...');
    const tokenResponse = await axios.post(`${API_URL}/auth/createtoken`, {
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET
    });
    
    console.log('✓ Token获取成功!');
    console.log('Token:', tokenResponse.data.token);
    const token = tokenResponse.data.token;
    
    // 2. 测试获取游戏列表
    console.log('\n2. 测试获取游戏列表...');
    const gamesResponse = await axios.get(`${API_URL}/games`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✓ 游戏列表获取成功!');
    console.log('游戏数量:', gamesResponse.data.games.length);
    
    // 3. 测试启动游戏
    if (gamesResponse.data.games.length > 0) {
      const firstGame = gamesResponse.data.games[0];
      console.log('\n3. 测试启动第一个游戏:', firstGame.gameName);
      
      const launchResponse = await axios.post(`${API_URL}/games/launch`, {
        gameCode: firstGame.gameCode,
        userName: 'test_user',
        sessionToken: token
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('✓ 游戏启动成功!');
      console.log('游戏URL:', launchResponse.data.url);
    }
    
  } catch (error) {
    console.error('\n✗ API测试失败!');
    console.error('错误信息:', error.message);
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('错误详情:', error.response.data);
    }
    
    console.log('\n可能的解决方案:');
    console.log('1. 检查.env文件中的API凭证是否正确');
    console.log('2. 确认您的服务器IP已添加到API白名单');
    console.log('3. 联系API提供商确认凭证是否有效');
  }
}

testAPI();