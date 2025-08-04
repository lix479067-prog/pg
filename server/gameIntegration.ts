import axios from 'axios';
import crypto from 'crypto';

// GoldenGateX API配置
const GOLDENGGATEX_API_URL = process.env.GOLDENGGATEX_API_URL || 'http://134.122.207.42:5000';
const CLIENT_ID = process.env.GAME_CLIENT_ID || 'top0013-thb';
const CLIENT_SECRET = process.env.GAME_CLIENT_SECRET || 'kekNW92EmWcobibglYnTMNEbm9B5vjde';

// Token缓存
let tokenCache: {
  token: string;
  expiration: number;
  usageCount: number;  // 添加使用计数
} | null = null;

// 防止并发请求的Promise
let tokenRequestPromise: Promise<string> | null = null;

// 最大使用次数
const MAX_TOKEN_USAGE = 400;

// 游戏用户创建状态缓存
const gameUserCache = new Map<string, {
  created: boolean;
  timestamp: number;
}>();

// 用户缓存有效期：24小时
const USER_CACHE_TTL = 24 * 60 * 60 * 1000;

// 清除token缓存
export function clearTokenCache() {
  tokenCache = null;
  console.log('Token缓存已清除');
}

// 检查游戏用户是否已创建
export function isGameUserCreated(username: string): boolean {
  const userCode = generateGameUserCode(username);
  const cached = gameUserCache.get(userCode);
  
  if (!cached) return false;
  
  // 检查缓存是否过期
  const age = Date.now() - cached.timestamp;
  if (age > USER_CACHE_TTL) {
    gameUserCache.delete(userCode);
    return false;
  }
  
  return cached.created;
}

// 更新游戏用户缓存状态
export function updateGameUserCache(username: string, created: boolean) {
  const userCode = generateGameUserCode(username);
  gameUserCache.set(userCode, {
    created,
    timestamp: Date.now()
  });
}

// 清除特定用户的缓存
export function clearGameUserCache(username?: string) {
  if (username) {
    const userCode = generateGameUserCode(username);
    gameUserCache.delete(userCode);
  } else {
    gameUserCache.clear();
  }
}

/**
 * 生成唯一的游戏用户标识
 * 使用用户名的MD5哈希值前8位，确保唯一性
 */
function generateGameUserCode(username: string): string {
  const hash = crypto.createHash('md5').update(username).digest('hex');
  return `u_${hash.substring(0, 8)}`;
}

/**
 * 获取GoldenGateX访问token
 * 实现了智能token缓存，避免频繁请求
 */
export async function getGameToken(): Promise<string> {
  const now = Date.now() / 1000;
  const REFRESH_THRESHOLD = 180; // 3分钟（180秒）
  
  // 1. 如果有正在进行的token请求，等待并共享结果
  if (tokenRequestPromise) {
    console.log('等待正在进行的token请求...');
    return await tokenRequestPromise;
  }
  
  // 2. 检查缓存的token是否还有效
  if (tokenCache && tokenCache.expiration > now) {
    const remainingTime = tokenCache.expiration - now;
    const shouldRefresh = remainingTime < REFRESH_THRESHOLD || tokenCache.usageCount >= MAX_TOKEN_USAGE;
    
    console.log(`使用缓存的token，剩余有效时间: ${Math.floor(remainingTime / 60)}分钟，使用次数: ${tokenCache.usageCount}`);
    
    // 3. 如果token即将过期或使用次数超限，触发新token请求
    if (shouldRefresh) {
      if (remainingTime < REFRESH_THRESHOLD) {
        console.log('Token即将过期（剩余不足3分钟），开始获取新token...');
      } else {
        console.log(`Token使用次数已达${tokenCache.usageCount}次，超过上限${MAX_TOKEN_USAGE}，开始获取新token...`);
      }
      // 异步获取新token，但返回当前仍有效的token
      tokenRequestPromise = requestNewToken().finally(() => {
        tokenRequestPromise = null;
      });
    }
    
    // 增加使用计数
    tokenCache.usageCount++;
    
    return tokenCache.token;
  }

  // 4. 需要立即获取新token
  console.log('Token已过期或不存在，获取新token...');
  tokenRequestPromise = requestNewToken();
  
  try {
    const token = await tokenRequestPromise;
    return token;
  } finally {
    tokenRequestPromise = null;
  }
}

/**
 * 请求新的token（内部方法）
 */
