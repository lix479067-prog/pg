const express = require('express');
const session = require('express-session');
const MemoryStore = require('memorystore')(session);
const { Pool } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
const { fileURLToPath } = require('url');

// 数据库连接
const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:Pg@123456@localhost:5432/dfh123'
});

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 5000;

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS配置
app.use((req, res, next) => {
  const origin = req.headers.origin;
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

// Session配置
app.set('trust proxy', 1);
app.use(session({
  secret: process.env.SESSION_SECRET || 'dfh123-casino-secret-key-2025-xyz789',
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 86400000
  }),
  cookie: {
    secure: process.env.USE_HTTPS === 'true' || process.env.NODE_ENV === 'production' && process.env.FORCE_HTTP !== 'true',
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

// 注册路由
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

// 登录路由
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

// 登出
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

// 静态文件服务
app.use(express.static(path.join(__dirname, 'dist')));

// 其他路由返回index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  console.log(`服务器运行在端口 ${PORT}`);
});