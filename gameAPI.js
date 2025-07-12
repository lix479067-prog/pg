const axios = require('axios');

// 配置
const GAME_CLIENT_ID = process.env.GAME_CLIENT_ID || 'your_client_id';
const GAME_CLIENT_SECRET = process.env.GAME_CLIENT_SECRET || 'your_client_secret';
const API_BASE_URL = `http://${process.env.SERVER_HOST || '134.122.207.42'}:${process.env.PORT || '5000'}`;

console.log('游戏API配置:', {
  API_BASE_URL,
  CLIENT_ID: GAME_CLIENT_ID
});

// 获取游戏认证Token
async function getGameToken() {
  try {
    console.log('正在获取游戏Token...');
    const response = await axios.post(`${API_BASE_URL}/game/auth/token`, {
      clientId: GAME_CLIENT_ID,
      clientSecret: GAME_CLIENT_SECRET
    });
    console.log('Token获取成功');
    return response.data.token;
  } catch (error) {
    console.error('获取Token失败:', error.message);
    if (error.response) {
      console.error('响应数据:', error.response.data);
    }
    throw error;
  }
}

// 生成唯一的游戏用户标识
function generateGameUserCode(username) {
  const crypto = require('crypto');
  const hash = crypto.createHash('md5').update(username).digest('hex');
  return `u_${hash.substring(0, 8)}`;
}

// 创建游戏用户
async function createGameUser(username, userId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    console.log('创建游戏用户:', { username, gameUserCode });
    
    const response = await axios.post(`${API_BASE_URL}/game/user/create`, {
      userCode: gameUserCode,
      userName: username,
      currency: 'CNY'
    }, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    return response.data;
  } catch (error) {
    console.error('创建用户失败:', error.message);
    throw error;
  }
}

// 查询游戏余额
async function getGameBalance(username) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    const response = await axios.get(`${API_BASE_URL}/game/user/balance`, {
      params: { userCode: gameUserCode },
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    return response.data.balance || 0;
  } catch (error) {
    console.error('查询余额失败:', error.message);
    return 0;
  }
}

// 转入游戏
async function depositToGame(username, amount, orderId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    const response = await axios.post(`${API_BASE_URL}/game/user/deposit`, {
      userCode: gameUserCode,
      amount: amount,
      orderId: orderId
    }, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    return response.data;
  } catch (error) {
    console.error('转入失败:', error.message);
    throw error;
  }
}

// 转出游戏
async function withdrawFromGame(username, amount, orderId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    const response = await axios.post(`${API_BASE_URL}/game/user/withdraw`, {
      userCode: gameUserCode,
      amount: amount,
      orderId: orderId
    }, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    return response.data;
  } catch (error) {
    console.error('转出失败:', error.message);
    throw error;
  }
}

// 生成游戏启动URL
async function generateGameUrl(gameCode, username, vendorCode = 'casino-evolution', language = 'zh-CN', lobbyUrl, userId) {
  try {
    const token = await getGameToken();
    const gameUserCode = generateGameUserCode(username);
    
    await createGameUser(username, userId);
    
    const response = await axios.post(`${API_BASE_URL}/game/launch`, {
      userCode: gameUserCode,
      gameCode: gameCode,
      vendorCode: vendorCode,
      language: language,
      lobbyUrl: lobbyUrl || `http://${process.env.SERVER_HOST || '134.122.207.42'}`
    }, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    return response.data.gameUrl;
  } catch (error) {
    console.error('生成游戏URL失败:', error.message);
    throw error;
  }
}

// 启动游戏（兼容旧接口）
async function launchGame(username, gameCode, isDemo = false, isMobile = false) {
  try {
    const lobbyUrl = `http://${process.env.SERVER_HOST || '134.122.207.42'}`;
    const gameUrl = await generateGameUrl(gameCode, username, 'casino-evolution', 'zh-CN', lobbyUrl);
    return { gameUrl };
  } catch (error) {
    console.error('启动游戏失败:', error.message);
    throw error;
  }
}

// 获取游戏列表
async function getGameList() {
  try {
    const token = await getGameToken();
    const response = await axios.get(`${API_BASE_URL}/game/list`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return response.data.games || [];
  } catch (error) {
    console.error('获取游戏列表失败:', error.message);
    return [];
  }
}

// 导出模块
module.exports = {
  getGameToken,
  createGameUser,
  getGameBalance,
  depositToGame,
  withdrawFromGame,
  generateGameUrl,
  launchGame,
  getGameList
};