# 🎯 PostgreSQL版本最终部署说明

## 🔧 已解决的问题
✅ **数据库驱动问题**：从Neon改为标准PostgreSQL驱动
✅ **环境变量完整性**：所有必需的环境变量都已配置
✅ **生产环境优化**：PM2配置、内存限制、日志管理

## 📦 部署包内容
- `casino_postgresql_final.tar.gz` (26MB)
- 包含重新编译的 production.js（使用PostgreSQL驱动）
- 所有静态资源（attached_assets）
- 完整的环境配置

## 🚀 部署步骤

### 1. 上传文件到服务器
```bash
scp casino_postgresql_final.tar.gz root@134.122.207.42:/root/
```

### 2. 登录服务器并部署
```bash
ssh root@134.122.207.42

# 停止旧版本
pm2 stop casino-app
pm2 delete casino-app

# 解压新版本
cd /root
tar -xzf casino_postgresql_final.tar.gz -C casino_production_postgresql
cd casino_production_postgresql

# 运行自动部署脚本
chmod +x deploy_to_ubuntu.sh
./deploy_to_ubuntu.sh
```

### 3. 启动应用
```bash
cd /root/casino_app
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 🔍 环境变量（全部配置完成）
```
✓ DATABASE_URL=postgresql://casino_user:123456@localhost:5432/casino_db
✓ SESSION_SECRET=dfh123xyz_secret_key_2025
✓ GAME_CLIENT_ID=top0013-thb
✓ GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
✓ GOLDENGGATEX_API_URL=https://dcyqv8f2id.com/api/v2
✓ PORT=5000
✓ REPLIT_DEV_DOMAIN=http://134.122.207.42:5000（游戏回调地址）
✓ NODE_ENV=production
```

## ✅ 验证部署
```bash
# 查看运行状态
pm2 list

# 查看实时日志
pm2 logs casino-app

# 测试API
curl http://localhost:5000/api/auth/me

# 检查数据库连接
pm2 logs casino-app | grep "Database"
```

## 🌐 访问网站
- 地址：http://134.122.207.42:5000
- 测试账号：
  - 管理员：admin / 123456
  - 用户：testuser / 123456
  - 代理：agent001 / 123456

## ⚠️ 重要提示
1. 这个版本使用**标准PostgreSQL驱动**，不依赖Neon
2. 所有环境变量都已在ecosystem.config.js中配置
3. 日志文件在 `/root/casino_app/logs/` 目录

## 🔧 问题排查
如果遇到数据库连接问题：
```bash
# 检查PostgreSQL服务
sudo systemctl status postgresql

# 查看详细错误日志
pm2 logs casino-app --err --lines 100
```

这个版本已经完全解决了Neon数据库连接问题，使用本地PostgreSQL数据库。