const axios = require('axios');
const crypto = require('crypto');

// 游戏API配置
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
  const userCode = generateGameUserCode(username);
  
  // 保存用户映射关系
  if (userId && global.storage) {
    await global.storage.createOrUpdateUserGameMapping(userId, username, userCode);
  }
  
  try {
    const token = await getGameToken();
    
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/user/create`,
      { userCode },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('创建游戏用户响应:', response.data);
    return response.data.success;
  } catch (error) {
    console.error('创建游戏用户失败:', error.response?.data || error.message);
    // 如果用户已存在，也返回true
    if (error.response?.data?.errorCode === 1 || error.response?.data?.errorCode === 1001) {
      console.log('用户已存在，继续处理');
      return true;
    }
    return false;
  }
}

/**
 * 查询游戏余额
 */
async function getGameBalance(username) {
  const userCode = generateGameUserCode(username);
  try {
    const token = await getGameToken();
    
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/user/balance`,
      { userCode },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('游戏余额查询响应:', response.data);
    
    if (response.data.success && response.data.errorCode === 0) {
      const balance = response.data.message || response.data.balance || '0';
      return parseFloat(balance);
    }
    
    // 如果用户不存在，尝试创建用户
    if (response.data.errorCode === 2) {
      console.log(`用户 ${userCode} 不存在，尝试创建...`);
      const created = await createGameUser(username);
      if (created) {
        return 0;
      }
    }
    
    return 0;
  } catch (error) {
    console.error('查询游戏余额失败:', error.response?.data || error.message);
    return 0;
  }
}

/**
 * 转入余额到游戏
 */
async function depositToGame(username, amount, orderNo) {
  const userCode = generateGameUserCode(username);
  try {
    const token = await getGameToken();
    
    const requestBody = {
      userCode,
      balance: amount
    };
    
    if (orderNo) {
      requestBody.orderNo = orderNo;
    }
    
    console.log('转入余额请求:', {
      url: `${GOLDENGGATEX_API_URL}/user/deposit`,
      userCode,
      amount,
      orderNo
    });
    
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/user/deposit`,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('转入余额响应:', response.data);
    
    if (response.data.success && response.data.errorCode === 0) {
      return true;
    }
    
    // 如果用户不存在，先创建用户
    if (response.data.errorCode === 2) {
      console.log(`用户 ${userCode} 不存在，尝试创建...`);
      const created = await createGameUser(username);
      if (created) {
        // 重新尝试转入
        const retryResponse = await axios.post(
          `${GOLDENGGATEX_API_URL}/user/deposit`,
          requestBody,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        return retryResponse.data.success && retryResponse.data.errorCode === 0;
      }
    }
    
    return false;
  } catch (error) {
    console.error('转入余额失败:', error.response?.data || error.message);
    return false;
  }
}

/**
 * 从游戏提取余额
 */
async function withdrawFromGame(username, amount, orderNo) {
  const userCode = generateGameUserCode(username);
  try {
    const token = await getGameToken();
    
    const requestBody = {
      userCode,
      balance: amount
    };
    
    if (orderNo) {
      requestBody.orderNo = orderNo;
    }
    
    console.log('提取余额请求:', {
      url: `${GOLDENGGATEX_API_URL}/user/withdrawal`,
      userCode,
      amount,
      orderNo
    });
    
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/user/withdrawal`,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('提取余额响应:', response.data);
    
    return response.data.success && response.data.errorCode === 0;
  } catch (error) {
    console.error('提取余额失败:', error.response?.data || error.message);
    return false;
  }
}

/**
 * 生成游戏启动URL
 */
async function generateGameUrl(gameCode, username, vendorCode = 'casino-evolution', language = 'zh-CN', lobbyUrl, userId) {
  const userCode = generateGameUserCode(username);
  
  try {
    const token = await getGameToken();
    
    // 使用实际的服务器地址
    const actualLobbyUrl = lobbyUrl || `http://${process.env.SERVER_HOST || 'localhost'}:${process.env.PORT || 5000}`;
    
    // 构建请求体
    const requestBody = {
      vendorCode,
      gameCode,
      userCode,
      language,
      lobbyUrl: actualLobbyUrl,
      theme: 1,
      callbackUrl: actualLobbyUrl,
      balanceUrl: `${actualLobbyUrl}/api/balance`,
      transactionUrl: `${actualLobbyUrl}/api/transaction`
    };
    
    console.log('游戏启动请求:', {
      url: `${GOLDENGGATEX_API_URL}/game/launch-url`,
      ...requestBody
    });
    
    // 调用游戏启动API
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/game/launch-url`,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('游戏启动响应:', response.data);
    
    if (response.data.success && response.data.message) {
      return response.data.message; // message字段包含游戏URL
    } else {
      throw new Error(response.data.message || 'Failed to generate game URL');
    }
  } catch (error) {
    console.error('生成游戏URL失败:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || '生成游戏URL失败');
  }
}

/**
 * 启动游戏（兼容旧接口）
 */
async function launchGame(username, gameCode, isDemo = false, isMobile = false) {
  const userCode = generateGameUserCode(username);
  try {
    const token = await getGameToken();
    
    const requestBody = {
      userCode,
      gameCode,
      gameType: isDemo ? '2' : '1',
      platform: isMobile ? '2' : '1',
      lang: 'zh-CN'
    };
    
    console.log('启动游戏请求（旧接口）:', {
      url: `${GOLDENGGATEX_API_URL}/game/login`,
      ...requestBody
    });
    
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/game/login`,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('启动游戏响应:', response.data);
    
    if (response.data.success && response.data.gameUrl) {
      return {
        success: true,
        gameUrl: response.data.gameUrl
      };
    }
    
    // 如果用户不存在，先创建用户
    if (response.data.errorCode === 2) {
      console.log(`用户 ${userCode} 不存在，尝试创建...`);
      const created = await createGameUser(username);
      if (created) {
        // 重新尝试启动游戏
        const retryResponse = await axios.post(
          `${GOLDENGGATEX_API_URL}/game/login`,
          requestBody,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        
        if (retryResponse.data.success && retryResponse.data.gameUrl) {
          return {
            success: true,
            gameUrl: retryResponse.data.gameUrl
          };
        }
      }
    }
    
    return {
      success: false,
      message: response.data.message || '启动游戏失败'
    };
  } catch (error) {
    console.error('启动游戏失败:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || '启动游戏失败'
    };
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
    console.log('请求方法: GET');
    console.log('请求头:', {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
    console.log('API Base URL:', GOLDENGGATEX_API_URL);
    console.log('Token:', token ? '已获取' : '未获取');
    
    const response = await axios.get(
      requestUrl,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('响应状态码:', response.status);
    console.log('响应数据:', JSON.stringify(response.data, null, 2));
    
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    
    return [];
  } catch (error) {
    console.error('=== 获取游戏列表错误详情 ===');
    console.error('错误状态码:', error.response?.status);
    console.error('错误响应:', JSON.stringify(error.response?.data, null, 2));
    console.error('错误信息:', error.message);
    console.error('请求配置:', error.config);
    return [];
  }
}

module.exports = {
  getGameToken,
  generateGameUserCode,
  generateGameUrl,
  createGameUser,
  getGameBalance,
  depositToGame,
  withdrawFromGame,
  launchGame,
  getGameList
};