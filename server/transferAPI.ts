import express, { Request, Response } from 'express';
import axios from 'axios';
import crypto from 'crypto';
import { getGameToken, isGameUserCreated, updateGameUserCache } from './gameIntegration';
import { storage } from './storage';

const router = express.Router();

const GOLDENGGATEX_API_URL = process.env.GOLDENGGATEX_API_URL || 'https://dcyqv8f2id.com/api/v2';

/**
 * 生成唯一的游戏用户标识
 * 使用用户名+时间戳的MD5哈希值前8位，确保唯一性
 * 避免与之前删除的测试用户ID冲突
 */
function generateGameUserCode(username: string): string {
  // 添加当前时间戳确保唯一性，避免与旧用户ID冲突
  const uniqueString = `${username}_${Date.now()}`;
  const hash = crypto.createHash('md5').update(uniqueString).digest('hex');
  return `u_${hash.substring(0, 8)}`;
}

/**
 * 创建游戏用户（Transfer模式）
 */
export async function createGameUser(username: string, userId?: number): Promise<boolean> {
  const userCode = generateGameUserCode(username);
  
  // 先检查缓存
  if (isGameUserCreated(username)) {
    console.log(`游戏用户 ${username} (${userCode}) 已在缓存中，跳过创建`);
    return true;
  }
  
  // 创建或更新用户游戏映射
  if (userId) {
    const { storage } = await import('./storage');
    await storage.createOrUpdateUserGameMapping(userId, username, userCode);
  }
  
  try {
    const token = await getGameToken();
    
    console.log(`尝试创建游戏用户: ${username} (${userCode})`);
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
    if (response.data.success) {
      // 创建成功，更新缓存
      updateGameUserCache(username, true);
      console.log(`游戏用户 ${username} 创建成功并已缓存`);
    }
    return response.data.success;
  } catch (error: any) {
    console.error('创建游戏用户失败:', error.response?.data || error.message);
    // 如果用户已存在（错误码1或1001），也返回true并缓存
    if (error.response?.data?.errorCode === 1 || error.response?.data?.errorCode === 1001) {
      console.log('用户已存在，更新缓存并继续处理');
      updateGameUserCache(username, true);
      return true;
    }
    return false;
  }
}

/**
 * 查询游戏余额（Transfer模式）
 */
export async function getGameBalance(username: string): Promise<number> {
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
    console.log('查询用户代码:', userCode);
    
    // 检查响应格式
    if (response.data.success && response.data.errorCode === 0) {
      const balance = response.data.message || response.data.balance || '0';
      console.log('解析后的余额:', balance);
      return parseFloat(balance);
    }
    
    // 如果用户不存在（errorCode: 2），尝试创建用户
    if (response.data.errorCode === 2) {
      console.log(`用户 ${userCode} 不存在，尝试创建...`);
      const created = await createGameUser(username);
      if (created) {
        // 创建成功后，新用户余额为0
        return 0;
      }
    }
    
    return 0;
  } catch (error: any) {
    console.error('查询游戏余额失败:', error.response?.data || error.message);
    return 0;
  }
}

/**
 * 转入余额到游戏（Transfer模式）
 */
