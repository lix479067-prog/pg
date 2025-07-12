const express = require('express');
const session = require('express-session');
const MemoryStore = require('memorystore')(session);
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
const cors = require('cors');
const { z } = require('zod');
require('dotenv').config();

// 引入游戏API模块
const gameAPI = require('./gameAPI');

// 数据库连接池配置
const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  maxUses: 10000,
  allowExitOnIdle: true
});

// 处理连接池错误
pool.on('error', (err) => {
  console.error('数据库连接池错误:', err);
});

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 5000;

// 中间件配置
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS配置 - Windows环境友好
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Session配置
app.set('trust proxy', 1);
app.use(session({
  secret: process.env.SESSION_SECRET || 'dfh123-casino-secret-2025',
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 86400000 // 24小时
  }),
  cookie: {
    secure: false, // Windows本地环境设为false
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24小时
    sameSite: 'lax',
    path: '/'
  }
}));

// 工具函数
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// 用户验证模式
const insertUserSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6)
});

// 认证中间件
const isAuthenticated = async (req, res, next) => {
  try {
    let userId = null;
    
    // 从session获取userId
    if (req.session && req.session.userId) {
      userId = req.session.userId;
    }
    
    // 从Authorization header获取token
    if (!userId) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.replace('Bearer ', '');
        const sessionResult = await pool.query(
          'SELECT user_id FROM user_sessions WHERE token = $1 AND expires_at > NOW()',
          [token]
        );
        
        if (sessionResult.rows.length > 0) {
          userId = sessionResult.rows[0].user_id;
        }
      }
    }
    
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    // 获取用户信息
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    req.userId = userId;
    req.user = userResult.rows[0];
    next();
  } catch (error) {
    console.error('认证错误:', error);
    res.status(500).json({ message: "服务器错误" });
  }
};

// 管理员认证中间件
const isAdmin = async (req, res, next) => {
  try {
    if (req.session && req.session.adminId) {
      const adminResult = await pool.query('SELECT * FROM users WHERE id = $1 AND username = $2', [req.session.adminId, 'admin']);
      if (adminResult.rows.length > 0) {
        req.admin = adminResult.rows[0];
        return next();
      }
    }
    return res.status(401).json({ message: "管理员未登录" });
  } catch (error) {
    console.error('管理员认证错误:', error);
    res.status(500).json({ message: "服务器错误" });
  }
};

// 代理认证中间件
const isAgentAuthenticated = async (req, res, next) => {
  try {
    if (req.session && req.session.agentId) {
      const agentResult = await pool.query('SELECT * FROM agents WHERE id = $1', [req.session.agentId]);
      if (agentResult.rows.length > 0) {
        req.agent = agentResult.rows[0];
        return next();
      }
    }
    return res.status(401).json({ message: "代理未登录" });
  } catch (error) {
    console.error('代理认证错误:', error);
    res.status(500).json({ message: "服务器错误" });
  }
};

// ============= 用户认证路由 =============

// 用户注册
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, inviteCode } = req.body;
    const userData = insertUserSchema.parse({ username, password });
    
    // 检查用户是否已存在
    const existingUser = await pool.query('SELECT id FROM users WHERE username = $1', [userData.username]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: "用户名已存在" });
    }

    // 检查邀请码
    let agentId = null;
    if (inviteCode) {
      const agentResult = await pool.query('SELECT id FROM agents WHERE invite_code = $1 AND status = $2', [inviteCode, 'active']);
      if (agentResult.rows.length === 0) {
        return res.status(400).json({ message: "邀请码无效" });
      }
      agentId = agentResult.rows[0].id;
    }

    // 使用bcrypt哈希密码
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    
    // 创建用户
    const userResult = await pool.query(
      'INSERT INTO users (username, password, balance, agent_id, invite_code) VALUES ($1, $2, $3, $4, $5) RETURNING id, username, balance',
      [userData.username, hashedPassword, '0.00', agentId, inviteCode]
    );
    
    const user = userResult.rows[0];
    
    // 创建session
    req.session.userId = user.id;
    
    // 创建token
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    await pool.query(
      'INSERT INTO user_sessions (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, token, expiresAt]
    );
    
    res.json({ 
      user: { id: user.id, username: user.username, balance: user.balance },
      token 
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(400).json({ message: "注册失败" });
  }
});

