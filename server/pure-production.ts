// 纯生产环境入口文件 - 不包含任何开发依赖
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import MemoryStore from "memorystore";
import bcryptjs from "bcryptjs";
import { pool } from "./db";
import memoizee from "memoizee";
import axios from "axios";
import { z } from "zod";
import { 
  users, 
  agents, 
  financialRecords, 
  creditRecords, 
  withdrawRecords, 
  activities, 
  activityRecords,
  gameMappings,
  gameTransactions,
  customerServiceSettings,
  rechargeSettings
} from "../shared/schema";
import { eq, desc, and, sql, gte, lte, or, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// 初始化数据库
const db = drizzle(pool);

// Session Store
const MemoryStoreSession = MemoryStore(session);

// 中间件配置
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session配置
app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-secret-key",
    resave: false,
    saveUninitialized: false,
    store: new MemoryStoreSession({
      checkPeriod: 86400000 // 24小时
    }),
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24小时
    }
  })
);

// 静态文件服务
app.use("/assets", express.static(path.resolve(__dirname, "../attached_assets")));
app.use(express.static(path.resolve(__dirname, "../dist/public")));

// API Token缓存
const tokenCache = memoizee(
  async () => {
    try {
      const response = await axios.post(
        `${process.env.GOLDENGGATEX_API_URL}/sessions`,
        {
          client_id: process.env.GAME_CLIENT_ID,
          client_secret: process.env.GAME_CLIENT_SECRET
        },
        {
          timeout: 10000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
      return response.data.data.access_token;
    } catch (error) {
      console.error('获取API Token失败:', error);
      throw error;
    }
  },
  { 
    maxAge: 3600000, // 1小时
    promise: true
  }
);

// 导入所有路由
// 将 registerRoutes 函数内容直接包含在这里
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// 认证中间件
const requireAuth = (req: any, res: any, next: any) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "未登录" });
  }
  next();
};

const requireAdminAuth = (req: any, res: any, next: any) => {
  const adminToken = req.headers['x-admin-token'];
  if (!adminToken || adminToken !== 'admin-secret-token-2024') {
    return res.status(403).json({ error: "无权限访问" });
  }
  next();
};

const requireAgentAuth = (req: any, res: any, next: any) => {
  if (!req.session.agentId) {
    return res.status(401).json({ error: "未登录" });
  }
  next();
};

// 用户相关路由
app.post("/api/register", async (req, res) => {
  try {
    const { username, password, inviteCode } = req.body;
    
    // 检查用户名是否已存在
    const [existingUser] = await db.select().from(users).where(eq(users.username, username));
    if (existingUser) {
      return res.status(400).json({ error: "用户名已存在" });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    
    let agentId = null;
    if (inviteCode) {
      const [agent] = await db.select().from(agents).where(eq(agents.inviteCode, inviteCode));
      if (agent) {
        agentId = agent.id;
      }
    }

    const [newUser] = await db.insert(users).values({
      username,
      password: hashedPassword,
      balance: 0,
      agentId,
      inviteCode
    }).returning();

    req.session.userId = newUser.id;
    res.json({ success: true, user: { id: newUser.id, username: newUser.username } });
  } catch (error) {
    console.error('注册失败:', error);
    res.status(500).json({ error: "注册失败" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const [user] = await db.select().from(users).where(eq(users.username, username));
    if (!user) {
      return res.status(401).json({ error: "用户名或密码错误" });
    }

    const validPassword = await bcryptjs.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: "用户名或密码错误" });
    }

    req.session.userId = user.id;
    res.json({ 
      success: true, 
      user: { 
        id: user.id, 
        username: user.username,
        balance: user.balance
      } 
    });
  } catch (error) {
    console.error('登录失败:', error);
    res.status(500).json({ error: "登录失败" });
  }
});

app.post("/api/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "登出失败" });
    }
    res.json({ success: true });
  });
});