async function requestNewToken(): Promise<string> {
  try {
    console.log('正在请求新的token...');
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
      // 计算实际可用时间
      const now = Date.now() / 1000;
      const actualExpiration = response.data.expiration;
      const totalValidSeconds = actualExpiration - now;
      const totalValidMinutes = Math.floor(totalValidSeconds / 60);
      
      // 如果API给的有效期超过2小时，我们最多缓存2小时
      // 否则使用API给的完整时间
      const MAX_CACHE_SECONDS = 7200; // 2小时
      const cacheExpiration = Math.min(actualExpiration, now + MAX_CACHE_SECONDS);
      
      tokenCache = {
        token: response.data.token,
        expiration: cacheExpiration,
        usageCount: 0  // 初始化使用计数
      };
      
      const expirationDate = new Date(actualExpiration * 1000);
      const cacheMinutes = Math.floor((cacheExpiration - now) / 60);
      console.log(`获取游戏token成功`);
      console.log(`- API返回过期时间: ${expirationDate}`);
      console.log(`- API有效期: ${totalValidMinutes}分钟`);
      console.log(`- 实际缓存时间: ${cacheMinutes}分钟`);
      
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
  username: string,
  vendorCode: string = 'casino-evolution',
  language: string = 'zh-CN',
  lobbyUrl?: string,
  userId?: number
): Promise<string> {
  const userCode = generateGameUserCode(username);
  
  // 创建或更新用户游戏映射
  if (userId) {
    const { storage } = await import('./storage');
    await storage.createOrUpdateUserGameMapping(userId, username, userCode);
  }
  try {
    const token = await getGameToken();
    
    // 构建请求体
    const requestBody = {
      vendorCode,
      gameCode,
      userCode,
      language,
      lobbyUrl: lobbyUrl || `${process.env.REPLIT_DEV_DOMAIN || 'https://localhost:5000'}`,
      theme: 1, // 默认主题
      // 添加回调URL配置（如果游戏商支持）
      callbackUrl: `${process.env.REPLIT_DEV_DOMAIN || 'https://localhost:5000'}`,
      balanceUrl: `${process.env.REPLIT_DEV_DOMAIN || 'https://localhost:5000'}/api/balance`,
      transactionUrl: `${process.env.REPLIT_DEV_DOMAIN || 'https://localhost:5000'}/api/transaction`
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
      console.log('游戏启动请求:', requestBody);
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
export async function getGameList(vendorCode: string = "slot-pgsoft", language: string = "zh"): Promise<any[]> {
  try {
    const token = await getGameToken();
    const url = `${GOLDENGGATEX_API_URL}/games/list`;
    
    // 准备请求数据
    const requestData = {
      vendorCode: vendorCode,      // 供应商代码
      language: language            // 语言
    };
    
    // 记录请求信息
    console.log('=== 游戏列表API请求 ===');
    console.log('URL:', url);
    console.log('Method: POST');
    console.log('Headers:', {
      'Authorization': `Bearer ${token.substring(0, 20)}...`, // 只显示部分token
      'Content-Type': 'application/json'
    });
    console.log('Request Body:', JSON.stringify(requestData, null, 2));
    console.log('==================');
    
    try {
      const response = await axios.post(
        url,
        requestData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      // 记录响应信息
      console.log('=== 游戏列表API响应 ===');
      console.log('Status:', response.status);
      console.log('Status Text:', response.statusText);
      console.log('Response Headers:', response.headers);
      console.log('Response Data:', JSON.stringify(response.data, null, 2));
      console.log('==================');
      
      if (response.data.success && Array.isArray(response.data.message)) {
        return response.data.message; // 返回游戏列表
      } else {
        console.error('游戏列表API返回格式错误:', response.data);
        return [];
      }
    } catch (error: any) {
      // 记录错误详情
      console.error('=== 游戏列表API错误 ===');
      console.error('Error Type:', error.name);
      console.error('Error Message:', error.message);
      if (error.response) {
        console.error('Response Status:', error.response.status);
        console.error('Response Status Text:', error.response.statusText);
        console.error('Response Headers:', error.response.headers);
        console.error('Response Data:', JSON.stringify(error.response.data, null, 2));
      }
      console.error('Full Error:', error);
      console.error('==================');
      throw error;
    }
  } catch (error) {
    console.error('获取游戏列表失败:', error);
    throw error;
  }
}