// 用户登录
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ message: "请输入用户名和密码" });
    }
    
    // 查找用户
    const userResult = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ message: "用户名或密码错误" });
    }
    
    const user = userResult.rows[0];
    
    // 兼容SHA256和bcrypt两种密码格式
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
        await pool.query('UPDATE users SET password = $1 WHERE id = $2', [newHashedPassword, user.id]);
        console.log(`用户 ${username} 密码已升级为bcrypt格式`);
      }
    }
    
    if (!isPasswordValid) {
      return res.status(401).json({ message: "用户名或密码错误" });
    }
    
    // 创建session
    req.session.userId = user.id;
    
    // 创建token
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    await pool.query(
      'INSERT INTO user_sessions (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, token, expiresAt]
    );
    
    res.json({ 
      user: { id: user.id, username: user.username, balance: user.balance },
      token 
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(400).json({ message: "登录失败" });
  }
});

// 获取用户信息
app.get('/api/auth/me', isAuthenticated, async (req, res) => {
  try {
    const user = await pool.query('SELECT id, username, balance FROM users WHERE id = $1', [req.userId]);
    if (user.rows.length === 0) {
      return res.status(404).json({ message: "用户不存在" });
    }
    res.json(user.rows[0]);
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(400).json({ message: "获取用户信息失败" });
  }
});

// 用户登出 - 修复版本，不需要认证即可退出
app.post('/api/auth/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      await pool.query('DELETE FROM user_sessions WHERE token = $1', [token]);
    }
    
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('Session销毁错误:', err);
        }
      });
    }
    
    res.json({ message: "退出成功" });
  } catch (error) {
    console.error('登出错误:', error);
    res.status(400).json({ message: "退出失败" });
  }
});

// ============= 管理员路由 =============

// 管理员登录
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (username !== 'admin' || password !== '123456') {
      return res.status(401).json({ message: "管理员账号或密码错误" });
    }
    
    // 获取或创建admin用户
    let adminResult = await pool.query('SELECT * FROM users WHERE username = $1', ['admin']);
    let admin;
    
    if (adminResult.rows.length === 0) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      const createResult = await pool.query(
        'INSERT INTO users (username, password, balance) VALUES ($1, $2, $3) RETURNING *',
        ['admin', hashedPassword, '999999.99']
      );
      admin = createResult.rows[0];
    } else {
      admin = adminResult.rows[0];
    }
    
    req.session.adminId = admin.id;
    res.json({ success: true, admin: { id: admin.id, username: admin.username } });
  } catch (error) {
    console.error('管理员登录错误:', error);
    res.status(500).json({ message: "登录失败" });
  }
});

// 管理员登出
app.post('/api/admin/logout', (req, res) => {
  req.session.adminId = undefined;
  res.json({ success: true });
});

// 检查管理员状态
app.get('/api/admin/check', (req, res) => {
  res.json({ isAuthenticated: !!req.session.adminId });
});

// ============= 代理路由 =============

// 代理登录
app.post('/api/agent/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ message: "请输入用户名和密码" });
    }
    
    const agentResult = await pool.query('SELECT * FROM agents WHERE username = $1', [username]);
    if (agentResult.rows.length === 0) {
      return res.status(401).json({ message: "用户名或密码错误" });
    }
    
    const agent = agentResult.rows[0];
    
    if (agent.status !== 'active') {
      return res.status(403).json({ message: "账户已被禁用" });
    }
    
    const isValid = await bcrypt.compare(password, agent.password);
    if (!isValid) {
      return res.status(401).json({ message: "用户名或密码错误" });
    }
    
    req.session.agentId = agent.id;
    res.json({
      id: agent.id,
      username: agent.username,
      inviteCode: agent.invite_code,
    });
  } catch (error) {
    console.error('代理登录失败:', error);
    res.status(500).json({ message: "登录失败" });
  }
});

// 代理登出
app.post('/api/agent/logout', (req, res) => {
  req.session.agentId = undefined;
  res.json({ success: true });
});

