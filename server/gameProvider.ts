import { Router, Request, Response } from "express";
import { storage } from "./storage";

const router = Router();

// Basic Auth中间件
function basicAuth(req: Request, res: Response, next: Function) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
      errorCode: 401
    });
  }

  // 解码Basic Auth
  const base64Credentials = authHeader.split(' ')[1];
  const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
  const [clientId, clientSecret] = credentials.split(':');
  
  // TODO: 验证clientId和clientSecret
  // 暂时使用硬编码的值，实际应该从环境变量或数据库获取
  const validClientId = process.env.GAME_CLIENT_ID || "your_client_id";
  const validClientSecret = process.env.GAME_CLIENT_SECRET || "your_client_secret";
  
  if (clientId !== validClientId || clientSecret !== validClientSecret) {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials",
      errorCode: 401
    });
  }
  
  next();
}

// Balance接口 - 查询玩家余额
router.post('/api/balance', basicAuth, async (req: Request, res: Response) => {
  try {
    const { userCode } = req.body;
    
    console.log('=== 余额查询请求 ===');
    console.log('UserCode:', userCode);
    console.log('请求体:', req.body);
    console.log('请求头:', req.headers);
    console.log('==================');
    
    if (!userCode) {
      console.error('错误: 缺少userCode');
      return res.status(400).json({
        success: false,
        message: "Missing userCode",
        errorCode: 400
      });
    }
    
    // 根据userCode查找用户
    // userCode是MD5哈希格式，需要通过gameTransactions表查找对应的userId
    const transaction = await storage.getTransactionByUserCode(userCode);
    let user = null;
    
    if (transaction && transaction.userId) {
      user = await storage.getUser(transaction.userId);
    }
    
    if (!user) {
      console.error('用户不存在:', userCode);
      return res.status(404).json({
        success: false,
        message: "User not found",
        errorCode: 404
      });
    }
    
    console.log('找到用户:', {
      id: user.id,
      username: user.username,
      balance: user.balance
    });
    
    // 返回用户余额
    const responseData = {
      success: true,
      message: parseFloat(user.balance), // 余额作为数字返回
      errorCode: 0
    };
    
    console.log('余额查询响应:', responseData);
    console.log('==================');
    
    res.json(responseData);
    
  } catch (error) {
    console.error("Balance API error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      errorCode: 500
    });
  }
});

// Transaction接口 - 处理下注和派彩
router.post('/api/transaction', basicAuth, async (req: Request, res: Response) => {
  try {
    const {
      userCode,
      vendorCode,
      gameCode,
      historyId,
      roundId,
      gameType,
      transactionCode,
      isFinished,
      isCanceled,
      amount,
      detail,
      createdAt,
      gameName
    } = req.body;

    console.log('收到交易请求:', {
      userCode,
      vendorCode,
      gameCode,
      amount,
      transactionCode,
      isFinished,
      isCanceled
    });

    // 查找用户
    const user = await storage.getUserByUsername(userCode);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'USER_NOT_FOUND',
        errorCode: 1
      });
    }

    // 检查交易是否重复
    const existingTransaction = await storage.getTransactionByCode(transactionCode);
    if (existingTransaction) {
      console.log('重复交易:', transactionCode);
      return res.status(200).json({
        success: false,
        message: 'DUPLICATE_TRANSACTION',
        errorCode: 2
      });
    }

    // 计算新余额
    const currentBalance = parseFloat(user.balance);
    const transactionAmount = parseFloat(amount.toString());
    const newBalance = currentBalance + transactionAmount;

    // 检查余额是否足够（下注时）
    if (transactionAmount < 0 && newBalance < 0) {
      return res.status(200).json({
        success: false,
        message: 'INSUFFICIENT_BALANCE',
        errorCode: 3
      });
    }

    // 更新用户余额
    await storage.updateUserBalance(user.id, newBalance.toFixed(2));

    // 记录交易
    await storage.createTransaction({
      userId: user.id,
      userCode,
      vendorCode,
      gameCode,
      gameName: gameName || gameCode,
      historyId: historyId.toString(),
      roundId,
      gameType,
      transactionCode,
      isFinished,
      isCanceled,
      amount: amount.toString(),
      beforeBalance: currentBalance.toFixed(2),
      afterBalance: newBalance.toFixed(2),
      detail: detail || '{}',
      createdAt: new Date(createdAt)
    });

    // 记录到信用历史
    const creditType = transactionAmount < 0 ? 'bet' : 'win';
    const description = transactionAmount < 0 
      ? `${gameName || gameCode} 下注`
      : `${gameName || gameCode} 派彩`;

    await storage.createCreditHistory({
      userId: user.id,
      amount: Math.abs(transactionAmount).toFixed(2),
      type: creditType,
      description,
      balanceBefore: currentBalance.toFixed(2),
      balanceAfter: newBalance.toFixed(2),
      relatedId: null
    });

    console.log('交易成功:', {
      userCode,
      transactionCode,
      beforeBalance: currentBalance,
      amount: transactionAmount,
      afterBalance: newBalance
    });

    // 返回成功响应
    res.json({
      success: true,
      message: parseFloat(newBalance.toFixed(2)),
      errorCode: 0
    });

  } catch (error) {
    console.error('交易处理失败:', error);
    res.status(500).json({
      success: false,
      message: 'INTERNAL_ERROR',
      errorCode: 500
    });
  }
});

export default router;