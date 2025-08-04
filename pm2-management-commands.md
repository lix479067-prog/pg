# PM2 代理服务器管理指令

## 🔍 查看进程状态

### 查看所有进程
```bash
pm2 list
# 或者
pm2 ls
# 或者
pm2 status
```

### 查看详细信息
```bash
pm2 show <进程名称或ID>
pm2 describe <进程名称或ID>
```

### 实时监控
```bash
pm2 monit
```

## 📋 查看日志

### 查看所有进程日志
```bash
pm2 logs
```

### 查看特定进程日志
```bash
pm2 logs <进程名称或ID>
```

### 实时查看日志 (类似tail -f)
```bash
pm2 logs --lines 100
```

### 清空日志
```bash
pm2 flush
```

## 🔄 进程控制

### 重启进程
```bash
pm2 restart <进程名称或ID>
pm2 restart all
```

### 停止进程
```bash
pm2 stop <进程名称或ID>
pm2 stop all
```

### 启动进程
```bash
pm2 start <进程名称或ID>
```

### 删除进程
```bash
pm2 delete <进程名称或ID>
pm2 delete all
```

### 重新加载 (0停机时间)
```bash
pm2 reload <进程名称或ID>
pm2 reload all
```

## 📊 性能监控

### 查看内存和CPU使用
```bash
pm2 monit
```

### 查看详细指标
```bash
pm2 show <进程名称或ID>
```

## 🔧 配置管理

### 保存当前进程列表
```bash
pm2 save
```

### 开机自启动
```bash
pm2 startup
pm2 save
```

## 🎯 代理服务器可能的进程名称

根据我们之前的部署，进程名称可能是：
- `game-api-proxy`
- `proxy-server`
- `casino-proxy`
- `api-proxy`

## 🚀 常用组合指令

### 快速检查代理服务器状态
```bash
# 1. 查看所有进程
pm2 list

# 2. 查看代理服务器日志
pm2 logs game-api-proxy

# 3. 查看详细状态
pm2 show game-api-proxy
```

### 重启代理服务器
```bash
# 重启并查看日志
pm2 restart game-api-proxy && pm2 logs game-api-proxy --lines 50
```

### 检查服务器健康状态
```bash
# 查看进程状态
pm2 list

# 检查端口是否监听
netstat -tlnp | grep :5000

# 测试API连接
curl http://localhost:5000/health
```

## 📍 登录Ubuntu服务器后的检查流程

```bash
# 1. 连接服务器
ssh root@134.122.207.42

# 2. 查看PM2进程
pm2 list

# 3. 查看代理服务器日志
pm2 logs <进程名称> --lines 100

# 4. 检查端口
netstat -tlnp | grep :5000

# 5. 测试API
curl http://localhost:5000/health
```

记住将 `<进程名称或ID>` 替换为实际的进程名称或数字ID。