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
    
    if (!userCode) {
      return res.status(400).json({
        success: false,
        message: "Missing userCode",
        errorCode: 400
      });
    }
    
    // 根据userCode查找用户
    // userCode可以是username或userId，这里假设是username
    const user = await storage.getUserByUsername(userCode);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        errorCode: 404
      });
    }
    
    // 返回用户余额
    res.json({
      success: true,
      message: parseFloat(user.balance), // 余额作为数字返回
      errorCode: 0
    });
    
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
  // TODO: 实现交易接口
  res.status(501).json({
    success: false,
    message: "Not implemented",
    errorCode: 501
  });
});

export default router;