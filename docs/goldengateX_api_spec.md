# GoldenGateX API 接口规范

## 概述

GoldenGateX 提供了Seamless Wallet API，用于实现游戏平台与赌场运营商系统的无缝对接。该API采用Basic认证方式，支持余额查询和交易处理。

## 认证方式

使用HTTP Basic认证，认证头格式：
```
Authorization: Basic {base64(clientId:clientSecret)}
```

## API 端点

### 1. 余额查询接口

**请求路径:** `POST /api/balance`

**请求头:**
- `Authorization: Basic {credentials}`
- `Content-Type: application/json`

**请求参数:**
```json
{
  "userCode": "string" // 用户标识符（必填）
}
```

**响应参数:**
```json
{
  "success": true,        // 请求是否成功
  "message": 1000,        // 用户余额（decimal类型）
  "errorCode": 0          // 错误码（0表示成功）
}
```

### 2. 交易接口

**请求路径:** `POST /api/transaction`

**请求头:**
- `Authorization: Basic {credentials}`
- `Content-Type: application/json`

**请求参数:**
```json
{
  "userCode": "string",     // 用户标识符
  "transactionId": "string", // 交易ID
  "amount": "decimal",      // 交易金额
  "type": "string"          // 交易类型（bet/win）
}
```

**响应参数:**
```json
{
  "success": true,          // 请求是否成功
  "message": "string",      // 响应消息
  "errorCode": 0,          // 错误码
  "newBalance": "decimal"   // 交易后的新余额
}
```

## 错误码

- `0` - 成功
- `400` - 请求参数错误
- `401` - 认证失败
- `404` - 用户不存在
- `500` - 服务器内部错误

## 已实现功能

✅ **余额查询接口** - 已完成实现和测试
✅ **交易接口** - 已完成实现，包含下注、派彩、交易记录等功能
⏳ **Token认证接口** - 已实现但返回401错误（需要接口商激活账号）
⏳ **游戏启动接口** - 已实现但依赖Token认证

## 当前问题

**Token认证失败 (401)**
- API地址: https://dcyqv8f2id.com/api/v2/auth/createtoken
- 客户端ID: dj-stg-cny2
- 测试结果: 401 Unauthorized

可能原因：
1. 测试环境的clientId/clientSecret可能需要激活
2. 可能需要IP白名单设置
3. 请求格式可能不正确
4. 测试账号可能未激活

## 测试示例

### 测试余额查询
```bash
curl -X POST http://localhost:5000/api/balance \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic ZGotc3RnLWNueTI6U05nT2xDSG1kSkt1YzFBZDcyZnNNdVpCN1B0RmowTTg=" \
  -d '{"userCode": "战神999"}'
```

预期响应：
```json
{
  "success": true,
  "message": 21637.52,
  "errorCode": 0
}
```