// 获取代理信息
app.get('/api/agent/me', isAgentAuthenticated, async (req, res) => {
  res.json({
    id: req.agent.id,
    username: req.agent.username,
    inviteCode: req.agent.invite_code,
  });
});

// 获取团队成员
app.get('/api/agent/team', isAgentAuthenticated, async (req, res) => {
  try {
    const membersResult = await pool.query(
      'SELECT id, username, balance, created_at FROM users WHERE agent_id = $1 ORDER BY created_at DESC',
      [req.agent.id]
    );
    
    // 为每个成员获取游戏余额
    const membersWithGameBalance = await Promise.all(
      membersResult.rows.map(async (member) => {
        let gameBalance = '0.00';
        try {
          const balance = await gameAPI.getGameBalance(member.username);
          gameBalance = balance.toFixed(2);
        } catch (error) {
          console.log(`获取用户 ${member.username} 游戏余额失败`);
        }
        
        const platformBalance = parseFloat(member.balance);
        const totalBalance = (platformBalance + parseFloat(gameBalance)).toFixed(2);
        
        return {
          ...member,
          gameBalance,
          totalBalance
        };
      })
    );
    
    res.json({ members: membersWithGameBalance });
  } catch (error) {
    console.error('获取团队成员失败:', error);
    res.status(500).json({ message: "获取团队成员失败" });
  }
});

// ============= 游戏路由 =============

// 获取游戏列表
app.post('/api/games/list', isAuthenticated, async (req, res) => {
  try {
    console.log('获取游戏列表请求');
    const games = await gameAPI.getGameList();
    console.log('获取到游戏数量:', games.length);
    res.json({ success: true, games });
  } catch (error) {
    console.error('获取游戏列表错误:', error);
    res.status(500).json({ error: error.message || "获取游戏列表失败" });
  }
});

// 启动游戏
app.post('/api/games/launch', isAuthenticated, async (req, res) => {
  try {
    const { gameCode, vendorCode = 'casino-evolution' } = req.body;
    const user = await pool.query('SELECT * FROM users WHERE id = $1', [req.userId]);
    
    if (!user.rows[0]) {
      return res.status(404).json({ message: "用户不存在" });
    }
    
    if (!gameCode) {
      return res.status(400).json({ message: "游戏代码不能为空" });
    }
    
    console.log('启动游戏:', gameCode, '用户:', user.rows[0].username);
    
    // 生成游戏URL
    const lobbyUrl = `${req.protocol}://${req.get('host')}`;
    const gameUrl = await gameAPI.generateGameUrl(
      gameCode, 
      user.rows[0].username,
      vendorCode,
      'zh-CN',
      lobbyUrl,
      user.rows[0].id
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
      message: error.message || "启动游戏失败，请稍后再试" 
    });
  }
});

// 获取游戏余额
app.post('/api/game/balance', isAuthenticated, async (req, res) => {
  try {
    // 返回模拟的游戏余额
    res.json({ 
      success: true, 
      balance: req.user.balance || '0.00' 
    });
  } catch (error) {
    console.error('获取游戏余额错误:', error);
    res.status(500).json({ message: "获取游戏余额失败" });
  }
});

// ============= 设置路由 =============

// 获取客服设置
app.get('/api/settings/customer-service', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM customer_service_settings LIMIT 1');
    const settings = result.rows[0] || {
      online_service_link: '',
      telegram_link: '',
      content: '如需帮助，请联系客服'
    };
    res.json({ success: true, settings });
  } catch (error) {
    console.error('获取客服设置错误:', error);
    res.status(500).json({ message: "获取客服设置失败" });
  }
});

// 获取活动设置
app.get('/api/settings/activity', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM activity_settings LIMIT 1');
    const settings = result.rows[0] || {
      title: '精彩活动',
      description: '敬请期待更多精彩活动',
      is_active: false,
      images: []
    };
    res.json({ success: true, settings });
  } catch (error) {
    console.error('获取活动设置错误:', error);
    res.status(500).json({ message: "获取活动设置失败" });
  }
});

