# 大富豪电子娱乐城 - Windows部署指南

## 系统要求
- Windows服务器 + 宝塔面板
- PostgreSQL数据库 (已安装并运行)
- Node.js 18.0或更高版本
- 端口5000可用

## 已配置的环境信息
- 数据库: postgresql://postgres:Pg@123456@localhost:5432/dfh123
- 游戏API ID: top0013-thb
- 游戏API密钥: kekNW92EmWcobibglYnTMNEbm9B5vjde
- 游戏API地址: https://dcyqv8f2id.com/api/v2
- 服务端口: 5000

## 部署步骤

### 1. 上传文件
将整个 casino_platform_deploy 文件夹上传到服务器，例如：
```
D:\wwwroot\dfh123.xyz\
```

### 2. 检查数据库
确保PostgreSQL数据库 "dfh123" 已创建且可访问：
```bash
psql -U postgres -d dfh123 -h localhost -p 5432
```

### 3. 安装依赖
打开宝塔面板终端或CMD，进入项目目录：
```bash
cd D:\wwwroot\dfh123.xyz\casino_platform_deploy
npm install
```

### 4. 初始化数据库（仅首次部署）
```bash
node init_database.js
```

### 5. 启动服务器
```bash
node server.js
```

或使用宝塔面板的进程守护功能设置自动启动。

### 6. 验证部署
访问 http://您的域名:5000 或 http://localhost:5000

## 默认账户
- 管理员: admin / 123456
- 测试代理: agent001 / 123456 (邀请码: EXBY9Q)

## 故障排查

### 1. 端口被占用
```bash
netstat -ano | findstr :5000
taskkill /PID [进程ID] /F
```

### 2. 数据库连接失败
- 检查PostgreSQL服务是否运行
- 确认密码是否正确 (Pg@123456)
- 检查防火墙设置

### 3. 登录问题
- 清除浏览器缓存
- 检查服务器日志
- 确认数据库已初始化

## 宝塔面板设置

### 创建进程守护
1. 软件商店 → 进程守护管理器
2. 添加守护进程
3. 名称：大富豪娱乐城
4. 启动命令：node server.js
5. 运行目录：D:\wwwroot\dfh123.xyz\casino_platform_deploy
6. 启动用户：选择运行用户

### 设置反向代理（如需域名访问）
1. 网站 → 设置 → 反向代理
2. 目标URL：http://127.0.0.1:5000
3. 发送域名：$host

## 注意事项
- 所有密码验证使用bcrypt算法
- 数据存储使用PostgreSQL数据库
- Session存储在内存中（重启会失效）
- 生产环境建议使用HTTPS