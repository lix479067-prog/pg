# 大富豪电子娱乐城 - 生产环境部署包

## 部署包内容
- `dist/` - 编译后的生产代码
- `attached_assets/` - 所有静态资源文件
- `package.json` - 项目依赖配置
- `start-production.sh` - 生产环境启动脚本
- `deploy_complete.sh` - 一键部署脚本

## 快速部署步骤

### 方法一：使用一键部署脚本（推荐）
```bash
cd casino_production_final
./deploy_complete.sh
```

### 方法二：手动部署
```bash
# 1. 上传文件到服务器
scp -r * root@134.122.207.42:/root/casino_app/

# 2. SSH登录服务器
ssh root@134.122.207.42

# 3. 进入应用目录
cd /root/casino_app

# 4. 安装依赖
npm install --production

# 5. 赋予启动脚本执行权限
chmod +x start-production.sh

# 6. 使用PM2启动
pm2 start start-production.sh --name casino-app
pm2 save
```

## 环境要求
- Ubuntu 20.04 LTS
- Node.js 18+
- PostgreSQL 12+
- PM2

## 数据库配置
- 数据库名: casino_db
- 用户名: casino_user
- 密码: 123456

## 访问信息
- 网址: http://134.122.207.42:5000
- 管理员: admin / 123456
- 测试用户: testuser / 123456
- 代理: agent001 / 123456 (邀请码: EXBY9Q)

## 注意事项
1. 此部署包为纯生产环境版本，不包含任何开发依赖
2. 所有环境变量已在start-production.sh中配置
3. 使用PM2管理进程，支持自动重启和日志管理

## 常用命令
```bash
# 查看应用状态
pm2 list

# 查看日志
pm2 logs casino-app

# 重启应用
pm2 restart casino-app

# 停止应用
pm2 stop casino-app
```