// 获取充值设置
app.get('/api/settings/recharge', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM recharge_settings LIMIT 1');
    const settings = result.rows[0] || {
      is_recharge_enabled: true,
      min_amount: '10',
      max_amount: '50000',
      trc20_address: ''
    };
    res.json({ success: true, settings });
  } catch (error) {
    console.error('获取充值设置错误:', error);
    res.status(500).json({ message: "获取充值设置失败" });
  }
});

// ============= 充值提现路由 =============

// 用户充值申请
app.post('/api/user/recharge', isAuthenticated, async (req, res) => {
  try {
    const { amount } = req.body;
    const userId = req.userId;
    
    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ message: "充值金额必须大于0" });
    }
    
    // 检查充值是否开启
    const settingsResult = await pool.query('SELECT is_recharge_enabled FROM recharge_settings LIMIT 1');
    const settings = settingsResult.rows[0];
    
    if (!settings || !settings.is_recharge_enabled) {
      return res.status(400).json({ message: "充值通道暂不可用，请联系在线客服或者您的游戏经理充值" });
    }
    
    // 创建充值订单
    const orderResult = await pool.query(
      'INSERT INTO pending_recharge_orders (user_id, amount, status) VALUES ($1, $2, $3) RETURNING *',
      [userId, amount, 'pending']
    );
    
    res.json({ 
      success: true, 
      order: orderResult.rows[0],
      message: "充值订单已创建，请等待管理员确认" 
    });
  } catch (error) {
    console.error('充值申请错误:', error);
    res.status(500).json({ message: "充值申请失败" });
  }
});

// 用户提现申请
app.post('/api/user/withdraw', isAuthenticated, async (req, res) => {
  try {
    const { amount, withdrawalMethod, trc20Address, bankAccount, bankName, accountName } = req.body;
    const userId = req.userId;
    
    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ message: "提现金额必须大于0" });
    }
    
    // 验证提现方式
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
    
    // 检查余额
    const user = await pool.query('SELECT balance FROM users WHERE id = $1', [userId]);
    const currentBalance = parseFloat(user.rows[0].balance);
    const withdrawAmount = parseFloat(amount);
    
    if (withdrawAmount > currentBalance) {
      return res.status(400).json({ message: "余额不足" });
    }
    
    // 创建提现记录
    const withdrawResult = await pool.query(
      'INSERT INTO withdrawal_records (user_id, amount, withdrawal_method, trc20_address, bank_account, bank_name, account_name, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [userId, amount, withdrawalMethod, trc20Address, bankAccount, bankName, accountName, 'pending']
    );
    
    res.json({ 
      success: true, 
      withdrawal: withdrawResult.rows[0],
      message: "提现申请已提交，请等待审核" 
    });
  } catch (error) {
    console.error('提现申请错误:', error);
    res.status(500).json({ message: "提现申请失败" });
  }
});

// ============= 游戏相关API =============

// 获取游戏余额
app.get('/api/game/balance', isAuthenticated, async (req, res) => {
  try {
    const userId = req.userId;
    const user = await getUserById(userId);
    
    if (!user) {
      return res.status(404).json({ message: "用户不存在" });
    }
    
    const balance = await gameAPI.getGameBalance(user.username);
    res.json({ 
      success: true,
      balance: balance.toFixed(2),
      username: user.username
    });
  } catch (error) {
    console.error('获取游戏余额失败:', error);
    res.status(500).json({ message: "获取游戏余额失败" });
  }
});

