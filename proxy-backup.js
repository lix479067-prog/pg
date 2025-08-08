const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();

// 游戏API凭据
const GAME_CLIENT_ID = 'top0013-thb';
const GAME_CLIENT_SECRET = 'kekNW92EmWcobibglYnTMNEbm9B5vjde';
const GAME_API_BASE = 'https://dcyqv8r2id.com/api/v2';

// CORS配置 - 请根据实际域名修改
app.use(cors({
  origin: [
    'https://07ef0fa8-34a6-4878-9e11-0896a95b289e-00-2nrhsp2l4j2vh.kirk.replit.dev',
    'https://casino-gaming-platform.replit.app',
    'https://dfh123.xyz',
    'http://dfh123.xyz',
    'http://localhost:3000',
    'http://localhost:5000',
    'https://dfh123.replit.app'
  ],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    ip: req.ip,
    timestamp: new Date().toISOString()
  });
});

// 转发游戏API请求
app.all('/api/*', async (req, res) => {
  try {
    console.log(`[${new Date().toISOString()}] Proxying ${req.method} ${req.path}`);
    
    const response = await axios({
      method: req.method,
      url: `${GAME_API_BASE}${req.path}`,
      data: req.body,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': GAME_CLIENT_ID,
        'X-Client-Secret': GAME_CLIENT_SECRET,
        ...req.headers,
        host: undefined,
        origin: undefined
      },
      timeout: 30000 // 30秒超时
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] Proxy error:`, error.message);
    const status = error.response?.status || 500;
    const data = error.response?.data || { error: 'Proxy error', message: error.message };
    res.status(status).json(data);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`=========================================`);
  console.log(`Game API Proxy Server`);
  console.log(`Port: ${PORT}`);
  console.log(`Started: ${new Date().toISOString()}`);
  console.log(`Health Check: http://localhost:${PORT}/health`);
  console.log(`=========================================`);
});

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});