app.get("/api/user", requireAuth, async (req: any, res) => {
  try {
    const [user] = await db.select({
      id: users.id,
      username: users.username,
      balance: users.balance,
      agentId: users.agentId
    }).from(users).where(eq(users.id, req.session.userId));
    
    if (!user) {
      return res.status(404).json({ error: "用户不存在" });
    }
    
    res.json(user);
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(500).json({ error: "获取用户信息失败" });
  }
});

// 游戏相关路由
app.get("/api/games", async (req, res) => {
  try {
    const accessToken = await tokenCache();
    const response = await axios.get(
      `${process.env.GOLDENGGATEX_API_URL}/games`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );
    res.json(response.data);
  } catch (error) {
    console.error('获取游戏列表失败:', error);
    res.status(500).json({ error: "获取游戏列表失败" });
  }
});

app.post("/api/games/launch", requireAuth, async (req: any, res) => {
  try {
    const { gameId } = req.body;
    const userId = req.session.userId;
    
    // 获取用户信息
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      return res.status(404).json({ error: "用户不存在" });
    }

    // 检查游戏映射
    let [gameMapping] = await db.select().from(gameMappings).where(eq(gameMappings.userId, userId));
    
    if (!gameMapping) {
      // 创建游戏用户
      const accessToken = await tokenCache();
      const createUserResponse = await axios.post(
        `${process.env.GOLDENGGATEX_API_URL}/users`,
        {
          username: `${user.username}_${Date.now()}`,
          balance: user.balance
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const gameUserId = createUserResponse.data.data.id;
      
      // 保存映射关系
      [gameMapping] = await db.insert(gameMappings).values({
        userId,
        gameUserId,
        gameUsername: createUserResponse.data.data.username
      }).returning();
    }

    // 启动游戏
    const accessToken = await tokenCache();
    const launchResponse = await axios.post(
      `${process.env.GOLDENGGATEX_API_URL}/sessions/${gameMapping.gameUserId}`,
      {
        game_id: gameId,
        return_url: `${process.env.REPLIT_DEV_DOMAIN || 'http://localhost:5000'}/games`
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    res.json({
      success: true,
      gameUrl: launchResponse.data.data.url
    });
  } catch (error) {
    console.error('启动游戏失败:', error);
    res.status(500).json({ error: "启动游戏失败" });
  }
});

// 管理员路由
app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (username === 'admin' && password === '123456') {
      res.json({ 
        success: true, 
        token: 'admin-secret-token-2024'
      });
    } else {
      res.status(401).json({ error: "用户名或密码错误" });
    }
  } catch (error) {
    console.error('管理员登录失败:', error);
    res.status(500).json({ error: "登录失败" });
  }
});

app.get("/api/admin/users", requireAdminAuth, async (req, res) => {
  try {
    const allUsers = await db.select({
      id: users.id,
      username: users.username,
      balance: users.balance,
      agentId: users.agentId,
      inviteCode: users.inviteCode,
      createdAt: users.createdAt
    }).from(users).orderBy(desc(users.createdAt));
    
    res.json(allUsers);
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).json({ error: "获取用户列表失败" });
  }
});

app.patch("/api/admin/users/:id/balance", requireAdminAuth, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { amount, type } = req.body;
    
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      return res.status(404).json({ error: "用户不存在" });
    }

    const newBalance = type === 'add' ? user.balance + amount : user.balance - amount;
    
    if (newBalance < 0) {
      return res.status(400).json({ error: "余额不足" });
    }

    await db.update(users).set({ balance: newBalance }).where(eq(users.id, userId));
    
    // 记录信用变化
    await db.insert(creditRecords).values({
      userId,
      amount: type === 'add' ? amount : -amount,
      type: type === 'add' ? 'admin_add' : 'admin_deduct',
      balance: newBalance,
      description: `管理员${type === 'add' ? '增加' : '扣除'}余额`
    });

    res.json({ success: true, newBalance });
  } catch (error) {
    console.error('更新余额失败:', error);
    res.status(500).json({ error: "更新余额失败" });
  }
});

