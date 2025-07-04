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
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        await storage.deleteSession(token);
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

      // Generate game result with win rate control
      const result = await gameService.playSlotGame(game, parseFloat(betAmount));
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
      console.error('Spin error:', error);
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

  const httpServer = createServer(app);
  return httpServer;
}