// 转入游戏
app.post('/api/game/deposit', isAuthenticated, async (req, res) => {
  try {
    const userId = req.userId;
    const { amount } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "转入金额必须大于0" });
    }
    
    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "用户不存在" });
    }
    
    // 检查平台余额
    const currentBalance = parseFloat(user.balance);
    if (currentBalance < amount) {
      return res.status(400).json({ message: "平台余额不足" });
    }
    
    // 生成订单号
    const orderNo = `D${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    // 先扣除平台余额
    const newBalance = (currentBalance - amount).toFixed(2);
    await updateUserBalance(userId, newBalance);
    
    // 转入游戏
    const success = await gameAPI.depositToGame(user.username, amount, orderNo);
    
    if (success) {
      // 记录交易
      await createCreditHistory({
        userId,
        amount: `-${amount}`,
        type: '转入游戏',
        description: `转入游戏金额: ¥${amount}`
      });
      
      res.json({ 
        success: true,
        message: "转入成功",
        platformBalance: newBalance,
        orderNo
      });
    } else {
      // 转入失败，恢复余额
      await updateUserBalance(userId, currentBalance.toFixed(2));
      res.status(500).json({ message: "转入游戏失败，请稍后重试" });
    }
  } catch (error) {
    console.error('转入游戏错误:', error);
    res.status(500).json({ message: "转入游戏失败" });
  }
});

// 从游戏提取
app.post('/api/game/withdraw', isAuthenticated, async (req, res) => {
  try {
    const userId = req.userId;
    const { amount } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "提取金额必须大于0" });
    }
    
    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "用户不存在" });
    }
    
    // 生成订单号
    const orderNo = `W${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    // 从游戏提取
    const success = await gameAPI.withdrawFromGame(user.username, amount, orderNo);
    
    if (success) {
      // 增加平台余额
      const currentBalance = parseFloat(user.balance);
      const newBalance = (currentBalance + amount).toFixed(2);
      await updateUserBalance(userId, newBalance);
      
      // 记录交易
      await createCreditHistory({
        userId,
        amount: `+${amount}`,
        type: '从游戏提取',
        description: `从游戏提取金额: ¥${amount}`
      });
      
      res.json({ 
        success: true,
        message: "提取成功",
        platformBalance: newBalance,
        orderNo
      });
    } else {
      res.status(500).json({ message: "提取失败，请检查游戏余额" });
    }
  } catch (error) {
    console.error('从游戏提取错误:', error);
    res.status(500).json({ message: "提取失败" });
  }
});

// 启动游戏
app.post('/api/game/launch', isAuthenticated, async (req, res) => {
  try {
    const userId = req.userId;
    const { gameCode, isDemo, isMobile } = req.body;
    
    if (!gameCode) {
      return res.status(400).json({ message: "游戏代码不能为空" });
    }
    
    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "用户不存在" });
    }
    
    // 非试玩模式下检查余额
    if (!isDemo) {
      const gameBalance = await gameAPI.getGameBalance(user.username);
      const platformBalance = parseFloat(user.balance);
      
      if (gameBalance <= 0 && platformBalance <= 0) {
        return res.status(400).json({ 
          message: "余额不足，请先充值或从平台转入游戏",
          gameBalance: gameBalance.toFixed(2),
          platformBalance: platformBalance.toFixed(2)
        });
      }
    }
    
    // 启动游戏
    const result = await gameAPI.launchGame(user.username, gameCode, isDemo, isMobile);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json({ message: result.message || "启动游戏失败" });
    }
  } catch (error) {
    console.error('启动游戏错误:', error);
    res.status(500).json({ message: "启动游戏失败" });
  }
});

// 获取游戏列表
app.get('/api/game/list', async (req, res) => {
  try {
    const games = await gameAPI.getGameList();
    res.json({ 
      success: true,
      games 
    });
  } catch (error) {
    console.error('获取游戏列表失败:', error);
    res.status(500).json({ message: "获取游戏列表失败" });
  }
});

// ============= 健康检查 =============
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    database: process.env.DATABASE_URL ? '已配置' : '未配置',
    port: PORT
  });
});

// 静态文件服务
app.use(express.static(path.join(__dirname, 'public')));

// 其他路由返回index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error('服务器错误:', error);
  res.status(500).json({ message: "服务器内部错误" });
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

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 大富豪电子娱乐城服务器启动成功`);
  console.log(`📍 访问地址: http://localhost:${PORT}`);
  console.log(`🗄️  数据库: ${process.env.DATABASE_URL ? '已连接' : '未配置'}`);
  console.log(`🎮 游戏API: ${process.env.GAME_CLIENT_ID || '未配置'}`);
  console.log(`🔐 管理员账号: admin / 123456`);
  console.log(`💻 Windows系统部署版本 v1.0.0`);
});