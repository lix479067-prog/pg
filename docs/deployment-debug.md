# 部署调试指南

## 问题诊断步骤

### 1. 清除浏览器缓存
- 打开浏览器开发者工具（F12）
- 右键点击刷新按钮，选择"硬性重新加载"
- 或者使用 Ctrl+Shift+R（Windows）/ Cmd+Shift+R（Mac）

### 2. 测试管理员登录
1. 访问部署后的网站 `/admin`
2. 使用管理员账号登录：
   - 用户名：admin
   - 密码：casino888

### 3. 收集错误信息
在开发者工具中查看：

#### Console标签
- 查看是否有红色错误信息
- 特别注意 401、403、500 等错误

#### Network标签
1. 找到 `/api/admin/login` 请求
   - 查看Request Headers
   - 查看Response内容
   - 查看Status Code

2. 找到 `/api/admin/check` 请求
   - 查看是否发送了Cookie
   - 查看Authorization header

#### Application/Storage标签
- 查看Local Storage中是否有 `adminToken`
- 查看Cookies中是否有session相关的cookie

### 4. 服务器日志
在Replit控制台查看服务器输出的调试日志：
- 管理员登录请求的日志
- 检查管理员状态的日志

## 常见问题解决方案

### 问题1：登录后立即跳转到首页
**原因**：Session配置问题
**解决**：检查cookie是否正确设置

### 问题2：显示401未授权错误
**原因**：Token或Session丢失
**解决**：检查localStorage中的adminToken

### 问题3：CORS错误
**原因**：跨域请求被阻止
**解决**：确认域名是否在允许列表中

## 临时解决方案
如果上述方法都无效，可以尝试：
1. 在无痕模式下访问
2. 使用不同的浏览器
3. 等待几分钟后重试（Session可能需要时间同步）

请将收集到的错误信息发送给我，我会根据具体错误进行修复。