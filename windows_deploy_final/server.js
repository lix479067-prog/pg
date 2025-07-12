const express = require('express');
const session = require('express-session');
const MemoryStore = require('memorystore')(session);
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const cors = require('cors');
const path = require('path');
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
const PORT = process.env.PORT || 3000;

// 设置信任代理
app.set('trust proxy', 1);

// 中间件
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS配置 - Windows部署
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Session配置
app.use(session({
  secret: process.env.SESSION_SECRET || 'dfh123-casino-secret-2025',
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 86400000 // 24小时检查
  }),
  cookie: {
    secure: false, // Windows部署设置为false
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24小时
  }
}));

// 静态文件服务
app.use(express.static(path.join(__dirname, 'public')));

// 用户认证中间件
const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  next();
};

// 管理员认证中间件
const requireAdmin = (req, res, next) => {
  if (!req.session.admin) {
    return res.status(401).json({ message: 'Admin access required' });
  }
  next();
};

// 代理认证中间件
const requireAgent = (req, res, next) => {
  if (!req.session.agent) {
    return res.status(401).json({ message: 'Agent access required' });
  }
  next();
};

// ===== 用户认证API =====
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, inviteCode } = req.body;
    
    // 检查用户是否已存在
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE username = $1',
      [username]
    );
    
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: '用户名已存在' });
    }
    
    // 处理邀请码
    let agentId = null;
    if (inviteCode) {
      const agentResult = await pool.query(
        'SELECT id FROM agents WHERE invite_code = $1',
        [inviteCode]
      );
      if (agentResult.rows.length > 0) {
        agentId = agentResult.rows[0].id;
      }
    }
    
    // 创建用户
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (username, password, balance, agent_id) VALUES ($1, $2, $3, $4) RETURNING id, username, balance',
      [username, hashedPassword, 0.00, agentId]
    );
    
    const user = result.rows[0];
    req.session.user = user;
    
    res.status(201).json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        balance: user.balance
      }
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ message: '注册失败' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const result = await pool.query(
      'SELECT id, username, password, balance FROM users WHERE username = $1',
      [username]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }
    
    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password);
    
    if (!isValid) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }
    
    req.session.user = {
      id: user.id,
      username: user.username,
      balance: user.balance
    };
    
    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        balance: user.balance
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ message: '登录失败' });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, balance FROM users WHERE id = $1',
      [req.session.user.id]
    );
    
    if (result.rows.length === 0) {
      req.session.destroy();
      return res.status(401).json({ message: 'User not found' });
    }
    
    const user = result.rows[0];
    req.session.user = user; // 更新session中的用户信息
    
    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        balance: user.balance
      }
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({ message: '获取用户信息失败' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('登出错误:', err);
      return res.status(500).json({ message: '登出失败' });
    }
    res.json({ success: true, message: '登出成功' });
  });
});

// ===== 游戏相关API =====
app.post('/api/games/list', requireAuth, async (req, res) => {
  try {
    const games = await gameAPI.getGameList();
    res.json({ success: true, games });
  } catch (error) {
    console.error('获取游戏列表错误:', error);
    res.status(500).json({ message: '获取游戏列表失败' });
  }
});

app.post('/api/games/launch', requireAuth, async (req, res) => {
  try {
    const { gameCode } = req.body;
    const username = req.session.user.username;
    const userId = req.session.user.id;
    
    const gameUrl = await gameAPI.generateGameUrl(
      gameCode,
      username,
      'casino-evolution',
      'zh-CN',
      `http://localhost:${PORT}`,
      userId
    );
    
    res.json({ success: true, gameUrl });
  } catch (error) {
    console.error('启动游戏错误:', error);
    res.status(500).json({ message: '启动游戏失败' });
  }
});

app.post('/api/games/balance', requireAuth, async (req, res) => {
  try {
    const username = req.session.user.username;
    const gameBalance = await gameAPI.getGameBalance(username);
    
    res.json({ success: true, balance: gameBalance });
  } catch (error) {
    console.error('获取游戏余额错误:', error);
    res.status(500).json({ message: '获取游戏余额失败' });
  }
});

