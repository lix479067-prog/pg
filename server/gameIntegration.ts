import axios from 'axios';

// GoldenGateX API配置
const GOLDENGGATEX_API_URL = process.env.GOLDENGGATEX_API_URL || 'https://dcyqv8f2id.com/api/v2';
const CLIENT_ID = process.env.GAME_CLIENT_ID!;
const CLIENT_SECRET = process.env.GAME_CLIENT_SECRET!;

// Token缓存
let tokenCache: {
  token: string;
  expiration: number;
} | null = null;

/**
 * 获取GoldenGateX访问token
 * 实现了token缓存，避免频繁请求
 */
export async function getGameToken(): Promise<string> {
  // 检查缓存的token是否还有效
  if (tokenCache && tokenCache.expiration > Date.now() / 1000) {
    return tokenCache.token;
  }

  try {
    // 请求新的token
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/auth/createtoken`,
      {
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': '*/*'
        }
      }
    );
    
    console.log('Token请求响应:', response.data);

    if (response.data && response.data.token) {
      // 缓存token，提前5分钟过期以确保安全
      tokenCache = {
        token: response.data.token,
        expiration: response.data.expiration - 300
      };
      
      console.log('获取游戏token成功，过期时间:', new Date(response.data.expiration * 1000));
      return response.data.token;
    } else {
      throw new Error('Invalid token response');
    }
  } catch (error: any) {
    console.error('获取游戏token失败:', error.response?.data || error.message);
    console.error('请求详情:', {
      url: `${GOLDENGGATEX_API_URL}/auth/createtoken`,
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET,
      status: error.response?.status,
      statusText: error.response?.statusText
    });
    throw new Error('Failed to get game token');
  }
}

/**
 * 生成游戏启动URL
 * @param gameCode 游戏代码
 * @param userCode 用户标识符
 * @param vendorCode 供应商代码（可选，默认使用casino-evolution）
 * @param language 语言设置（默认中文）
 * @param lobbyUrl 大厅URL（可选）
 * @returns 游戏URL
 */
export async function generateGameUrl(
  gameCode: string,
  userCode: string,
  vendorCode: string = 'casino-evolution',
  language: string = 'zh-CN',
  lobbyUrl?: string
): Promise<string> {
  try {
    const token = await getGameToken();
    
    // 构建请求体
    const requestBody = {
      vendorCode,
      gameCode,
      userCode,
      language,
      lobbyUrl: lobbyUrl || `${process.env.REPLIT_DEV_DOMAIN || 'https://localhost:5000'}`,
      theme: 1 // 默认主题
    };
    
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
    
    if (response.data.success && response.data.message) {
      console.log('游戏URL生成成功:', response.data.message);
      return response.data.message; // message字段包含游戏URL
    } else {
      throw new Error(response.data.message || 'Failed to generate game URL');
    }
  } catch (error: any) {
    console.error('生成游戏URL失败:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || '生成游戏URL失败');
  }
}

/**
 * 获取游戏列表
 */
export async function getGameList(): Promise<any[]> {
  try {
    const token = await getGameToken();
    
    // TODO: 实现获取游戏列表的API调用
    // 这里需要等待看到具体的API文档
    
    return [];
  } catch (error) {
    console.error('获取游戏列表失败:', error);
    throw error;
  }
}