export async function depositToGame(username: string, amount: number, orderNo?: string): Promise<boolean> {
  const userCode = generateGameUserCode(username);
  try {
    const token = await getGameToken();
    
    const requestBody: any = {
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
    console.log('转入用户代码:', userCode);
    console.log('转入金额:', amount);
    
    if (response.data.success && response.data.errorCode === 0) {
      // 转入成功后立即查询余额确认
      const newBalance = await getGameBalance(username);
      console.log('转入后游戏余额:', newBalance);
      return true;
    }
    
    return false;
  } catch (error: any) {
    console.error('转入余额失败:', error.response?.data || error.message);
    return false;
  }
}

/**
 * 从游戏提取余额（Transfer模式）
 */
export async function withdrawFromGame(username: string, amount: number, orderNo?: string): Promise<boolean> {
  const userCode = generateGameUserCode(username);
  try {
    const token = await getGameToken();
    
    const requestBody: any = {
      userCode,
      balance: amount
    };
    
    if (orderNo) {
      requestBody.orderNo = orderNo;
    }
    
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/user/withdraw`,
      requestBody,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('提取余额响应:', response.data);
    return response.data.success;
  } catch (error: any) {
    console.error('提取余额失败:', error.response?.data || error.message);
    return false;
  }
}

/**
 * 一键提取所有游戏余额
 */
export async function withdrawAllFromGame(username: string): Promise<number> {
  const userCode = generateGameUserCode(username);
  try {
    const token = await getGameToken();
    
    const response = await axios.post(
      `${GOLDENGGATEX_API_URL}/user/withdrawAll`,
      { userCode },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('提取所有余额响应:', response.data);
    return parseFloat(response.data.message || '0');
  } catch (error: any) {
    console.error('提取所有余额失败:', error.response?.data || error.message);
    return 0;
  }
}

// API路由 - 查询游戏余额
router.get('/game-balance', async (req: Request, res: Response) => {
  try {
    const { userId } = req.session;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // 使用统一的游戏用户标识
    const balance = await getGameBalance(user.username);
    res.json({ success: true, balance });
  } catch (error) {
    console.error('查询游戏余额错误:', error);
    res.status(500).json({ success: false, message: 'Failed to get game balance' });
  }
});

// API路由 - 转入余额
router.post('/deposit', async (req: Request, res: Response) => {
  try {
    const { userId } = req.session;
    const { amount } = req.body;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }
    
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // 检查余额是否足够
    const currentBalance = parseFloat(user.balance);
    if (currentBalance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance' });
    }
    
    // 先确保用户在游戏系统中存在
    const userCreated = await createGameUser(user.username);
    if (!userCreated) {
      console.error('创建游戏用户失败');
      // 不阻止转账，因为用户可能已存在
    }
    
    // 生成订单号
    const orderNo = `DEP${Date.now()}`;
    
    // 先扣除平台余额
    const newBalance = (currentBalance - amount).toFixed(2);
    await storage.updateUserBalance(user.id, newBalance);
    
    // 创建交易记录
    await storage.createCreditHistory({
      userId: user.id,
      amount: `-${amount}`,
      type: 'game_deposit',
      description: '转入游戏余额',
      balanceBefore: user.balance,
      balanceAfter: newBalance,
      relatedId: null
    });
    
    // 转入到游戏
    const success = await depositToGame(user.username, amount, orderNo);
    
    if (!success) {
      // 如果转入失败，退还余额
      await storage.updateUserBalance(user.id, user.balance);
      await storage.createCreditHistory({
        userId: user.id,
        amount: `${amount}`,
        type: 'game_deposit_failed',
        description: '转入游戏失败，退还余额',
        balanceBefore: newBalance,
        balanceAfter: user.balance,
        relatedId: null
      });
      return res.status(500).json({ success: false, message: 'Failed to deposit to game' });
    }
    
    res.json({ 
      success: true, 
      message: 'Deposit successful',
      platformBalance: parseFloat(newBalance),
      orderNo
    });
  } catch (error) {
    console.error('转入余额错误:', error);
    res.status(500).json({ success: false, message: 'Failed to deposit' });
  }
});

// API路由 - 提取余额
router.post('/withdraw', async (req: Request, res: Response) => {
  try {
    const { userId } = req.session;
    const { amount } = req.body;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // 不再需要单独的游戏用户标识变量
    
    // 生成订单号
    const orderNo = `WD${Date.now()}`;
    
    // 从游戏提取
    let withdrawAmount = amount;
    let success = false;
    
    if (amount && amount > 0) {
      // 提取指定金额
      success = await withdrawFromGame(user.username, amount, orderNo);
    } else {
      // 提取所有余额
      withdrawAmount = await withdrawAllFromGame(user.username);
      success = withdrawAmount > 0;
    }
    
    if (!success || withdrawAmount <= 0) {
      return res.status(500).json({ success: false, message: 'Failed to withdraw from game' });
    }
    
    // 增加平台余额
    const currentBalance = parseFloat(user.balance);
    const newBalance = (currentBalance + withdrawAmount).toFixed(2);
    await storage.updateUserBalance(user.id, newBalance);
    
    // 创建交易记录
    await storage.createCreditHistory({
      userId: user.id,
      amount: `${withdrawAmount}`,
      type: 'game_withdraw',
      description: '从游戏提取余额',
      balanceBefore: user.balance,
      balanceAfter: newBalance,
      relatedId: null
    });
    
    res.json({ 
      success: true, 
      message: 'Withdraw successful',
      platformBalance: parseFloat(newBalance),
      withdrawAmount,
      orderNo
    });
  } catch (error) {
    console.error('提取余额错误:', error);
    res.status(500).json({ success: false, message: 'Failed to withdraw' });
  }
});

export default router;