app.post('/api/games/deposit', requireAuth, async (req, res) => {
  try {
    const { amount } = req.body;
    const username = req.session.user.username;
    const userId = req.session.user.id;
    
    // 检查用户平台余额
    const userResult = await pool.query(
      'SELECT balance FROM users WHERE id = $1',
      [userId]
    );
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    const userBalance = parseFloat(userResult.rows[0].balance);
    
    if (userBalance < amount) {
      return res.status(400).json({ message: '余额不足' });
    }
    
    // 生成订单ID
    const orderId = `deposit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // 转入游戏
    await gameAPI.depositToGame(username, amount, orderId);
    
    // 扣减用户平台余额
    await pool.query(
      'UPDATE users SET balance = balance - $1 WHERE id = $2',
      [amount, userId]
    );
    
    // 记录交易
    await pool.query(
      'INSERT INTO transactions (user_id, type, amount, description) VALUES ($1, $2, $3, $4)',
      [userId, 'game_deposit', amount, `转入游戏 - 订单: ${orderId}`]
    );
    
    res.json({ success: true, message: '转入成功', orderId });
  } catch (error) {
    console.error('转入游戏错误:', error);
    res.status(500).json({ message: '转入游戏失败' });
  }
});

app.post('/api/games/withdraw', requireAuth, async (req, res) => {
  try {
    const { amount } = req.body;
    const username = req.session.user.username;
    const userId = req.session.user.id;
    
    // 生成订单ID
    const orderId = `withdraw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // 从游戏转出
    await gameAPI.withdrawFromGame(username, amount, orderId);
    
    // 增加用户平台余额
    await pool.query(
      'UPDATE users SET balance = balance + $1 WHERE id = $2',
      [amount, userId]
    );
    
    // 记录交易
    await pool.query(
      'INSERT INTO transactions (user_id, type, amount, description) VALUES ($1, $2, $3, $4)',
      [userId, 'game_withdraw', amount, `从游戏转出 - 订单: ${orderId}`]
    );
    
    res.json({ success: true, message: '转出成功', orderId });
  } catch (error) {
    console.error('转出游戏错误:', error);
    res.status(500).json({ message: '转出游戏失败' });
  }
});

// ===== 管理员API =====
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 简单的管理员认证 - 可以后续改为数据库验证
    if (username === 'admin' && password === '123456') {
      req.session.admin = { username: 'admin' };
      res.json({ success: true, admin: { username: 'admin' } });
    } else {
      res.status(401).json({ message: '用户名或密码错误' });
    }
  } catch (error) {
    console.error('管理员登录错误:', error);
    res.status(500).json({ message: '登录失败' });
  }
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.username, u.balance, u.created_at,
             a.username as agent_username
      FROM users u
      LEFT JOIN agents a ON u.agent_id = a.id
      ORDER BY u.created_at DESC
    `);
    
    res.json({ success: true, users: result.rows });
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({ message: '获取用户列表失败' });
  }
});

// ===== 其他API =====
app.get('/api/settings/activity', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM activity_settings WHERE id = 1');
    const settings = result.rows[0] || {
      is_enabled: false,
      title: '精彩活动',
      description: '更多精彩活动敬请期待',
      button_text: '立即参与',
      images: []
    };
    
    res.json({ success: true, settings });
  } catch (error) {
    console.error('获取活动设置错误:', error);
    res.status(500).json({ message: '获取活动设置失败' });
  }
});

app.get('/api/settings/customer-service', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM customer_service_settings WHERE id = 1');
    const settings = result.rows[0] || {
      online_link: '',
      telegram_link: '',
      online_content: '联系在线客服',
      telegram_content: '联系Telegram客服'
    };
    
    res.json({ success: true, settings });
  } catch (error) {
    console.error('获取客服设置错误:', error);
    res.status(500).json({ message: '获取客服设置失败' });
  }
});

// SPA路由处理
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ==========================================
  🎰 大富豪电子娱乐城 启动成功！
  ==========================================
  
  📱 访问地址: http://localhost:${PORT}
  🎮 游戏平台: 已就绪
  💳 支付系统: 已就绪
  👥 用户系统: 已就绪
  📊 管理后台: http://localhost:${PORT}/admin
  
  默认管理员账号: admin / 123456
  
  ==========================================
  `);
});

// 优雅关闭
process.on('SIGINT', async () => {
  console.log('\n正在关闭服务器...');
  await pool.end();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n正在关闭服务器...');
  await pool.end();
  process.exit(0);
});