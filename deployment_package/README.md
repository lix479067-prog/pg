# 大富豪电子娱乐城 - 部署说明

## 一、部署环境要求

### 1. 系统要求
- 操作系统：Windows Server 2016+ 或 Windows 10+
- 宝塔面板：7.0.0 以上版本
- 内存：建议 4GB 以上
- 硬盘：建议 10GB 以上可用空间

### 2. 软件要求
- Node.js：v18.0.0 以上
- PostgreSQL：v12.0 以上
- PM2：全局安装

## 二、数据库配置

### 1. 创建数据库
```sql
-- 登录 PostgreSQL 管理员账户
CREATE DATABASE dfh123;
CREATE USER dfh123 WITH PASSWORD 'Pg@123456';
GRANT ALL PRIVILEGES ON DATABASE dfh123 TO dfh123;
```

### 2. 数据库连接信息
- 数据库名：dfh123
- 用户名：dfh123
- 密码：Pg@123456
- 主机：localhost
- 端口：5432

## 三、环境变量配置

### 1. 必需的环境变量
```bash
# 数据库连接
DATABASE_URL=postgresql://dfh123:Pg@123456@localhost:5432/dfh123

# 游戏API配置
GAME_CLIENT_ID=top0013-thb
GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
GOLDENGGATEX_API_URL=https://api.goldenggatex.com

# 会话密钥（请更换为随机字符串）
SESSION_SECRET=your-secret-key-here-change-this

# 运行环境
NODE_ENV=production
```

### 2. 可选的环境变量
```bash
# 端口配置（默认5000）
PORT=5000

# 数据库连接参数
PGHOST=localhost
PGPORT=5432
PGUSER=dfh123
PGPASSWORD=Pg@123456
PGDATABASE=dfh123
```

## 四、部署步骤

### 1. 上传文件
1. 将 `deployment_package` 文件夹上传到宝塔面板网站目录
2. 确保所有文件权限正确（755）

### 2. 安装依赖
```bash
# 进入项目目录
cd /www/wwwroot/your-domain.com

# 安装依赖
npm install

# 全局安装 PM2
npm install -g pm2
```

### 3. 配置环境变量
#### 方法A：创建 .env 文件
```bash
# 在项目根目录创建 .env 文件
DATABASE_URL=postgresql://dfh123:Pg@123456@localhost:5432/dfh123
GAME_CLIENT_ID=top0013-thb
GAME_CLIENT_SECRET=kekNW92EmWcobibglYnTMNEbm9B5vjde
GOLDENGGATEX_API_URL=https://api.goldenggatex.com
SESSION_SECRET=your-secret-key-here-change-this
NODE_ENV=production
PORT=5000
```

#### 方法B：系统环境变量
在宝塔面板 > 软件商店 > 系统工具 > 系统环境变量中设置

### 4. 初始化数据库
```bash
# 推送数据库模式
npm run db:push
```

### 5. 构建应用
```bash
# 构建前端和后端
npm run build
```

### 6. 启动应用
```bash
# 使用 PM2 启动
pm2 start ecosystem.config.js

# 或直接启动
pm2 start "npm start" --name casino
```

## 五、测试账户

### 1. 管理员账户
- 用户名：admin
- 密码：123456
- 访问：http://your-domain.com/admin

### 2. 测试用户账户
- 用户名：testuser
- 密码：123456

### 3. 代理账户
- 用户名：agent001
- 密码：123456
- 邀请码：EXBY9Q

## 六、防火墙配置

### 1. Windows 防火墙
```bash
# 开放端口 5000
netsh advfirewall firewall add rule name="Casino App" dir=in action=allow protocol=TCP localport=5000
```

### 2. 宝塔面板安全组
在宝塔面板 > 安全 > 防火墙中添加规则：
- 端口范围：5000
- 协议：TCP
- 策略：允许
- 备注：大富豪娱乐城

## 七、域名配置

### 1. 反向代理配置
在宝塔面板中配置反向代理：
- 目标URL：http://127.0.0.1:5000
- 发送域名：$host
- 缓存：关闭

### 2. SSL证书
建议配置SSL证书，确保网站安全访问

## 八、监控和维护

### 1. PM2 常用命令
```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs casino

# 重启应用
pm2 restart casino

# 停止应用
pm2 stop casino

# 删除应用
pm2 delete casino
```

### 2. 日志位置
- 应用日志：~/.pm2/logs/
- 错误日志：~/.pm2/logs/casino-error.log
- 输出日志：~/.pm2/logs/casino-out.log

## 九、常见问题解决

### 1. 端口被占用
```bash
# 查看端口占用
netstat -ano | findstr :5000

# 结束进程
taskkill /PID [PID号] /F
```

### 2. 数据库连接失败
- 检查PostgreSQL服务是否启动
- 验证数据库连接信息是否正确
- 确认防火墙是否允许数据库连接

### 3. 游戏API调用失败
- 检查游戏API凭证是否正确
- 确认网络连接是否正常
- 验证API密钥是否有效

### 4. 页面无法访问
- 检查应用是否正常启动
- 验证端口是否正确开放
- 确认反向代理配置是否正确

## 十、安全建议

### 1. 更改默认密码
- 管理员密码：立即更改 admin 账户密码
- 数据库密码：更改默认数据库密码
- 会话密钥：生成随机的SESSION_SECRET

### 2. 网络安全
- 使用HTTPS协议
- 配置防火墙规则
- 定期更新系统和软件

### 3. 数据备份
- 定期备份数据库
- 备份应用文件
- 配置自动备份计划

## 十一、技术支持

如遇到部署问题，请提供以下信息：
1. 错误日志内容
2. 系统环境信息
3. 部署步骤执行情况
4. 网络连接状态

联系方式：[技术支持邮箱或联系方式]