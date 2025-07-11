# 游戏平台完整备份

## 备份内容说明

本ZIP文件包含游戏平台的完整备份，可直接部署到宝塔面板。

### 文件结构
```
casino_platform_complete/
├── client/                 # React前端代码
├── server/                 # Express后端代码  
├── shared/                 # 共享类型定义
├── attached_assets/        # 静态资源
├── database/              
│   └── database_backup.sql # 完整数据库备份（已清理交易数据）
├── package.json           # 项目依赖
├── .env.example           # 环境变量模板
└── 其他配置文件
```

### 数据库状态
- 已清空所有充值、提现、交易记录
- 保留系统设置（客服、活动、充值配置）
- 保留用户账号（余额已重置为0）
- 管理员账号：admin / 123456
- 代理账号：agent001 / 123456

### 快速部署步骤

1. **宝塔准备**
   - 安装Nginx、PostgreSQL 14、PM2管理器、Node.js 18+

2. **创建网站**
   - 域名：your-domain.com
   - 根目录：/www/wwwroot/casino_platform_complete
   - PHP版本：纯静态

3. **创建数据库**
   - 数据库名：casino_db
   - 记住用户名和密码

4. **上传并解压**
   - 上传本ZIP到网站目录
   - 解压所有文件

5. **配置环境**
   ```bash
   cp .env.example .env
   # 编辑.env，修改数据库密码和SESSION_SECRET
   ```

6. **安装部署**
   ```bash
   npm install
   npm run build
   psql -U postgres -d casino_db < database/database_backup.sql
   ```

7. **启动服务**
   ```bash
   pm2 start npm --name casino -- start
   pm2 save
   pm2 startup
   ```

8. **配置Nginx**
   ```nginx
   location / {
       proxy_pass http://127.0.0.1:5000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
       proxy_set_header Host $host;
   }
   ```

### 注意事项
- 服务器IP需添加到游戏API白名单
- SESSION_SECRET必须修改为随机字符串
- 部署后立即修改默认密码
- 确保PostgreSQL端口仅本地访问