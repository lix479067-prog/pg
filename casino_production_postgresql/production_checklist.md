# 生产环境检查清单

## ✅ 环境变量（已完整配置）
所有环境变量都已在 ecosystem.config.js 中配置：
- ✓ DATABASE_URL - PostgreSQL本地数据库连接
- ✓ SESSION_SECRET - 会话密钥
- ✓ GAME_CLIENT_ID - 游戏API客户端ID
- ✓ GAME_CLIENT_SECRET - 游戏API密钥
- ✓ GOLDENGGATEX_API_URL - 游戏API地址
- ✓ NODE_ENV=production - 生产环境标识
- ✓ PORT=5000 - 服务端口

## ✅ 数据库配置
- 使用标准 PostgreSQL 驱动（非Neon）
- 连接字符串：postgresql://casino_user:123456@localhost:5432/casino_db
- 已移除所有 Neon 相关依赖

## ✅ PM2配置优化
- 内存限制：1GB
- 错误日志：./logs/error.log
- 输出日志：./logs/output.log
- 自动重启：内存超限时

## ⚠️ 需要注意的配置
1. **游戏回调URL**
   代码中有 `localhost:5000` 的引用，需要设置：
   ```bash
   export REPLIT_DEV_DOMAIN=http://134.122.207.42:5000
   ```

2. **静态文件路径**
   确保 attached_assets 文件夹完整复制

3. **日志目录**
   自动创建 logs 目录用于存储日志

## 部署后验证步骤
1. 检查PM2状态：`pm2 list`
2. 查看日志：`pm2 logs casino-app`
3. 测试数据库连接：`curl http://localhost:5000/api/auth/me`
4. 访问前端：http://134.122.207.42:5000