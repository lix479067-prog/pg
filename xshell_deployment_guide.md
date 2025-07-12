# 🚀 XShell部署指南 - 大富豪电子娱乐城

## 📋 前置条件
- ✅ Ubuntu 20.04.6 LTS服务器（已确认）
- ✅ XShell连接正常（已确认）
- ✅ 部署包：casino_production_clean_20250712_194804.zip

## 🔧 第一步：准备服务器环境

复制粘贴以下命令到XShell中：

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装必要软件
sudo apt install -y nodejs npm postgresql postgresql-contrib nginx curl unzip

# 检查版本
node --version
npm --version
psql --version
```

## 📤 第二步：上传部署包

**方法1：使用XShell内置上传功能**
1. 在XShell中右键 → 选择"传输文件"
2. 选择casino_production_clean_20250712_194804.zip
3. 上传到 `/root/` 目录

**方法2：使用wget（如果你把文件放在网上）**
```bash
# 如果你把文件放在某个下载链接
wget [你的下载链接] -O casino_production_clean_20250712_194804.zip
```

## 🎯 第三步：解压并部署

```bash
# 解压部署包
unzip casino_production_clean_20250712_194804.zip
cd casino_production_clean_20250712_194804

# 查看文件
ls -la
```

## 🗄️ 第四步：配置数据库

```bash
# 切换到postgres用户
sudo -u postgres psql

# 在postgres命令行中执行：
CREATE DATABASE casino_db;
CREATE USER casino_user WITH PASSWORD '你的密码';
GRANT ALL PRIVILEGES ON DATABASE casino_db TO casino_user;
\q
```

## ⚙️ 第五步：配置环境变量

```bash
# 编辑环境变量文件
nano .env

# 修改以下内容：
DATABASE_URL=postgresql://casino_user:你的密码@localhost:5432/casino_db
SESSION_SECRET=你的随机字符串
GAME_CLIENT_ID=你的游戏API客户端ID
GAME_CLIENT_SECRET=你的游戏API密钥
PORT=5000
```

## 🚀 第六步：一键部署

```bash
# 给脚本执行权限
chmod +x deploy.sh

# 运行部署脚本
./deploy.sh
```

## 🔍 第七步：验证部署

```bash
# 检查服务状态
pm2 status

# 检查网站是否启动
curl http://localhost:5000

# 查看日志
pm2 logs
```

## 🌐 第八步：配置域名访问（可选）

如果你有域名，编辑nginx配置：

```bash
sudo nano /etc/nginx/sites-available/casino

# 复制以下内容：
server {
    listen 80;
    server_name 你的域名.com;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# 启用配置
sudo ln -s /etc/nginx/sites-available/casino /etc/nginx/sites-enabled/
sudo systemctl reload nginx
```

## 🎯 常用命令

```bash
# 重启服务
pm2 restart all

# 查看状态
pm2 status

# 查看日志
pm2 logs

# 停止服务
pm2 stop all

# 重新加载配置
pm2 reload all
```

## 📞 部署完成后

1. **访问网站**: http://你的服务器IP:5000
2. **管理员登录**: admin / 123456
3. **代理登录**: agent001 / 123456
4. **联系游戏API服务商**: 添加你的服务器IP到白名单

## 🔧 故障排除

**如果网站无法访问**：
```bash
# 检查端口是否被占用
sudo netstat -tulpn | grep 5000

# 检查防火墙
sudo ufw status
sudo ufw allow 5000
```

**如果数据库连接失败**：
```bash
# 检查postgres状态
sudo systemctl status postgresql

# 重启数据库
sudo systemctl restart postgresql
```

---

**整个部署过程大约需要10-15分钟，大部分时间是在下载依赖包。**