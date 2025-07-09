# TronGrid API 配置指南

## 获取 API Key

1. 访问 https://www.trongrid.io/
2. 点击 "Sign Up" 注册账号
3. 登录后进入 Dashboard
4. 点击 "Create API Key"
5. 复制生成的 API Key

## 配置环境变量

在 Replit 中设置环境变量：

1. 在 Replit 控制台中，点击左侧的 "Secrets" 图标（锁形图标）
2. 点击 "New Secret"
3. Key: `TRONGRID_API_KEY`
4. Value: 粘贴您的 API Key
5. 点击 "Add Secret"

## 功能说明

系统会自动：
- 查询指定TRC20地址的最近交易
- 匹配交易金额（精确到小数点后3位）
- 验证交易时间（30分钟内有效）
- 防止重复处理同一笔交易
- 自动更新用户余额

## 注意事项

- USDT合约地址已内置：`TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t`
- 如果不提供API Key，系统仍可使用公共端点
- 公共端点有请求频率限制（每秒5次）
- 建议生产环境使用API Key以获得更高的请求额度

## 测试方法

1. 用户输入充值金额
2. 系统生成唯一的随机金额（如：100.015）
3. 用户转账到指定的TRC20地址
4. 点击"确认转账"按钮
5. 系统自动查询区块链并更新余额