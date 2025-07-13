# PostgreSQL版本部署指南

## 已完成的工作

✓ 修改数据库连接代码，从Neon改为标准PostgreSQL
✓ 重新编译后端，生成兼容本地PostgreSQL的版本
✓ 创建完整部署包：`casino_postgresql.tar.gz`

## 部署步骤

### 1. 上传文件到Ubuntu服务器
```bash
# 在本地机器上
scp casino_postgresql.tar.gz root@134.122.207.42:/root/
```

### 2. 在Ubuntu服务器上执行
```bash
# SSH登录到服务器
ssh root@134.122.207.42

# 停止旧版本
pm2 stop casino-app
pm2 delete casino-app

# 解压新版本
cd /root
tar -xzf casino_postgresql.tar.gz
cd casino_production_postgresql

# 运行部署脚本
chmod +x deploy_to_ubuntu.sh
./deploy_to_ubuntu.sh

# 启动应用
cd /root/casino_app
pm2 start ecosystem.config.js
```

### 3. 验证部署
```bash
# 查看运行状态
pm2 list

# 查看日志
pm2 logs casino-app

# 测试API
curl http://localhost:5000/api/auth/me
```

### 4. 访问网站
打开浏览器访问: http://134.122.207.42:5000

## 测试账号
- 管理员: admin / 123456
- 测试用户: testuser / 123456
- 代理: agent001 / 123456 (邀请码: EXBY9Q)

## 问题排查
如果遇到问题，查看日志：
```bash
pm2 logs casino-app --lines 50
```

## 重要说明
这个版本使用的是标准PostgreSQL驱动，不再依赖Neon云数据库，可以正常连接本地数据库。