require('dotenv').config();
const axios = require('axios');

const CLIENT_ID = process.env.GAME_CLIENT_ID || 'top0013-thb';
const CLIENT_SECRET = process.env.GAME_CLIENT_SECRET || 'kekNW92EmWcobibglYnTMNEbm9B5vjde';
const API_URL = process.env.GOLDENGGATEX_API_URL || 'https://dcyqv8f2id.com/api/v2';

console.log('===== 完整API测试 =====');
console.log('CLIENT_ID:', CLIENT_ID);
console.log('API_URL:', API_URL);
console.log('===================\n');

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testAPI() {
  let token = null;
  
  try {
    // 1. 测试获取Token
    console.log('步骤1: 获取API Token...');
    const tokenResponse = await axios.post(`${API_URL}/auth/createtoken`, {
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET
    });
    
    if (tokenResponse.data.success) {
      console.log('✓ Token获取成功!');
      token = tokenResponse.data.token;
      console.log('Token前20字符:', token.substring(0, 20) + '...');
    } else {
      throw new Error('Token获取失败: ' + JSON.stringify(tokenResponse.data));
    }
    
    await delay(1000);
    
    // 2. 测试获取游戏列表
    console.log('\n步骤2: 获取游戏列表...');
    const gamesResponse = await axios.post(
      `${API_URL}/games`, 
      {
        vendorCode: 'casino-evolution',
        agentCode: 'casino888',
        siteCode: 'W001'
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (gamesResponse.data.success && Array.isArray(gamesResponse.data.message)) {
      console.log('✓ 游戏列表获取成功!');
      console.log('游戏数量:', gamesResponse.data.message.length);
      
      // 显示前3个游戏
      if (gamesResponse.data.message.length > 0) {
        console.log('\n前3个游戏:');
        gamesResponse.data.message.slice(0, 3).forEach((game, index) => {
          console.log(`${index + 1}. ${game.gameName} (${game.gameCode})`);
        });
      }
    } else {
      throw new Error('游戏列表获取失败: ' + JSON.stringify(gamesResponse.data));
    }
    
    await delay(1000);
    
    // 3. 测试游戏启动URL生成
    if (gamesResponse.data.message.length > 0) {
      console.log('\n步骤3: 测试游戏启动...');
      const firstGame = gamesResponse.data.message[0];
      console.log('测试游戏:', firstGame.gameName);
      
      const launchResponse = await axios.post(
        `${API_URL}/game/launch-url`,
        {
          vendorCode: 'casino-evolution',
          gameCode: firstGame.gameCode,
          userCode: 'u_test123',
          language: 'zh-CN',
          lobbyUrl: 'https://dfh123.xyz',
          theme: 1
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('游戏启动响应:', JSON.stringify(launchResponse.data, null, 2));
      
      if (launchResponse.data.success && launchResponse.data.message) {
        console.log('✓ 游戏URL生成成功!');
        console.log('游戏URL:', launchResponse.data.message);
      } else {
        console.log('✗ 游戏启动失败:', launchResponse.data);
      }
    }
    
    console.log('\n===== 测试完成 =====');
    console.log('所有API端点都可以访问，您的白名单配置正确！');
    
  } catch (error) {
    console.error('\n✗ API测试失败!');
    console.error('错误类型:', error.name);
    console.error('错误信息:', error.message);
    
    if (error.response) {
      console.error('\n响应详情:');
      console.error('状态码:', error.response.status);
      console.error('状态文本:', error.response.statusText);
      console.error('响应数据:', JSON.stringify(error.response.data, null, 2));
      
      if (error.response.status === 401) {
        console.error('\n可能的原因:');
        console.error('1. API凭证不正确');
        console.error('2. Token已过期');
        console.error('3. 服务器IP未加入白名单');
      }
    }
    
    console.log('\n===== 故障排查建议 =====');
    console.log('1. 确认.env文件中的API凭证:');
    console.log('   GAME_CLIENT_ID=top0013-thb');
    console.log('   GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde');
    console.log('   GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2');
    console.log('2. 确认您的Windows服务器外网IP已添加到API白名单');
    console.log('3. 使用 curl http://ipinfo.io/ip 查看服务器IP');
    console.log('4. 联系API提供商确认白名单配置');
  }
}

// 运行测试
testAPI().catch(console.error);