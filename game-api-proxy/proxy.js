const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();

// 允许Replit域名访问
app.use(cors({
  origin: [/\.replit\.app$/, /\.repl\.co$/],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', ip: req.ip });
});

// 转发游戏API请求
app.all('/api/*', async (req, res) => {
  try {
    console.log(`Proxying ${req.method} ${req.path}`);
    
    const gameUrl = process.env.GOLDENGGATEX_API_URL || 'https://goldengateapis.com';
    const response = await axios({
      method: req.method,
      url: `${gameUrl}${req.path}`,
      data: req.body,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-ID': process.env.GAME_CLIENT_ID,
        'X-Client-Secret': process.env.GAME_CLIENT_SECRET,
        ...req.headers,
        host: undefined,
        origin: undefined
      }
    });
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('Proxy error:', error.message);
    const status = error.response?.status || 500;
    const data = error.response?.data || { error: 'Proxy error' };
    res.status(status).json(data);
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Game API Proxy running on port ${PORT}`);
  console.log(`Your server IP: 134.122.207.42`);
});