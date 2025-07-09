import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { storage } from "./storage";
import { insertUserSchema, rechargeRecords } from "@shared/schema";
import crypto from "crypto";
import gameProviderRouter from "./gameProvider";
import { generateGameUrl, getGameList } from "./gameIntegration";
import transferRouter, { createGameUser } from "./transferAPI";
import { setupIPCheck } from "./checkIP";
import { eq } from 'drizzle-orm';
import { db } from './db';
import { setupAgentAuth, generateInviteCode, hashPassword } from "./agentAuth";

// 扩展session类型
declare module 'express-session' {
  interface SessionData {
    userId?: number;
    token?: string;
    isAdmin?: boolean;
    adminId?: string | null;
    adminToken?: string;
    agentId?: number;
  }
}

function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

function isAuthenticated(req: any, res: any, next: any) {
  // Check for session-based auth first (from login)
  if (req.session && req.session.userId) {
    req.userId = req.session.userId;
    return next();
  }

  // Fallback to token-based auth
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  storage.getSession(token).then(session => {
    if (!session) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    req.userId = session.userId;
    // Also set userId in session for compatibility
    req.session.userId = session.userId;
    next();
  }).catch(() => {
    res.status(401).json({ message: "Unauthorized" });
  });
}

// 管理员认证中间件
function isAdmin(req: any, res: any, next: any) {
  // Check for session-based admin auth
  if (req.session && req.session.isAdmin) {
    return next();
  }

  // Check for admin token in authorization header
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token && token.startsWith('admin_')) {
    // 验证这是有效的管理员token（在实际应用中应该验证token的真实性）
    req.session = req.session || {};
    req.session.isAdmin = true;
    req.session.adminToken = token;
    return next();
  }

  return res.status(401).json({ message: "管理员未登录" });
}

// 管理员认证中间件别名
const isAdminAuthenticated = isAdmin;

