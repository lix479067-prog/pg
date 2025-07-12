# 游戏API配置说明

## 当前配置
- 游戏API地址：https://dcyqv8f2id.com/api/v2
- 客户端ID：top0013-thb
- 客户端密钥：kekNW92EmWcobibglYnTMNEbm9B5vjde

## 重要事项

### 1. IP白名单设置
部署到生产服务器后，需要联系游戏API提供商，将服务器IP添加到白名单中。

### 2. 获取服务器IP
```bash
# 获取服务器外网IP
curl ifconfig.me
```

### 3. 联系游戏API服务商
将获取的服务器IP发送给游戏API服务商，请求添加到白名单。

### 4. 测试API连接
部署完成后，可以通过以下方式测试API连接：
```bash
# 在服务器上测试
curl -X POST https://dcyqv8f2id.com/api/v2/auth/token \
  -H "Content-Type: application/json" \
  -d '{"clientId":"top0013-thb","clientSecret":"kekNW92EmWcobibglYnTMNEbm9B5vjde"}'
```

### 5. 常见问题
- 如果返回401错误，说明IP未加入白名单
- 如果返回403错误，说明认证信息错误
- 如果返回超时，说明网络连接有问题

## 备用API地址
如果主API地址不可用，可以尝试：
- https://api.goldenggatex.com/api/v2
- https://backup.goldenggatex.com/api/v2

记得同时更新 `.env` 文件中的 `GOLDENGGATEX_API_URL` 配置。
