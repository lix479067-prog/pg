import { getGameToken } from './gameIntegration';

// 测试获取游戏token
async function testToken() {
  try {
    console.log('开始测试获取游戏token...');
    const token = await getGameToken();
    console.log('获取token成功:', token);
  } catch (error) {
    console.error('测试失败:', error);
  }
}

testToken();