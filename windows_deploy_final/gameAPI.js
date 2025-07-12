const axios = require('axios');
const crypto = require('crypto');

// 游戏API配置 - 使用正确的完整API URL
const GOLDENGGATEX_API_URL = process.env.GOLDENGGATEX_API_URL || 'https://dcyqv8f2id.com/api/v2';
const GAME_CLIENT_ID = process.env.GAME_CLIENT_ID;
const GAME_CLIENT_SECRET = process.env.GAME_CLIENT_SECRET;

// Token缓存
let tokenCache = {
  token: null,
  expiresAt: 0
};

/**
 * 获取游戏认证Token
 */
async function getGameToken() {
  // 检查缓存的token是否还有效
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  try {
    const requestUrl = `${GOLDENGGATEX_API_URL}/gametoken`;
    const requestBody = {
      clientId: GAME_CLIENT_ID,
      clientSecret: GAME_CLIENT_SECRET
    };
    
    console.log('=== 获取Token请求详情 ===');
    console.log('请求URL:', requestUrl);
    console.log('请求方法: POST');
    console.log('请求头:', {
      'Content-Type': 'application/json'
    });
    console.log('请求体:', JSON.stringify(requestBody, null, 2));
    
    const response = await axios.post(
      requestUrl,
      requestBody,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('响应状态码:', response.status);
    console.log('响应数据:', JSON.stringify(response.data, null, 2));

    if (response.data.success && response.data.token) {
      tokenCache.token = response.data.token;
      // Token有效期设置为55分钟（假设token有效期为1小时）
      tokenCache.expiresAt = Date.now() + 55 * 60 * 1000;
      return response.data.token;
    }

    throw new Error('获取token失败');
  } catch (error) {
    console.error('=== 获取Token错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', error.response?.data);
    console.error('错误信息:', error.message);
    console.error('完整错误:', error);
    throw error;
  }
}

/**
 * 生成唯一的游戏用户标识
 */
function generateGameUserCode(username) {
  const hash = crypto.createHash('md5').update(username).digest('hex');
  return `u_${hash.substring(0, 8)}`;
}

/**
 * 创建游戏用户
 */
async function createGameUser(username, userId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    const requestUrl = `${GOLDENGGATEX_API_URL}/user/create`;
    const requestBody = {
      userCode: gameUserCode,
      userName: username,
      currency: 'CNY'
    };
    
    console.log('=== 创建用户请求详情 ===');
    console.log('请求URL:', requestUrl);
    console.log('请求体:', JSON.stringify(requestBody, null, 2));
    console.log('Authorization:', `Bearer ${token}`);
    
    const response = await axios.post(
      requestUrl,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('创建用户响应:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('=== 创建用户错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', error.response?.data);
    console.error('错误信息:', error.message);
    throw error;
  }
}

/**
 * 查询游戏余额
 */
async function getGameBalance(username) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    const requestUrl = `${GOLDENGGATEX_API_URL}/user/balance`;
    
    console.log('=== 查询余额请求详情 ===');
    console.log('请求URL:', requestUrl);
    console.log('用户代码:', gameUserCode);
    console.log('Authorization:', `Bearer ${token}`);
    
    const response = await axios.get(requestUrl, {
      params: { userCode: gameUserCode },
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('查询余额响应:', JSON.stringify(response.data, null, 2));
    return response.data.balance || 0;
  } catch (error) {
    console.error('=== 查询余额错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', error.response?.data);
    console.error('错误信息:', error.message);
    return 0;
  }
}

/**
 * 转入游戏
 */
async function depositToGame(username, amount, orderId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    const requestUrl = `${GOLDENGGATEX_API_URL}/user/deposit`;
    const requestBody = {
      userCode: gameUserCode,
      amount: amount,
      orderId: orderId
    };
    
    console.log('=== 转入游戏请求详情 ===');
    console.log('请求URL:', requestUrl);
    console.log('请求体:', JSON.stringify(requestBody, null, 2));
    console.log('Authorization:', `Bearer ${token}`);
    
    const response = await axios.post(
      requestUrl,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('转入游戏响应:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('=== 转入游戏错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', error.response?.data);
    console.error('错误信息:', error.message);
    throw error;
  }
}

/**
 * 转出游戏
 */
async function withdrawFromGame(username, amount, orderId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    const requestUrl = `${GOLDENGGATEX_API_URL}/user/withdraw`;
    const requestBody = {
      userCode: gameUserCode,
      amount: amount,
      orderId: orderId
    };
    
    console.log('=== 转出游戏请求详情 ===');
    console.log('请求URL:', requestUrl);
    console.log('请求体:', JSON.stringify(requestBody, null, 2));
    console.log('Authorization:', `Bearer ${token}`);
    
    const response = await axios.post(
      requestUrl,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('转出游戏响应:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('=== 转出游戏错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', error.response?.data);
    console.error('错误信息:', error.message);
    throw error;
  }
}

/**
 * 生成游戏启动URL
 */
async function generateGameUrl(gameCode, username, vendorCode = 'casino-evolution', language = 'zh-CN', lobbyUrl, userId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    // 确保用户存在
    await createGameUser(username, userId);
    
    const requestUrl = `${GOLDENGGATEX_API_URL}/game/launch`;
    const requestBody = {
      userCode: gameUserCode,
      gameCode: gameCode,
      vendorCode: vendorCode,
      language: language,
      lobbyUrl: lobbyUrl || 'https://yoursite.com'
    };
    
    console.log('=== 生成游戏URL请求详情 ===');
    console.log('请求URL:', requestUrl);
    console.log('请求体:', JSON.stringify(requestBody, null, 2));
    console.log('Authorization:', `Bearer ${token}`);
    
    const response = await axios.post(
      requestUrl,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('生成游戏URL响应:', JSON.stringify(response.data, null, 2));
    return response.data.gameUrl;
  } catch (error) {
    console.error('=== 生成游戏URL错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', error.response?.data);
    console.error('错误信息:', error.message);
    throw error;
  }
}

/**
 * 启动游戏（兼容旧接口）
 */
async function launchGame(username, gameCode, isDemo = false, isMobile = false) {
  try {
    const lobbyUrl = 'https://yoursite.com'; // 替换为实际的大厅URL
    const gameUrl = await generateGameUrl(gameCode, username, 'casino-evolution', 'zh-CN', lobbyUrl);
    return { gameUrl };
  } catch (error) {
    console.error('启动游戏失败:', error.message);
    throw error;
  }
}

/**
 * 获取游戏列表
 */
async function getGameList() {
  try {
    const token = await getGameToken();
    
    const requestUrl = `${GOLDENGGATEX_API_URL}/game/list`;
    
    console.log('=== 获取游戏列表请求详情 ===');
    console.log('请求URL:', requestUrl);
    console.log('Authorization:', `Bearer ${token}`);
    
    const response = await axios.get(requestUrl, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('获取游戏列表响应:', JSON.stringify(response.data, null, 2));
    return response.data.games || [];
  } catch (error) {
    console.error('=== 获取游戏列表错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', error.response?.data);
    console.error('错误信息:', error.message);
    return [];
  }
}

module.exports = {
  getGameToken,
  generateGameUserCode,
  createGameUser,
  getGameBalance,
  depositToGame,
  withdrawFromGame,
  generateGameUrl,
  launchGame,
  getGameList
};