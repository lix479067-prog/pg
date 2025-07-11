const express = require('express');
const session = require('express-session');
const MemoryStore = require('memorystore')(session);
const { Pool } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

// 数据库连接
const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL
});

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 5000;

// 中间件
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS配置
app.use(cors({
  origin: true,
  credentials: true
}));

// Session配置
app.set('trust proxy', 1);
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 86400000
  }),
  cookie: {
    secure: false, // Windows本地部署设为false
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000,
    sameSite: 'lax',
    path: '/',
  }
}));

// 工具函数
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// 认证中间件
const isAuthenticated = async (req, res, next) => {
  try {
    let userId = null;
    
    // 检查session
    if (req.session && req.session.userId) {
      userId = req.session.userId;
    }
    
    // 检查Authorization header
    const authHeader = req.headers.authorization;
    if (!userId && authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      const sessionResult = await pool.query(
        'SELECT user_id FROM user_sessions WHERE token = $1 AND expires_at > NOW()',
        [token]
      );
      
      if (sessionResult.rows.length > 0) {
        userId = sessionResult.rows[0].user_id;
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
    
    if (!username || !password) {
      return res.status(400).json({ message: "请输入用户名和密码" });
    }
    
    // 检查用户是否已存在
    const existingUser = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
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
    
    // 哈希密码
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // 创建用户
    const userResult = await pool.query(
      'INSERT INTO users (username, password, balance, agent_id, invite_code) VALUES ($1, $2, $3, $4, $5) RETURNING id, username, balance',
      [username, hashedPassword, '0.00', agentId, inviteCode]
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
    res.status(500).json({ message: "注册失败" });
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
    
    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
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
    res.status(500).json({ message: "登录失败" });
  }
});

// 获取用户信息
app.get('/api/auth/me', isAuthenticated, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      balance: req.user.balance
    }
  });
});

// 用户登出
app.post('/api/auth/logout', isAuthenticated, async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      await pool.query('DELETE FROM user_sessions WHERE token = $1', [token]);
    }
    
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          console.error('Session destroy error:', err);
        }
      });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('登出错误:', error);
    res.status(500).json({ message: "登出失败" });
  }
});

// ============= 管理员认证路由 =============
// 管理员登录
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (username !== 'admin') {
      return res.status(401).json({ message: "管理员账号错误" });
    }
    
    if (password !== '123456') {
      return res.status(401).json({ message: "管理员密码错误" });
    }
    
    // 获取或创建admin用户
    let adminResult = await pool.query('SELECT * FROM users WHERE username = $1', ['admin']);
    let admin;
    
    if (adminResult.rows.length === 0) {
      // 创建admin用户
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

// ============= 代理认证路由 =============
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

// ============= 游戏相关路由 =============
// 获取游戏列表
app.post('/api/games/list', isAuthenticated, async (req, res) => {
  try {
    // 返回模拟的游戏列表
    const games = [
      { id: 'pg001', name: 'Fortune Tiger', provider: 'PG', category: 'slot' },
      { id: 'pg002', name: 'Dragon Hatch', provider: 'PG', category: 'slot' },
      { id: 'wg001', name: 'Fishing War', provider: 'WG', category: 'fishing' }
    ];
    
    res.json({ success: true, games });
  } catch (error) {
    console.error('获取游戏列表错误:', error);
    res.status(500).json({ message: "获取游戏列表失败" });
  }
});

// ============= 设置相关路由 =============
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
      is_active: false
    };
    res.json({ success: true, settings });
  } catch (error) {
    console.error('获取活动设置错误:', error);
    res.status(500).json({ message: "获取活动设置失败" });
  }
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

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 服务器运行在端口 ${PORT}`);
  console.log(`🌐 访问地址: http://localhost:${PORT}`);
  console.log(`📊 数据库: ${process.env.DATABASE_URL ? '已连接' : '未配置'}`);
});