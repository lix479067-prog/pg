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

// 管理员令牌存储（内存中）
const adminTokens = new Set<string>();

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
  const token = req.headers.authorization;
  if (token && adminTokens.has(token)) {
    // 有效的管理员令牌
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
  // CORS配置 - 支持生产环境和自定义域名
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    
    // 允许的域名列表
    const allowedOrigins = [
      'https://dfh123.xyz',
      'http://dfh123.xyz',
      'https://dfh123.replit.app',
      'http://localhost:3000',
      'http://localhost:5000'
    ];
    
    // 检查是否是允许的域名
    const isAllowed = origin && (
      allowedOrigins.includes(origin) ||
      origin.includes('.replit.app') ||
      origin.includes('localhost')
    );
    
    if (isAllowed) {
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
  
  // 信任代理设置（适用于任何反向代理环境）
  app.set('trust proxy', 1);
  
  // Session配置 - 适用于任何服务器环境
  app.use(session({
    secret: process.env.SESSION_SECRET || 'casino-session-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    store: new MemStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    cookie: {
      // 根据环境自动判断是否使用HTTPS
      secure: process.env.USE_HTTPS === 'true' || process.env.NODE_ENV === 'production' && process.env.FORCE_HTTP !== 'true',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax', // 兼容大多数场景
      path: '/', // 确保路径正确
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
        console.log(`注册失败: 用户名 "${userData.username}" 已存在`);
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

      // Hash password using bcrypt
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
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
      console.error('注册错误:', error);
      res.status(400).json({ message: "注册失败，请检查输入信息" });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      console.log('登录尝试:', username);
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        console.log('用户不存在:', username);
        return res.status(401).json({ message: "用户名或密码错误" });
      }
      
      console.log('用户密码前缀:', user.password.substring(0, 10));

      // 兼容SHA256和bcrypt两种密码格式
      const bcrypt = await import('bcryptjs');
      const crypto = await import('crypto');
      
      let isPasswordValid = false;
      
      // 先尝试bcrypt验证
      if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
        isPasswordValid = await bcrypt.compare(password, user.password);
      } else {
        // SHA256验证（旧密码格式）
        const hash = crypto.createHash('sha256').update(password).digest('hex');
        isPasswordValid = hash === user.password;
        
        // 如果SHA256验证成功，更新为bcrypt格式
        if (isPasswordValid) {
          const newHashedPassword = await bcrypt.hash(password, 10);
          await storage.updateUserPassword(user.id, newHashedPassword);
          console.log(`用户 ${username} 密码已升级为bcrypt格式`);
        }
      }
      
      if (!isPasswordValid) {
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
      console.error('登录错误:', error);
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
      const { amount, withdrawalMethod, trc20Address, bankAccount, bankName, accountName } = req.body;
      const userId = req.userId;
      
      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ message: "提现金额必须大于0" });
      }
      
      // 根据提现方式验证数据
      if (withdrawalMethod === 'trc20') {
        if (!trc20Address || !trc20Address.startsWith('T') || trc20Address.length !== 34) {
          return res.status(400).json({ message: "请输入有效的TRC20钱包地址" });
        }
      } else if (withdrawalMethod === 'bankCard') {
        if (!bankAccount || !bankName || !accountName) {
          return res.status(400).json({ message: "请填写完整的银行卡信息" });
        }
      } else {
        return res.status(400).json({ message: "无效的提现方式" });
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
      const withdrawalData = withdrawalMethod === 'trc20' 
        ? {
            userId,
            amount: amount.toString(),
            withdrawalMethod: 'TRC20',
            bankAccount: trc20Address,
            bankName: 'USDT-TRC20',
            transactionId: `W-${Date.now()}`,
          }
        : {
            userId,
            amount: amount.toString(),
            withdrawalMethod: '银行卡',
            bankAccount: `${bankAccount} (${accountName})`,
            bankName: bankName,
            transactionId: `W-${Date.now()}`,
          };
      
      const withdrawal = await storage.createWithdrawalRecord(withdrawalData);
      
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
      
      // 将令牌添加到有效令牌集合
      adminTokens.add(adminToken);
      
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
    // 从有效令牌集合中移除令牌
    const token = req.headers.authorization;
    if (token && adminTokens.has(token)) {
      adminTokens.delete(token);
    }
    
    if (req.session) {
      req.session.isAdmin = false;
      req.session.adminId = null;
      req.session.adminToken = null;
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
    const token = req.headers.authorization;
    
    if (req.session && req.session.isAdmin) {
      res.json({ isAdmin: true });
    } else if (token && adminTokens.has(token)) {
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
      
      // 为每个用户获取游戏余额、总充值和游戏ID
      const usersWithDetails = await Promise.all(
        users.map(async (user) => {
          const totalRecharge = await storage.getTotalRecharge(user.id);
          let gameBalance = '0.00';
          let gameUserId = null;
          
          try {
            // 获取游戏余额
            const { getGameBalance } = await import('./transferAPI');
            const balance = await getGameBalance(user.username);
            gameBalance = balance.toFixed(2);
          } catch (error) {
            console.log(`获取用户 ${user.username} 游戏余额失败:`, error);
          }
          
          // 获取游戏用户ID
          try {
            gameUserId = await storage.getGameCodeByUserId(user.id);
          } catch (error) {
            console.log(`获取用户 ${user.username} 游戏ID失败:`, error);
          }
          
          // 获取代理信息
          let agent = null;
          if (user.agentId) {
            agent = await storage.getAgent(user.agentId);
          }
          
          return {
            ...user,
            totalRecharge,
            gameBalance,
            gameUserId, // 添加游戏用户ID
            agent: agent ? { id: agent.id, username: agent.username } : null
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
      const { search, startDate, endDate } = req.query;
      
      // 解析日期范围
      const dateRange = {
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined
      };
      
      // 获取所有提现订单
      const allOrders = await storage.getAllWithdrawOrders(search, dateRange);
      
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
      
      // 直接更新提现记录状态为成功
      // 注意：用户余额在申请提现时已经扣除，这里只需要确认订单状态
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
  
  // 拒绝提现订单
  app.post('/api/admin/withdraw-orders/:id/reject', isAdmin, async (req: any, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const { reason = '审核未通过' } = req.body;
      
      // 获取提现记录
      const withdrawal = await storage.getWithdrawalRecord(orderId);
      if (!withdrawal) {
        return res.status(404).json({ message: "提现记录不存在" });
      }
      
      if (withdrawal.status !== 'pending') {
        return res.status(400).json({ message: "该提现记录已处理" });
      }
      
      // 更新提现记录状态为失败（这会自动退还余额）
      await storage.updateWithdrawalStatus(orderId, 'failed');
      
      res.json({
        success: true,
        message: "提现已拒绝，余额已退还"
      });
    } catch (error) {
      console.error('拒绝提现失败:', error);
      res.status(500).json({ 
        success: false,
        message: "拒绝提现失败" 
      });
    }
  });
  
  // 财务管理相关API
  app.get('/api/admin/finance/stats', isAdmin, async (req: any, res) => {
    try {
      const { startDate, endDate, username } = req.query;
      
      // 解析日期范围
      const dateRange = {
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined
      };
      
      const rechargeStats = await storage.getRechargeStatsByDateRange(dateRange, username);
      const withdrawalStats = await storage.getWithdrawalStatsByDateRange(dateRange, username);
      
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

      // 获取指定供应商的游戏列表
      const games = await getGameList(vendorCode, language);
      
      res.json({ 
        success: true,
        games: games 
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
        trc20Address: '',
        isRechargeEnabled: true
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
      const { rechargeContent, trc20Address, isRechargeEnabled } = req.body;
      
      const updatedSettings = await storage.updateRechargeSettings({
        rechargeContent,
        trc20Address,
        isRechargeEnabled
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

  // 上传活动图片
  app.post('/api/admin/upload/activity-image', isAdmin, async (req: any, res) => {
    try {
      const { image, position } = req.body;
      
      if (!image || !position) {
        return res.status(400).json({ message: "缺少图片数据或位置信息" });
      }
      
      // 将base64图片数据保存为文件
      const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      
      // 生成文件名
      const fileName = `activity_${position}_${Date.now()}.png`;
      const filePath = `attached_assets/${fileName}`;
      
      // 保存文件
      const fs = await import('fs/promises');
      await fs.writeFile(filePath, buffer);
      
      // 返回文件URL（相对路径）
      const imageUrl = `/${filePath}`;
      
      res.json({ 
        success: true, 
        imageUrl 
      });
    } catch (error) {
      console.error('上传活动图片失败:', error);
      res.status(500).json({ message: "上传活动图片失败" });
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
  
  // 用户充值提交（仅创建充值记录，等待管理员手动确认）
  app.post('/api/recharge/submit', isAuthenticated, async (req: any, res) => {
    try {
      const { amount, paymentMethod = 'TRC20-USDT' } = req.body;
      const userId = req.userId;
      
      if (!amount || parseFloat(amount) <= 0) {
        return res.status(400).json({ 
          success: false, 
          message: "无效的充值金额" 
        });
      }
      
      // 检查充值是否开启
      const settings = await storage.getRechargeSettings();
      if (!settings || !settings.isRechargeEnabled) {
        return res.status(400).json({ 
          success: false, 
          message: "充值通道暂不可用，请联系在线客服或者您的游戏经理充值",
          disabled: true
        });
      }
      
      // 创建充值记录（等待管理员确认）
      const rechargeRecord = await storage.createRechargeRecord({
        userId,
        amount: amount.toString(),
        paymentMethod,
        transactionId: `R-${Date.now()}`,
        status: 'pending'
      });
      
      res.json({ 
        success: true, 
        message: "充值申请已提交，请联系管理员确认",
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

  // 删除了区块链查询相关代码，现在只支持管理员手动确认充值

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
      const { startDate, endDate } = req.query;
      const agentId = parseInt(id);
      
      const dateRange: { startDate?: Date; endDate?: Date } = {};
      if (startDate && typeof startDate === 'string') {
        dateRange.startDate = new Date(startDate);
      }
      if (endDate && typeof endDate === 'string') {
        dateRange.endDate = new Date(endDate);
      }
      
      const stats = await storage.getAgentTeamStats(agentId, dateRange);
      
      // 获取每个成员的游戏余额
      const { getGameBalance } = await import('./transferAPI');
      const membersWithGameBalance = await Promise.all(
        stats.memberStats.map(async (memberStat) => {
          try {
            // 查找游戏用户代码映射
            const gameUserCode = await storage.getGameCodeByUserId(memberStat.user.id);
            if (gameUserCode) {
              const gameBalance = await getGameBalance(gameUserCode);
              const totalBalance = (parseFloat(memberStat.user.balance) + gameBalance).toFixed(2);
              return {
                id: memberStat.user.id,
                username: memberStat.user.username,
                balance: memberStat.user.balance,
                gameBalance: gameBalance.toFixed(2),
                totalBalance,
                createdAt: memberStat.user.createdAt,
                recharge: memberStat.recharge,
                withdrawal: memberStat.withdrawal
              };
            }
          } catch (error) {
            console.error(`获取用户${memberStat.user.username}游戏余额失败:`, error);
          }
          
          // 如果获取游戏余额失败，返回默认值
          return {
            id: memberStat.user.id,
            username: memberStat.user.username,
            balance: memberStat.user.balance,
            gameBalance: "0.00",
            totalBalance: memberStat.user.balance,
            createdAt: memberStat.user.createdAt,
            recharge: memberStat.recharge,
            withdrawal: memberStat.withdrawal
          };
        })
      );
      
      res.json({
        totalMembers: stats.totalMembers,
        totalRecharge: stats.totalRecharge,
        totalWithdrawal: stats.totalWithdrawal,
        members: membersWithGameBalance
      });
    } catch (error) {
      console.error('获取代理统计失败:', error);
      res.status(500).json({ success: false, message: "获取代理统计失败" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
