import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import MemoryStore from "memorystore";
import { storage } from "./storage";
import { insertUserSchema, insertGameRoundSchema } from "@shared/schema";
import { gameService } from "./services/gameService";
import { winRateController } from "./services/winRateController";
import crypto from "crypto";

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
  if (token && token.startsWith('admin_') && req.session && req.session.adminToken === token) {
    return next();
  }

  return res.status(401).json({ message: "管理员未登录" });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure session middleware
  const MemStore = MemoryStore(session);
  app.use(session({
    secret: 'casino-session-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    store: new MemStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    cookie: {
      secure: false, // set to true in production with HTTPS
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Auth routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username);
      if (existingUser) {
        return res.status(400).json({ message: "用户名已存在" });
      }

      // Hash password (in production, use proper hashing)
      const hashedPassword = crypto.createHash('sha256').update(userData.password).digest('hex');
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword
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

  // 管理员登录
  app.post('/api/admin/login', async (req, res) => {
    const { username, password } = req.body;
    
    // 管理员账号验证
    const ADMIN_USERNAME = 'admin';
    const ADMIN_PASSWORD = 'casino888'; // 请修改为您想要的密码
    
    if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }
    
    // 设置管理员会话（基于session，不使用数据库）
    req.session.isAdmin = true;
    req.session.adminId = 'admin';
    
    // 生成一个特殊的管理员令牌用于API调用
    const adminToken = 'admin_' + generateToken();
    req.session.adminToken = adminToken;
    
    res.json({ 
      message: '管理员登录成功',
      isAdmin: true,
      token: adminToken // 返回令牌供前端存储
    });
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
    if (req.session && req.session.isAdmin) {
      res.json({ isAdmin: true });
    } else {
      res.status(401).json({ message: '未登录' });
    }
  });

  // Game routes
  app.get('/api/games', async (req, res) => {
    try {
      const category = req.query.category as string;
      const games = category 
        ? await storage.getGamesByCategory(category)
        : await storage.getAllGames();
      res.json(games);
    } catch (error) {
      res.status(500).json({ message: "获取游戏列表失败" });
    }
  });

  app.get('/api/games/:id', async (req, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const game = await storage.getGame(gameId);
      if (!game) {
        return res.status(404).json({ message: "游戏不存在" });
      }
      res.json(game);
    } catch (error) {
      res.status(500).json({ message: "获取游戏失败" });
    }
  });

  // Game play routes
  app.post('/api/games/:id/spin', isAuthenticated, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { betAmount, useFreeSpins } = req.body;

      if (!betAmount || parseFloat(betAmount) <= 0) {
        return res.status(400).json({ message: "投注金额无效" });
      }

      const user = await storage.getUser(req.userId);
      const game = await storage.getGame(gameId);

      if (!user || !game) {
        return res.status(404).json({ message: "用户或游戏不存在" });
      }

      // 如果不是免费旋转，检查余额
      if (!useFreeSpins && parseFloat(user.balance) < parseFloat(betAmount)) {
        return res.status(400).json({ message: "余额不足" });
      }

      // 获取游戏设置
      const gameSettings = await storage.getGameSettings(gameId);
      
      // Generate game result with win rate control
      const result = await gameService.playSlotGame(game, parseFloat(betAmount), gameSettings);
      const winAmount = winRateController.calculateWinAmount(game, parseFloat(betAmount), result);
      
      // 调试0.03元问题
      if (winAmount > 0 && winAmount < 0.5) {
        console.log('异常低赔付追踪:', {
          betAmount,
          multiplier: result.multiplier,
          lines: result.lines,
          winAmount,
          reels: result.reels.map(r => r.map(s => s.substring(s.lastIndexOf('/') + 1, s.lastIndexOf('.'))).join(',')).join(' | ')
        });
      }

      // Update user balance
      // 如果是免费旋转，不扣除投注金额
      const balanceChange = useFreeSpins ? winAmount : winAmount - parseFloat(betAmount);
      const newBalance = (parseFloat(user.balance) + balanceChange).toFixed(2);
      await storage.updateUserBalance(req.userId, newBalance);

      // Record game round
      await storage.createGameRound({
        userId: req.userId,
        gameId,
        betAmount,
        winAmount: winAmount.toFixed(2),
        result: JSON.stringify(result)
      });

      res.json({
        result,
        winAmount,
        newBalance,
        isWin: winAmount > 0
      });
    } catch (error) {
      console.error('Spin error:', error);
      res.status(500).json({ message: "游戏错误" });
    }
  });

  // Mahjong game play route
  app.post('/api/games/:id/play', isAuthenticated, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { betAmount } = req.body;

      if (!betAmount || parseFloat(betAmount) <= 0) {
        return res.status(400).json({ message: "投注金额无效" });
      }

      const user = await storage.getUser(req.userId);
      const game = await storage.getGame(gameId);

      if (!user || !game) {
        return res.status(404).json({ message: "用户或游戏不存在" });
      }

      if (parseFloat(user.balance) < parseFloat(betAmount)) {
        return res.status(400).json({ message: "余额不足" });
      }

      // 麻将游戏特殊处理
      if (game.name === '麻将糊了') {
        const symbols = ['🀄', '🀅', '🀆', '一万', '九万', '一条', '九条', '一筒', '九筒', '东风'];
        const symbolValues: Record<string, number> = {
          '🀄': 10, '🀅': 9, '🀆': 8, '一万': 7, '九万': 6,
          '一条': 5, '九条': 4, '一筒': 3, '九筒': 2, '东风': 1
        };

        // 生成4x4麻将牌面
        const tiles = Array(4).fill(null).map(() =>
          Array(4).fill(null).map(() => {
            const randomIndex = Math.floor(Math.random() * symbols.length);
            return symbols[randomIndex];
          })
        );

        // 计算赢钱（简单逻辑：相同牌面越多，赢得越多）
        let multiplier = 0;
        const tileCount: Record<string, number> = {};
        
        tiles.flat().forEach(tile => {
          tileCount[tile] = (tileCount[tile] || 0) + 1;
        });

        // 根据相同牌面数量计算倍数
        Object.entries(tileCount).forEach(([tile, count]) => {
          const value = symbolValues[tile] || 1;
          if (count >= 4) multiplier += value * 3;  // 4个相同
          else if (count >= 3) multiplier += value * 1.5;  // 3个相同
          else if (count >= 2) multiplier += value * 0.5;  // 2个相同
        });

        // 控制RTP在75%-85%范围内
        const rtp = parseFloat(game.rtp || "80") / 100;
        const randomFactor = 0.8 + Math.random() * 0.4; // 0.8-1.2的随机因子
        multiplier = multiplier * rtp * randomFactor;

        const winAmount = parseFloat(betAmount) * multiplier;
        const newBalance = (parseFloat(user.balance) - parseFloat(betAmount) + winAmount).toFixed(2);
        
        await storage.updateUserBalance(req.userId, newBalance);

        // 记录游戏回合
        await storage.createGameRound({
          userId: req.userId,
          gameId,
          betAmount,
          winAmount: winAmount.toFixed(2),
          result: JSON.stringify({ tiles, multiplier })
        });

        res.json({
          tiles,
          winAmount: parseFloat(winAmount.toFixed(2)),
          newBalance,
          user: { ...user, balance: newBalance }
        });
      } else {
        // 其他游戏类型使用原有逻辑
        return res.status(400).json({ message: "此端点仅支持麻将游戏" });
      }
    } catch (error) {
      console.error('Mahjong game error:', error);
      res.status(500).json({ message: "游戏错误" });
    }
  });

  app.post('/api/games/:id/fish', isAuthenticated, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { betAmount, targetFish } = req.body;

      const user = await storage.getUser(req.userId);
      const game = await storage.getGame(gameId);

      if (!user || !game) {
        return res.status(404).json({ message: "用户或游戏不存在" });
      }

      if (parseFloat(user.balance) < parseFloat(betAmount)) {
        return res.status(400).json({ message: "余额不足" });
      }

      // Generate fishing game result
      const result = await gameService.playFishingGame(game, parseFloat(betAmount), targetFish);
      const winAmount = winRateController.calculateWinAmount(game, parseFloat(betAmount), result);

      // Update user balance
      const newBalance = (parseFloat(user.balance) - parseFloat(betAmount) + winAmount).toFixed(2);
      await storage.updateUserBalance(req.userId, newBalance);

      // Record game round
      await storage.createGameRound({
        userId: req.userId,
        gameId,
        betAmount,
        winAmount: winAmount.toFixed(2),
        result: JSON.stringify(result)
      });

      res.json({
        result,
        winAmount,
        newBalance,
        isWin: winAmount > 0
      });
    } catch (error) {
      console.error('Fish game error:', error);
      res.status(500).json({ message: "游戏错误" });
    }
  });

  // User history
  app.get('/api/user/history', isAuthenticated, async (req: any, res) => {
    try {
      const rounds = await storage.getUserGameRounds(req.userId, 20);
      res.json(rounds);
    } catch (error) {
      res.status(500).json({ message: "获取历史记录失败" });
    }
  });

  // 游戏设置管理 API (需要管理员权限)
  app.get('/api/admin/games/:id/settings', isAdmin, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const settings = await storage.getGameSettings(gameId);
      
      // 获取当前游戏信息
      const game = await storage.getGame(gameId);
      if (!game) {
        return res.status(404).json({ message: "游戏不存在" });
      }
      
      res.json({
        game,
        settings,
        currentRtp: game.rtp
      });
    } catch (error) {
      res.status(500).json({ message: "获取游戏设置失败" });
    }
  });
  
  // 更新游戏RTP
  app.post('/api/admin/games/:id/rtp', isAdmin, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { rtp } = req.body;
      
      if (rtp < 75 || rtp > 85) {
        return res.status(400).json({ message: "RTP必须在75%到85%之间" });
      }
      
      // 更新游戏RTP
      await storage.setGameSetting(gameId, 'rtp', rtp.toString());
      winRateController.setGameRtp(gameId, rtp);
      
      res.json({ message: "RTP更新成功", rtp });
    } catch (error) {
      res.status(500).json({ message: "更新RTP失败" });
    }
  });
  
  // 更新符号权重
  app.post('/api/admin/games/:id/weights', isAdmin, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { weights } = req.body;
      
      // 验证权重总和
      const totalWeight = Object.values(weights).reduce((sum: number, w: any) => sum + w, 0);
      if (totalWeight !== 100) {
        return res.status(400).json({ message: "权重总和必须等于100" });
      }
      
      await storage.setGameSetting(gameId, 'symbolWeights', JSON.stringify(weights));
      res.json({ message: "权重更新成功", weights });
    } catch (error) {
      res.status(500).json({ message: "更新权重失败" });
    }
  });
  
  // 更新特殊符号概率
  app.post('/api/admin/games/:id/special-symbols', isAdmin, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { wildProbability, scatterProbability } = req.body;
      
      // 验证概率范围
      if (wildProbability < 0 || wildProbability > 10 || scatterProbability < 0 || scatterProbability > 10) {
        return res.status(400).json({ message: "概率必须在0%到10%之间" });
      }
      
      await storage.setGameSetting(gameId, 'wildProbability', wildProbability.toString());
      await storage.setGameSetting(gameId, 'scatterProbability', scatterProbability.toString());
      
      res.json({ 
        message: "特殊符号概率更新成功", 
        wildProbability,
        scatterProbability
      });
    } catch (error) {
      res.status(500).json({ message: "更新特殊符号概率失败" });
    }
  });

  // 更新赔付表
  app.post('/api/admin/games/:id/payouts', isAdmin, async (req: any, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { payouts } = req.body;
      
      // 获取现有的赔付表
      const gameSettings = await storage.getGameSettings(gameId);
      const payoutSetting = gameSettings.find(s => s.setting === 'payoutTable');
      let existingPayouts = {};
      
      if (payoutSetting) {
        try {
          existingPayouts = JSON.parse(payoutSetting.value);
        } catch (e) {
          console.error('Failed to parse existing payouts:', e);
        }
      }
      
      // 合并新的赔付数据和现有数据
      const mergedPayouts = { ...existingPayouts, ...payouts };
      
      await storage.setGameSetting(gameId, 'payoutTable', JSON.stringify(mergedPayouts));
      res.json({ message: "赔付表更新成功", payouts: mergedPayouts });
    } catch (error) {
      res.status(500).json({ message: "更新赔付表失败" });
    }
  });

  // 获取团队报表
  app.get('/api/admin/report', isAdmin, async (req: any, res) => {
    try {
      const date = req.query.date ? new Date(req.query.date) : new Date();
      const username = req.query.username as string;
      const report = await storage.getAllUsersReport(date, username);
      res.json(report);
    } catch (error) {
      console.error('获取团队报表失败:', error);
      res.status(500).json({ message: "获取团队报表失败" });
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

  // 获取用户每日统计
  app.get('/api/admin/users/:id/daily-stats', isAdmin, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const date = req.query.date ? new Date(req.query.date) : new Date();
      const stats = await storage.getUserDailyStats(userId, date);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "获取用户统计失败" });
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

  const httpServer = createServer(app);
  return httpServer;
}