// 代理相关路由
app.post("/api/agent/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const [agent] = await db.select().from(agents).where(eq(agents.username, username));
    if (!agent) {
      return res.status(401).json({ error: "用户名或密码错误" });
    }

    const validPassword = await bcryptjs.compare(password, agent.password);
    if (!validPassword) {
      return res.status(401).json({ error: "用户名或密码错误" });
    }

    req.session.agentId = agent.id;
    res.json({ 
      success: true, 
      agent: { 
        id: agent.id, 
        username: agent.username,
        inviteCode: agent.inviteCode
      } 
    });
  } catch (error) {
    console.error('代理登录失败:', error);
    res.status(500).json({ error: "登录失败" });
  }
});

// 充值相关路由
app.post("/api/recharge", requireAuth, async (req: any, res) => {
  try {
    const { amount, channelId } = req.body;
    const userId = req.session.userId;
    
    // 创建充值订单
    const orderId = `R${Date.now()}${Math.random().toString(36).substr(2, 9)}`.toUpperCase();
    
    const [record] = await db.insert(financialRecords).values({
      userId,
      orderId,
      type: 'recharge',
      amount,
      status: 'pending'
    }).returning();

    res.json({
      success: true,
      orderId,
      amount
    });
  } catch (error) {
    console.error('创建充值订单失败:', error);
    res.status(500).json({ error: "创建充值订单失败" });
  }
});

// 提现相关路由
app.post("/api/withdraw", requireAuth, async (req: any, res) => {
  try {
    const { amount, accountInfo } = req.body;
    const userId = req.session.userId;
    
    // 检查余额
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.balance < amount) {
      return res.status(400).json({ error: "余额不足" });
    }

    // 创建提现记录
    const [record] = await db.insert(withdrawRecords).values({
      userId,
      amount,
      accountInfo,
      status: 'pending'
    }).returning();

    // 扣除余额
    await db.update(users).set({ 
      balance: user.balance - amount 
    }).where(eq(users.id, userId));

    res.json({
      success: true,
      record
    });
  } catch (error) {
    console.error('创建提现订单失败:', error);
    res.status(500).json({ error: "创建提现订单失败" });
  }
});

// 活动相关路由
app.get("/api/activities", async (req, res) => {
  try {
    const activeActivities = await db.select().from(activities)
      .where(
        and(
          eq(activities.isActive, true),
          lte(activities.startTime, new Date()),
          gte(activities.endTime, new Date())
        )
      );
    
    res.json(activeActivities);
  } catch (error) {
    console.error('获取活动列表失败:', error);
    res.status(500).json({ error: "获取活动列表失败" });
  }
});

// 客服设置路由
app.get("/api/settings/customer-service", async (req, res) => {
  try {
    const settings = await db.select().from(customerServiceSettings);
    res.json(settings);
  } catch (error) {
    console.error('获取客服设置失败:', error);
    res.status(500).json({ error: "获取客服设置失败" });
  }
});

// 充值设置路由
app.get("/api/settings/recharge", async (req, res) => {
  try {
    const settings = await db.select().from(rechargeSettings);
    res.json(settings);
  } catch (error) {
    console.error('获取充值设置失败:', error);
    res.status(500).json({ error: "获取充值设置失败" });
  }
});

// 所有其他路由返回index.html
app.get("*", (req, res) => {
  res.sendFile(path.resolve(__dirname, "../dist/public/index.html"));
});

// 错误处理
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('服务器错误:', err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器
app.listen(PORT, "0.0.0.0", () => {
  console.log(`生产服务器运行在端口 ${PORT}`);
  console.log(`环境: ${process.env.NODE_ENV}`);
  console.log(`数据库: ${process.env.PGDATABASE}`);
});

// 优雅关闭
process.on('SIGTERM', async () => {
  console.log('收到SIGTERM信号，正在关闭服务器...');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('收到SIGINT信号，正在关闭服务器...');
  await pool.end();
  process.exit(0);
});