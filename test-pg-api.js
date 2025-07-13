import axios from 'axios';

async function testPGGames() {
  try {
    // 使用我们代理服务器的地址
    const proxyUrl = 'http://134.122.207.42:5000';
    
    console.log('=== 测试PG游戏API ===');
    console.log('代理服务器地址:', proxyUrl);
    
    // 1. 获取token
    console.log('\n1. 获取Token...');
    const tokenResponse = await axios.post(
      `${proxyUrl}/auth/createtoken`,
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
    
    console.log('Token获取成功!');
    const token = tokenResponse.data.token;
    console.log('Token (前20字符):', token.substring(0, 20) + '...');
    
    // 2. 获取PG游戏列表
    console.log('\n2. 获取PG游戏列表...');
    const gamesResponse = await axios.post(
      `${proxyUrl}/games/list`,
      {
        vendorCode: "slot-pgsoft",
        language: "zh"
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('游戏列表获取成功!');
    console.log('游戏数量:', gamesResponse.data.message?.length || 0);
    if (gamesResponse.data.message && gamesResponse.data.message.length > 0) {
      console.log('\n前3个游戏:');
      gamesResponse.data.message.slice(0, 3).forEach((game, idx) => {
        console.log(`${idx + 1}. ${game.gameName} (${game.gameCode})`);
      });
    }
    
    // 3. 测试其他供应商
    console.log('\n3. 测试获取JILI游戏...');
    const jiliResponse = await axios.post(
      `${proxyUrl}/games/list`,
      {
        vendorCode: "slot-jili",
        language: "zh"
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('JILI游戏数量:', jiliResponse.data.message?.length || 0);
    
    // 4. 打印API端点信息
    console.log('\n=== API端点信息 ===');
    console.log('我们使用的代理地址:', proxyUrl);
    console.log('代理转发到的真实API: 需要查看代理服务器配置');
    console.log('文档中提到的API: https://dcyqv8f2id.com/api/v2');
    
  } catch (error) {
    console.error('\n=== 错误 ===');
    console.error('错误信息:', error.message);
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

testPGGames();