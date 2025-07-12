# 大富豪电子娱乐城 - 生产部署包

## 包含内容
- 完整的项目源代码
- 所有图片资源文件
- 数据库初始化脚本
- 生产环境配置文件
- 部署自动化脚本
- 详细的部署文档

## 快速部署

### Ubuntu/Debian系统
```bash
# 1. 解压文件
unzip casino_production_*.zip
cd casino_production_*

# 2. 配置环境变量
cp .env.production .env
nano .env  # 编辑数据库连接信息

# 3. 运行部署脚本
chmod +x deploy_ubuntu.sh
./deploy_ubuntu.sh
```

### Windows系统
```batch
# 1. 解压文件到目标目录
# 2. 复制 .env.production 为 .env
# 3. 编辑 .env 文件，设置数据库连接
# 4. 运行 deploy_windows.bat
```

## 默认账户
- **管理员**: admin / 123456
- **测试用户**: testuser / 123456
- **代理账户**: agent001 / 123456 (邀请码: EXBY9Q)

## 重要提醒
1. 部署前请先配置 `.env` 文件中的数据库连接信息
2. 确保服务器IP已添加到游戏API白名单
3. 部署完成后立即修改所有默认密码
4. 配置SSL证书以确保安全访问

## 文档说明
- `宝塔面板配置指南.md` - 宝塔面板详细配置步骤
- `游戏API配置说明.md` - 游戏API配置和IP白名单说明
- `部署检查清单.md` - 完整的部署检查列表
- `backup.sh` - 数据库和应用备份脚本
- `monitor.sh` - 应用监控脚本

## 技术支持
如遇到部署问题，请检查：
1. Node.js版本是否为18+
2. PostgreSQL是否正常运行
3. 数据库连接信息是否正确
4. 防火墙是否开放5000端口
5. 游戏API服务是否可访问

## 更新日志
- 包含最新的代理系统和财务管理功能
- 完整的用户认证和会话管理
- 优化的数据库连接池配置
- 完善的错误处理和日志记录
