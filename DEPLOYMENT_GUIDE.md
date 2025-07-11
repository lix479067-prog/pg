# 部署指南 - 游戏平台

本指南将帮助您将游戏平台部署到任何服务器上。

## 系统要求

- Node.js 18+ 或 20+
- PostgreSQL 数据库
- 至少 2GB RAM
- 支持反向代理的Web服务器（如 Nginx，可选）

## 环境变量配置

创建 `.env` 文件，包含以下必要的环境变量：

```bash
# 数据库配置（必需）
DATABASE_URL=postgresql://用户名:密码@主机:端口/数据库名

# Session密钥（必需，用于加密session）
SESSION_SECRET=your-secret-key-here-change-in-production

# 游戏API配置（必需）
GAME_CLIENT_ID=你的游戏客户端ID
GAME_CLIENT_SECRET=你的游戏客户端密钥
GOLDENGGATEX_API_URL=https://dcyqv8f2id.com

# 环境配置（可选）
NODE_ENV=production              # 生产环境设置
PORT=5000                       # 服务器端口，默认5000
USE_HTTPS=false                 # 如果使用HTTPS，设置为true
FORCE_HTTP=true                 # 强制使用HTTP（覆盖生产环境的HTTPS设置）

# Replit特定（部署到其他服务器时可以忽略）
REPLIT_DOMAINS=                 # 留空即可
REPL_ID=                        # 留空即可
```

## 部署步骤

### 1. 准备服务器

```bash
# 安装Node.js 20（推荐）
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装PostgreSQL
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib

# 创建数据库
sudo -u postgres psql
CREATE DATABASE casino_db;
CREATE USER casino_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE casino_db TO casino_user;
\q
```

### 2. 上传项目文件

将整个项目文件夹上传到服务器，或使用 Git：

```bash
git clone 你的项目仓库
cd 你的项目目录
```

### 3. 安装依赖

```bash
npm install
```

### 4. 初始化数据库

```bash
# 推送数据库结构
npm run db:push
```

### 5. 构建项目

```bash
# 构建前端资源
npm run build
```

### 6. 启动服务器

```bash
# 直接启动
npm start

# 或使用 PM2（推荐）
npm install -g pm2
pm2 start npm --name "casino-platform" -- start
pm2 save
pm2 startup
```

## 使用 Nginx 反向代理（可选但推荐）

创建 Nginx 配置文件 `/etc/nginx/sites-available/casino`:

```nginx
server {
    listen 80;
    server_name 你的域名.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/casino /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## SSL/HTTPS 配置（推荐）

使用 Let's Encrypt 免费SSL证书：

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d 你的域名.com
```

配置完成后，记得更新 `.env` 文件：

```bash
USE_HTTPS=true
FORCE_HTTP=false
```

## 重要提示

1. **数据库备份**：定期备份数据库
   ```bash
   pg_dump -U casino_user casino_db > backup_$(date +%Y%m%d).sql
   ```

2. **日志管理**：使用 PM2 查看日志
   ```bash
   pm2 logs casino-platform
   ```

3. **性能优化**：
   - 确保 PostgreSQL 有足够的连接数配置
   - 考虑使用 Redis 作为 session 存储（适用于多服务器部署）

4. **安全建议**：
   - 修改默认的管理员密码
   - 使用强密码作为 SESSION_SECRET
   - 配置防火墙只允许必要的端口

5. **游戏API白名单**：
   - 记得将新服务器的IP地址添加到游戏API提供商的白名单中

## 故障排除

### Session问题
如果遇到登录后无法保持会话的问题：
- 检查 `SESSION_SECRET` 是否设置
- 确认 cookie 设置是否正确
- 如果使用HTTPS，确保 `USE_HTTPS=true`

### 数据库连接问题
- 检查 `DATABASE_URL` 格式是否正确
- 确认数据库服务正在运行
- 验证用户权限

### 游戏API问题
- 确认服务器IP已添加到API白名单
- 检查 API 凭据是否正确
- 查看服务器日志获取详细错误信息

## 联系支持

如有问题，请保留以下信息以便获取支持：
- 服务器操作系统版本
- Node.js 版本
- 错误日志
- 环境变量配置（隐藏敏感信息）