export async function registerRoutes(app: Express): Promise<Server> {
  // CORS配置 - 支持生产环境
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    
    // 在生产环境中允许所有 .replit.app 域名
    if (origin && (origin.includes('.replit.app') || origin.includes('localhost'))) {
      res.header('Access-Control-Allow-Origin', origin);
      res.header('Access-Control-Allow-Credentials', 'true');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    }
    
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    
    next();
  });

  // Configure session middleware
  const MemStore = MemoryStore(session);
  const isProduction = process.env.NODE_ENV === 'production';
  
  // 信任代理设置（重要）
  app.set('trust proxy', 1);
  
  app.use(session({
    secret: process.env.SESSION_SECRET || 'casino-session-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    store: new MemStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    cookie: {
      secure: isProduction, // 生产环境使用HTTPS
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: isProduction ? 'none' : 'lax', // 生产环境允许跨域
      domain: isProduction ? '.replit.app' : undefined // 设置域名以支持子域名
    }
  }));

  // Auth routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, password, inviteCode } = req.body;
      const userData = insertUserSchema.parse({ username, password });
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username);
      if (existingUser) {
        return res.status(400).json({ message: "用户名已存在" });
      }

      // Check invite code if provided
      let agentId: number | undefined;
      if (inviteCode) {
        const agent = await storage.getAgentByInviteCode(inviteCode);
        if (!agent) {
          return res.status(400).json({ message: "邀请码无效" });
        }
        if (agent.status !== 'active') {
          return res.status(400).json({ message: "该邀请码已被禁用" });
        }
        agentId = agent.id;
      }

      // Hash password (in production, use proper hashing)
      const hashedPassword = crypto.createHash('sha256').update(userData.password).digest('hex');
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
        agentId,
        inviteCode
      });

      // Create session
      const token = generateToken();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
      
      await storage.createSession(user.id, token, expiresAt);

      res.json({ 
        user: { id: user.id, username: user.username, balance: user.balance },
        token 
      });
    } catch (error) {
      res.status(400).json({ message: "注册失败" });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "用户名或密码错误" });
      }

      const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');
      if (user.password !== hashedPassword) {
        return res.status(401).json({ message: "用户名或密码错误" });
      }

      // Create session in memory store
      (req as any).session.userId = user.id;
      
      // Also create token session for API compatibility
      const token = generateToken();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      await storage.createSession(user.id, token, expiresAt);

      res.json({ 
        user: { id: user.id, username: user.username, balance: user.balance },
        token 
      });
    } catch (error) {
      res.status(400).json({ message: "登录失败" });
    }
  });

  app.post('/api/auth/logout', isAuthenticated, async (req: any, res) => {
    try {
      // 清除token
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        await storage.deleteSession(token);
      }
      
      // 清除session并等待完成
      if (req.session) {
        await new Promise<void>((resolve, reject) => {
          req.session.destroy((err: any) => {
            if (err) {
              console.error('Session destroy error:', err);
              reject(err);
            } else {
              resolve();
            }
          });
        });
      }
      
      res.json({ message: "退出成功" });
    } catch (error) {
      res.status(400).json({ message: "退出失败" });
    }
  });

  app.get('/api/auth/me', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.userId);
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }
      res.json({ id: user.id, username: user.username, balance: user.balance });
    } catch (error) {
      res.status(400).json({ message: "获取用户信息失败" });
    }
  });
  
  // 用户提现申请
  app.post('/api/user/withdraw', isAuthenticated, async (req: any, res) => {
    try {
      const { amount, trc20Address } = req.body;
      const userId = req.userId;
      
      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "提现金额必须大于0" });
      }
      
      if (!trc20Address || !trc20Address.startsWith('T') || trc20Address.length !== 34) {
        return res.status(400).json({ message: "请输入有效的TRC20钱包地址" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }
      
      const withdrawAmount = parseFloat(amount);
      const currentBalance = parseFloat(user.balance);
      
      if (withdrawAmount > currentBalance) {
        return res.status(400).json({ message: "余额不足" });
      }
      
      // 创建提现记录（保持pending状态，不立即扣除余额）
      const withdrawal = await storage.createWithdrawalRecord({
        userId,
        amount: amount.toString(),
        withdrawalMethod: 'TRC20',
        bankAccount: trc20Address,
        bankName: 'USDT-TRC20',
        transactionId: `W-${Date.now()}`,
      });
      
      res.json({ 
        message: "提现申请已提交", 
        withdrawal,
        amount: amount
      });
    } catch (error) {
      console.error('提现申请失败:', error);
      res.status(500).json({ message: "提现申请失败" });
    }
  });

  // 管理员登录 - 简化版本，排除所有干扰
  app.post('/api/admin/login', async (req, res) => {
    try {
      console.log('=== 管理员登录请求开始 ===');
      console.log('请求体:', JSON.stringify(req.body));
      console.log('请求头:', JSON.stringify(req.headers));
      
      const { username, password } = req.body;
      
      // 管理员账号验证
      const ADMIN_USERNAME = 'admin';
      const ADMIN_PASSWORD = '123456';
      
      console.log('验证信息:', { 
        收到的用户名: username,
        收到的密码: password,
        预期的用户名: ADMIN_USERNAME,
        预期的密码: ADMIN_PASSWORD,
        是否匹配: username === ADMIN_USERNAME && password === ADMIN_PASSWORD
      });
      
      if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
        console.log('验证失败，返回401');
        return res.status(401).json({ message: '用户名或密码错误' });
      }
      
      // 生成管理员令牌
      const adminToken = 'admin_' + generateToken();
      
      // 简化会话设置
      if (req.session) {
        req.session.isAdmin = true;
        req.session.adminId = 'admin';
        req.session.adminToken = adminToken;
      }
      
      console.log('管理员登录成功，返回token:', adminToken);
      
      // 直接返回成功响应
      res.json({ 
        message: '管理员登录成功',
        isAdmin: true,
        token: adminToken
      });
      
    } catch (error) {
      console.error('管理员登录出错:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  });

  // 管理员登出
  app.post('/api/admin/logout', (req, res) => {
    if (req.session) {
      req.session.isAdmin = false;
      req.session.adminId = null;
    }
    res.json({ message: '管理员已登出' });
  });

  // 检查管理员状态
  app.get('/api/admin/check', (req, res) => {
    console.log('检查管理员状态:', {
      sessionID: req.sessionID,
      session: req.session,
      headers: req.headers,
      isAdmin: req.session?.isAdmin
    });
    
    // 检查会话或令牌
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (req.session && req.session.isAdmin) {
      res.json({ isAdmin: true });
    } else if (token && token.startsWith('admin_') && req.session && req.session.adminToken === token) {
      res.json({ isAdmin: true });
    } else {
      res.status(401).json({ message: '未登录' });
    }
  });

  // User credit history
  app.get('/api/user/credit-history', isAuthenticated, async (req: any, res) => {
    try {
      const history = await storage.getUserCreditHistory(req.userId, 20);
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "获取历史记录失败" });
    }
  });



  // 获取所有用户列表（用户管理）
  app.get('/api/admin/users', isAdmin, async (req: any, res) => {
    try {
      const { username } = req.query;
      const users = await storage.getAllUsers(username);
      
      // 为每个用户获取游戏余额和总充值
      const usersWithDetails = await Promise.all(
        users.map(async (user) => {
          const totalRecharge = await storage.getTotalRecharge(user.id);
          let gameBalance = '0.00';
          
          try {
            // 获取游戏余额
            const { getGameBalance } = await import('./transferAPI');
            const balance = await getGameBalance(user.username);
            gameBalance = balance.toFixed(2);
          } catch (error) {
            console.log(`获取用户 ${user.username} 游戏余额失败:`, error);
          }
          
          return {
            ...user,
            totalRecharge,
            gameBalance
          };
        })
      );
      
      res.json(usersWithDetails);
    } catch (error) {
      console.error('获取用户列表失败:', error);
      res.status(500).json({ message: "获取用户列表失败" });
    }
  });

  // 刷新用户游戏余额
  app.post('/api/admin/users/:id/refresh-game-balance', isAdmin, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }
      
      const { getGameBalance } = await import('./transferAPI');
      const balance = await getGameBalance(user.username);
      
      res.json({
        success: true,
        balance: balance.toFixed(2)
      });
    } catch (error) {
      console.error('刷新游戏余额失败:', error);
      res.status(500).json({ message: "刷新游戏余额失败" });
    }
  });



  // 获取用户充值记录（带日期过滤）
  app.get('/api/admin/users/:id/recharges-filtered', isAdmin, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const period = req.query.period as string; // '1week', '1month', '6months'
      
      // 计算日期范围
      const endDate = new Date();
      const startDate = new Date();
      
      switch(period) {
        case '1week':
          startDate.setDate(startDate.getDate() - 7);
          break;
        case '1month':
          startDate.setMonth(startDate.getMonth() - 1);
          break;
        case '6months':
          startDate.setMonth(startDate.getMonth() - 6);
          break;
        default:
          // 如果没有指定期限，获取所有记录
          startDate.setFullYear(2000);
      }
      
      const records = await storage.getUserRechargeRecordsByDateRange(userId, startDate, endDate);
      const total = await storage.getTotalRecharge(userId);
      const todayRecharge = await storage.getTodayRecharge(userId);
      
      res.json({ 
        records, 
        total,
        todayRecharge,
        periodTotal: records.reduce((sum, r) => sum + parseFloat(r.amount), 0).toFixed(2)
      });
    } catch (error) {
      console.error('获取充值记录失败:', error);
      res.status(500).json({ message: "获取充值记录失败" });
    }
  });



  // 获取用户充值记录
  app.get('/api/admin/users/:id/recharges', isAdmin, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const records = await storage.getUserRechargeRecords(userId);
      const total = await storage.getTotalRecharge(userId);
      res.json({ records, total });
    } catch (error) {
      res.status(500).json({ message: "获取充值记录失败" });
    }
  });

  // 获取用户积分历史
  app.get('/api/admin/users/:id/credit-history', isAdmin, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const limit = req.query.limit ? parseInt(req.query.limit) : 50;
      const history = await storage.getUserCreditHistory(userId, limit);
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "获取积分历史失败" });
    }
  });

  // 模拟充值功能（仅用于测试）
  app.post('/api/admin/users/:id/recharge', isAdmin, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { amount, paymentMethod = "admin" } = req.body;
      
      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "充值金额必须大于0" });
      }
      
      const recharge = await storage.createRechargeRecord({
        userId,
        amount,
        paymentMethod,
        transactionId: `ADMIN-${Date.now()}`,
      });
      
      res.json({ message: "充值成功", recharge });
    } catch (error) {
      res.status(500).json({ message: "充值失败" });
    }
  });

  // 获取所有充值订单（详细信息）
  app.get('/api/admin/recharge-orders', isAdmin, async (req: any, res) => {
    try {
      const { search, period = 'all' } = req.query;
      
      // 获取所有充值订单（包括待确认和已完成的）
      const allOrders = await storage.getAllRechargeOrders(search, period);
      
      res.json({
        success: true,
        orders: allOrders
      });
    } catch (error) {
      console.error('获取充值订单失败:', error);
      res.status(500).json({ 
        success: false,
        message: "获取充值订单失败" 
      });
    }
  });
  
  // 获取所有提现订单
  app.get('/api/admin/withdraw-orders', isAdmin, async (req: any, res) => {
    try {
      const { search, period = 'all' } = req.query;
      
      // 获取所有提现订单
      const allOrders = await storage.getAllWithdrawOrders(search, period);
      
      res.json({
        success: true,
        orders: allOrders
      });
    } catch (error) {
      console.error('获取提现订单失败:', error);
      res.status(500).json({ 
        success: false,
        message: "获取提现订单失败" 
      });
    }
  });
  
  // 确认提现订单
  app.post('/api/admin/withdraw-orders/:id/confirm', isAdmin, async (req: any, res) => {
    try {
      const orderId = parseInt(req.params.id);
      
      // 获取提现记录
      const withdrawal = await storage.getWithdrawalRecord(orderId);
      if (!withdrawal) {
        return res.status(404).json({ message: "提现记录不存在" });
      }
      
      if (withdrawal.status !== 'pending') {
        return res.status(400).json({ message: "该提现记录已处理" });
      }
      
      // 获取用户信息
      const user = await storage.getUser(withdrawal.userId);
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }
      
      const withdrawAmount = parseFloat(withdrawal.amount);
      const currentBalance = parseFloat(user.balance);
      
      if (withdrawAmount > currentBalance) {
        return res.status(400).json({ message: "用户余额不足" });
      }
      
      // 扣除用户余额
      const newBalance = (currentBalance - withdrawAmount).toFixed(2);
      await storage.updateUserBalance(withdrawal.userId, newBalance);
      
      // 创建积分历史记录
      await storage.createCreditHistory({
        userId: withdrawal.userId,
        amount: `-${withdrawal.amount}`,
        type: 'withdrawal',
        description: `提现 ${withdrawal.amount} USDT`,
        balanceBefore: user.balance,
        balanceAfter: newBalance,
        relatedId: withdrawal.id,
      });
      
      // 更新提现记录状态
      await storage.updateWithdrawalStatus(orderId, 'success');
      
      res.json({
        success: true,
        message: "提现已确认"
      });
    } catch (error) {
      console.error('确认提现失败:', error);
      res.status(500).json({ 
        success: false,
        message: "确认提现失败" 
      });
    }
  });
  
  // 财务管理相关API
  app.get('/api/admin/finance/stats', isAdmin, async (req: any, res) => {
    try {
      const { period = 'today', username } = req.query;
      
      const rechargeStats = await storage.getRechargeStatsByPeriod(period, username);
      const withdrawalStats = await storage.getWithdrawalStatsByPeriod(period, username);
      
      res.json({
        recharge: rechargeStats,
        withdrawal: withdrawalStats,
        netAmount: (parseFloat(rechargeStats.total) - parseFloat(withdrawalStats.total)).toFixed(2)
      });
    } catch (error) {
      console.error('获取财务统计失败:', error);
      res.status(500).json({ message: "获取财务统计失败" });
    }
  });

  app.get('/api/admin/finance/recharge-records', isAdmin, async (req: any, res) => {
    try {
      const { period = 'today', username } = req.query;
      const stats = await storage.getRechargeStatsByPeriod(period, username);
      res.json(stats);
    } catch (error) {
      console.error('获取充值记录失败:', error);
      res.status(500).json({ message: "获取充值记录失败" });
    }
  });

  app.get('/api/admin/finance/withdrawal-records', isAdmin, async (req: any, res) => {
    try {
      const { period = 'today', username } = req.query;
      const stats = await storage.getWithdrawalStatsByPeriod(period, username);
      res.json(stats);
    } catch (error) {
      console.error('获取提现记录失败:', error);
      res.status(500).json({ message: "获取提现记录失败" });
    }
  });

  // 模拟提现功能（仅用于测试）
  app.post('/api/admin/users/:id/withdraw', isAdmin, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { amount, withdrawalMethod = "admin", bankAccount, bankName } = req.body;
      
      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "提现金额必须大于0" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }
      
      if (parseFloat(user.balance) < parseFloat(amount)) {
        return res.status(400).json({ message: "余额不足" });
      }
      
      const withdrawal = await storage.createWithdrawalRecord({
        userId,
        amount,
        withdrawalMethod,
        bankAccount,
        bankName,
        transactionId: `ADMIN-WITHDRAW-${Date.now()}`,
      });
      
      res.json({ message: "提现成功", withdrawal });
    } catch (error) {
      console.error('提现失败:', error);
      res.status(500).json({ message: "提现失败" });
    }
  });

  // 获取游戏列表接口
  app.post('/api/games/list', isAuthenticated, async (req: any, res) => {
    try {
      const { vendorCode, language = 'zh' } = req.body;
      
      if (!vendorCode) {
        return res.status(400).json({ 
          error: "vendorCode is required" 
        });
      }

      // 获取游戏列表
      const games = await getGameList();
      
      // 过滤指定供应商的游戏
      const filteredGames = games.filter(game => game.vendorCode === vendorCode);
      
      res.json({ 
        success: true,
        games: filteredGames 
      });
    } catch (error: any) {
      console.error("获取游戏列表失败:", error);
      res.status(500).json({ 
        error: error.message || "Failed to fetch games" 
      });
    }
  });

  // 游戏启动接口
  app.post('/api/games/launch', isAuthenticated, async (req: any, res) => {
    try {
      const { gameCode, vendorCode = 'casino-evolution' } = req.body;
      const user = await storage.getUser(req.userId);
      
      if (!user) {
        return res.status(404).json({ message: "用户不存在" });
      }
      
      if (!gameCode) {
        return res.status(400).json({ message: "游戏代码不能为空" });
      }
      
      // 1. 创建游戏用户（如果不存在）
      console.log('创建游戏用户:', user.username);
      const userCreated = await createGameUser(user.username, user.id);
      if (!userCreated) {
        console.warn('创建游戏用户失败，可能已存在');
      }
      
      // 2. 生成游戏URL
      const lobbyUrl = `${req.protocol}://${req.get('host')}`;
      const gameUrl = await generateGameUrl(
        gameCode, 
        user.username,
        vendorCode,
        'zh-CN',
        lobbyUrl,
        user.id
      );
      
      res.json({ 
        success: true, 
        gameUrl,
        message: "游戏URL生成成功"
      });
    } catch (error) {
      console.error('启动游戏失败:', error);
      res.status(500).json({ 
        success: false,
        message: "启动游戏失败，请稍后再试" 
      });
    }
  });

  // 获取用户交易记录
  app.get('/api/user/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.userId;
      const { limit = 20 } = req.query;
      
      const transactions = await storage.getUserCreditHistory(
        userId, 
        parseInt(limit as string)
      );
      
      res.json({
        success: true,
        transactions,
        total: transactions.length
      });
    } catch (error) {
      console.error('获取交易记录失败:', error);
      res.status(500).json({ 
        success: false,
        message: "获取交易记录失败" 
      });
    }
  });

  // 客服设置API
  app.get('/api/settings/customer-service', async (req, res) => {
    try {
      const settings = await storage.getCustomerServiceSettings();
      res.json({ 
        success: true, 
        settings: settings || {
          onlineServiceUrl: '',
          telegramUrl: '',
          serviceContent: ''
        }
      });
    } catch (error) {
      console.error('获取客服设置失败:', error);
      res.status(500).json({ 
        success: false,
        message: "获取客服设置失败" 
      });
    }
  });

  app.post('/api/admin/settings/customer-service', isAdmin, async (req: any, res) => {
    try {
      const { onlineServiceUrl, telegramUrl, serviceContent } = req.body;
      
      const updatedSettings = await storage.updateCustomerServiceSettings({
        onlineServiceUrl,
        telegramUrl,
        serviceContent
      });
      
      res.json({ 
        success: true, 
        settings: updatedSettings,
        message: "客服设置已更新"
      });
    } catch (error) {
      console.error('更新客服设置失败:', error);
      res.status(500).json({ 
        success: false,
        message: "更新客服设置失败" 
      });
    }
  });

  // 充值设置API
  app.get('/api/settings/recharge', async (req, res) => {
    try {
      const settings = await storage.getRechargeSettings();
      const defaultSettings = {
        rechargeContent: '',
        trc20Address: ''
      };
      
      res.json({ 
        success: true, 
        settings: settings || defaultSettings
      });
    } catch (error) {
      console.error('获取充值设置失败:', error);
      res.status(500).json({ 
        success: false,
        message: "获取充值设置失败" 
      });
    }
  });

  app.post('/api/admin/settings/recharge', isAdmin, async (req: any, res) => {
    try {
      const { rechargeContent, trc20Address } = req.body;
      
      const updatedSettings = await storage.updateRechargeSettings({
        rechargeContent,
        trc20Address
      });
      
      res.json({ 
        success: true, 
        settings: updatedSettings,
        message: "充值设置已更新"
      });
    } catch (error) {
      console.error('更新充值设置失败:', error);
      res.status(500).json({ 
        success: false,
        message: "更新充值设置失败" 
      });
    }
  });

  // 活动设置API
  app.get('/api/settings/activity', async (req, res) => {
    try {
      const settings = await storage.getActivitySettings();
      res.json({ 
        success: true, 
        settings: settings || {
          image1Url: '',
          image2Url: '',
          image3Url: '',
          title: '精彩活动即将推出',
          description: '敬请期待更多惊喜',
          buttonText: '敬请期待',
          isActive: true
        }
      });
    } catch (error) {
      console.error('获取活动设置失败:', error);
      res.status(500).json({ 
        success: false,
        message: "获取活动设置失败" 
      });
    }
  });

  app.post('/api/admin/settings/activity', isAdmin, async (req: any, res) => {
    try {
      const { 
        image1Url, 
        image2Url, 
        image3Url, 
        title, 
        description, 
        buttonText,
        isActive 
      } = req.body;
      
      const updatedSettings = await storage.updateActivitySettings({
        image1Url,
        image2Url,
        image3Url,
        title,
        description,
        buttonText,
        isActive
      });
      
      res.json({ 
        success: true, 
        settings: updatedSettings,
        message: "活动设置已更新"
      });
    } catch (error) {
      console.error('更新活动设置失败:', error);
      res.status(500).json({ 
        success: false,
        message: "更新活动设置失败" 
      });
    }
  });

  // 充值相关API
  app.post('/api/recharge/generate-amount', isAuthenticated, async (req: any, res) => {
    try {
      const { amount } = req.body;
      const userId = req.userId;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ 
          success: false, 
          message: "无效的充值金额" 
        });
      }
      
      // 获取充值设置
      const settings = await storage.getRechargeSettings();
      if (!settings || !settings.trc20Address) {
        return res.status(400).json({ 
          success: false, 
          message: "充值功能暂未开放，请联系管理员" 
        });
      }
      
      // 获取当前活跃的待确认金额
      const activePendingAmounts = await storage.getActivePendingAmounts();
      
      // 生成唯一的随机金额（避免重复）
      let finalAmount = '';
      let attempts = 0;
      const maxAttempts = 100;
      
      while (attempts < maxAttempts) {
        const randomOffset = Math.random() * 0.89 + 0.01; // 0.01 - 0.9 (1分到9毛之间)
        const potentialAmount = (Number(amount) + randomOffset).toFixed(2);
        
        if (!activePendingAmounts.includes(potentialAmount)) {
          finalAmount = potentialAmount;
          break;
        }
        attempts++;
      }
      
      if (!finalAmount) {
        return res.status(500).json({ 
          success: false, 
          message: "生成唯一金额失败，请稍后再试" 
        });
      }
      
      // 创建待确认订单
      const order = await storage.createPendingRechargeOrder({
        userId,
        originalAmount: amount.toString(),
        finalAmount,
        trc20Address: settings.trc20Address
      });
      
      res.json({ 
        success: true, 
        finalAmount,
        orderId: order.id 
      });
    } catch (error) {
      console.error('生成充值金额失败:', error);
      res.status(500).json({ 
        success: false, 
        message: "生成充值金额失败" 
      });
    }
  });
  
  app.post('/api/recharge/check-transaction', isAuthenticated, async (req: any, res) => {
    try {
      const { expectedAmount, originalAmount } = req.body;
      const userId = req.userId;
      
      // 查找对应的待确认订单
      const order = await storage.getPendingRechargeOrder(userId, expectedAmount);
      if (!order) {
        return res.json({ 
          success: false, 
          message: "未找到充值订单" 
        });
      }
      
      // 立即创建待确认的充值记录
      const rechargeRecord = await storage.createRechargeRecord({
        userId,
        amount: originalAmount,
        paymentMethod: 'TRC20-USDT',
        transactionId: null,
        status: 'pending'
      });
      
      // 添加到查询队列（使用排队机制）
      addToBlockchainQueryQueue(userId, expectedAmount, originalAmount, order.id, rechargeRecord.id);
      
      res.json({ 
        success: true, 
        message: "充值订单已创建，正在验证区块链交易...",
        status: 'pending',
        orderId: rechargeRecord.id
      });
    } catch (error) {
      console.error('创建充值订单失败:', error);
      res.status(500).json({ 
        success: false, 
        message: "创建充值订单失败" 
      });
    }
  });

  // 区块链查询队列
  const blockchainQueryQueue: Array<{
    userId: number;
    expectedAmount: string;
    originalAmount: string;
    pendingOrderId: number;
    rechargeRecordId: number;
    addedAt: number;
  }> = [];
  
  let isProcessingQueue = false;
  
  // 添加到查询队列
  function addToBlockchainQueryQueue(
    userId: number, 
    expectedAmount: string, 
    originalAmount: string, 
    pendingOrderId: number,
    rechargeRecordId: number
  ) {
    blockchainQueryQueue.push({
      userId,
      expectedAmount,
      originalAmount,
      pendingOrderId,
      rechargeRecordId,
      addedAt: Date.now()
    });
    
    console.log(`添加到查询队列 - 用户: ${userId}, 金额: ${expectedAmount}, 队列长度: ${blockchainQueryQueue.length}`);
    
    // 如果队列处理器未运行，则启动它
    if (!isProcessingQueue) {
      console.log('启动区块链查询处理器 - 每30秒查询一次');
      processBlockchainQueryQueue();
    } else {
      console.log('查询处理器已在运行中');
    }
  }
  
  // 处理区块链查询队列（只在有订单时运行）
  async function processBlockchainQueryQueue() {
    if (isProcessingQueue) return;
    isProcessingQueue = true;
    
    console.log(`开始处理充值查询队列 - 当前有 ${blockchainQueryQueue.length} 个订单等待查询`);
    
    const processInterval = setInterval(async () => {
      if (blockchainQueryQueue.length === 0) {
        clearInterval(processInterval);
        isProcessingQueue = false;
        console.log('充值查询队列已清空，停止区块链查询 - 等待新的充值订单');
        return;
      }
      
      // 获取队列中的第一个任务
      const task = blockchainQueryQueue[0];
      if (!task) return;
      
      // 检查是否超时（超过10分钟）
      if (Date.now() - task.addedAt > 10 * 60 * 1000) {
        blockchainQueryQueue.shift(); // 移除超时任务，用户会主动联系客服
        return;
      }
      
      console.log(`处理查询任务 - 用户: ${task.userId}, 金额: ${task.expectedAmount}`);
      
      try {
        const found = await queryBlockchainTransaction(
          task.expectedAmount,
          task.originalAmount,
          task.userId,
          task.pendingOrderId,
          task.rechargeRecordId
        );
        
        if (found) {
          // 找到交易，移除任务
          blockchainQueryQueue.shift();
          console.log(`查询成功，移除任务 - 用户: ${task.userId}`);
        }
      } catch (error) {
        console.error(`查询失败 - 用户: ${task.userId}:`, error);
      }
    }, 30000); // 每30秒处理一个查询
  }
  
  // 执行单次区块链查询
  async function queryBlockchainTransaction(
    expectedAmount: string,
    originalAmount: string,
    userId: number,
    pendingOrderId: number,
    rechargeRecordId: number
  ): Promise<boolean> {
    try {
      // 查询TRC20交易
      const settings = await storage.getRechargeSettings();
      if (!settings || !settings.trc20Address) {
        throw new Error('未配置TRC20地址');
      }
      
      // 使用TronGrid API查询交易
      const tronGridApiKey = process.env.TRONGRID_API_KEY;
      const headers: any = {
        'Content-Type': 'application/json'
      };
      if (tronGridApiKey) {
        headers['TRON-PRO-API-KEY'] = tronGridApiKey;
      }
      
      // 查询接收地址的最近交易
      const url = `https://api.trongrid.io/v1/accounts/${settings.trc20Address}/transactions/trc20?limit=20&contract_address=TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t`;
      
      // 实现重试机制以处理速率限制
      let retries = 0;
      const maxRetries = 3;
      let response;
      let data;
      
      while (retries < maxRetries) {
        try {
          response = await fetch(url, { headers });
          
          if (response.status === 429) {
            const retryAfter = parseInt(response.headers.get('Retry-After') || '1');
            console.log(`速率限制，等待 ${retryAfter} 秒后重试...`);
            await new Promise(resolve => setTimeout(resolve, (retryAfter + retries) * 1000));
            retries++;
            continue;
          }
          
          if (!response.ok) {
            throw new Error(`查询TronGrid API失败: ${response.status}`);
          }
          
          data = await response.json();
          break;
        } catch (fetchError) {
          if (retries === maxRetries - 1) {
            throw fetchError;
          }
          retries++;
          await new Promise(resolve => setTimeout(resolve, 1000 * retries));
        }
      }
      
      // 查找匹配的交易
      let transactionFound = false;
      let transactionHash = '';
      
      if (data.data && Array.isArray(data.data)) {
        const currentTime = Date.now();
        const thirtyMinutesAgo = currentTime - 30 * 60 * 1000;
        
        for (const tx of data.data) {
          if (tx.block_timestamp < thirtyMinutesAgo) {
            continue;
          }
          
          const txAmount = (parseInt(tx.value) / 1000000).toFixed(2);
          if (txAmount === expectedAmount) {
            // 检查是否已经处理过这笔交易
            const existingTx = await storage.getRechargeRecordByTransactionId(tx.transaction_id);
            if (!existingTx) {
              transactionFound = true;
              transactionHash = tx.transaction_id;
              break;
            }
          }
        }
      }
      
      if (transactionFound) {
        // 找到交易，自动完成订单
        await completeRechargeOrder(userId, originalAmount, transactionHash, pendingOrderId, rechargeRecordId);
        console.log(`充值订单自动完成 - 用户: ${userId}, 金额: ${originalAmount}, 交易哈希: ${transactionHash}`);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('区块链查询失败:', error);
      throw error;
    }
  }

  // 完成充值订单的通用函数
  async function completeRechargeOrder(
    userId: number,
    originalAmount: string,
    transactionHash: string,
    pendingOrderId: number,
    rechargeRecordId: number
  ) {
    try {
      // 获取用户当前余额
      const user = await storage.getUser(userId);
      if (!user) {
        throw new Error('用户不存在');
      }
    
      const currentBalance = parseFloat(user.balance);
      const rechargeAmount = parseFloat(originalAmount);
      const newBalance = (currentBalance + rechargeAmount).toFixed(2);
      
      // 更新用户余额
      await storage.updateUserBalance(userId, newBalance);
      
      // 更新充值记录状态
      await storage.updateRechargeRecordStatus(rechargeRecordId, 'success', transactionHash);
      
      // 确认待确认订单（仅在有pendingOrderId时才确认）
      if (pendingOrderId > 0) {
        await storage.confirmRechargeOrder(pendingOrderId, transactionHash);
      }
      
      // 创建余额变动记录
      await storage.createCreditHistory({
        userId,
        amount: originalAmount,
        type: 'recharge',
        description: 'TRC20-USDT充值',
        balanceBefore: user.balance,
        balanceAfter: newBalance,
        relatedId: rechargeRecordId
      });
      
      console.log(`充值订单完成 - 用户: ${userId}, 金额: ${originalAmount}, 新余额: ${newBalance}`);
    } catch (error) {
      console.error('完成充值订单失败:', error);
      throw error;
    }
  }

  // 管理员手动确认充值订单
  app.post('/api/admin/recharge/confirm', isAdminAuthenticated, async (req, res) => {
    try {
      const { orderId } = req.body;
      
      // 获取充值记录
      const [rechargeRecord] = await db
        .select()
        .from(rechargeRecords)
        .where(eq(rechargeRecords.id, orderId));
      
      if (!rechargeRecord) {
        return res.status(404).json({ 
          success: false, 
          message: "充值记录不存在" 
        });
      }
      
      if (rechargeRecord.status !== 'pending') {
        return res.status(400).json({ 
          success: false, 
          message: "订单状态不是待确认" 
        });
      }
      
      // 手动完成订单
      await completeRechargeOrder(
        rechargeRecord.userId,
        rechargeRecord.amount,
        'MANUAL_CONFIRM',
        0, // 没有pendingOrderId
        rechargeRecord.id
      );
      
      res.json({ 
        success: true, 
        message: "充值订单确认成功" 
      });
    } catch (error) {
      console.error('确认充值订单失败:', error);
      res.status(500).json({ 
        success: false, 
        message: "确认充值订单失败" 
      });
    }
  });

  // 获取待确认的充值订单
  app.get('/api/admin/recharge/pending', isAdminAuthenticated, async (req, res) => {
    try {
      const pendingOrders = await storage.getPendingRechargeRecords();
      res.json({ 
        success: true, 
        orders: pendingOrders 
      });
    } catch (error) {
      console.error('获取待确认充值订单失败:', error);
      res.status(500).json({ 
        success: false, 
        message: "获取待确认充值订单失败" 
      });
    }
  });

  // 添加IP检查端点
  setupIPCheck(app);
  
  // 添加游戏供应商的API路由
  app.use(gameProviderRouter);
  
  // 添加游戏转账API路由
  app.use('/api/transfer', isAuthenticated, transferRouter);
  
  // 添加代理认证系统
  setupAgentAuth(app);
  
  // 管理员 - 获取所有代理列表
  app.get('/api/admin/agents', isAdminAuthenticated, async (req, res) => {
    try {
      const agents = await storage.getAllAgents();
      res.json({ success: true, agents });
    } catch (error) {
      console.error('获取代理列表失败:', error);
      res.status(500).json({ success: false, message: "获取代理列表失败" });
    }
  });
  
  // 管理员 - 创建代理
  app.post('/api/admin/agents', isAdminAuthenticated, async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ success: false, message: "请输入用户名和密码" });
      }
      
      // 检查用户名是否已存在
      const existingAgent = await storage.getAgentByUsername(username);
      if (existingAgent) {
        return res.status(400).json({ success: false, message: "用户名已存在" });
      }
      
      // 生成唯一邀请码
      let inviteCode: string;
      let isUnique = false;
      while (!isUnique) {
        inviteCode = generateInviteCode();
        const existing = await storage.getAgentByInviteCode(inviteCode);
        if (!existing) {
          isUnique = true;
        }
      }
      
      // 哈希密码
      const hashedPassword = await hashPassword(password);
      
      // 创建代理
      const agent = await storage.createAgent({
        username,
        password: hashedPassword,
        inviteCode: inviteCode!
      });
      
      res.json({ success: true, agent });
    } catch (error) {
      console.error('创建代理失败:', error);
      res.status(500).json({ success: false, message: "创建代理失败" });
    }
  });
  
  // 管理员 - 更新代理状态
  app.put('/api/admin/agents/:id/status', isAdminAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      if (!['active', 'inactive'].includes(status)) {
        return res.status(400).json({ success: false, message: "无效的状态" });
      }
      
      await storage.updateAgentStatus(parseInt(id), status);
      res.json({ success: true });
    } catch (error) {
      console.error('更新代理状态失败:', error);
      res.status(500).json({ success: false, message: "更新代理状态失败" });
    }
  });
  
  // 管理员 - 获取代理团队统计
  app.get('/api/admin/agents/:id/stats', isAdminAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const agentId = parseInt(id);
      
      const stats = await storage.getAgentTeamStats(agentId);
      res.json(stats);
    } catch (error) {
      console.error('获取代理统计失败:', error);
      res.status(500).json({ success: false, message: "获取代理统计失败" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
