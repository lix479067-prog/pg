# 系统使用的图片文件分析

## ✅ 确认正在使用的图片文件 (不可删除)

### 核心UI组件使用的图片
1. **golden_button_compressed.png** - 金色按钮背景 (多处使用)
   - client/src/components/Sidebar.tsx
   - client/src/components/Header.tsx (多个按钮)

2. **bg_compressed.jpg** - 主要背景图片 (登录/注册对话框)
   - client/src/components/Header.tsx (2处)

3. **couple_bg_compressed.jpg** - AG游戏"即将上线"背景
   - client/src/pages/home.tsx

4. **recharge_bg_correct.png** - 充值页面背景
   - client/src/components/RechargePage.tsx

5. **service_bg_compressed.jpg** - 客服页面背景
   - client/src/pages/home.tsx

6. **5a7b52531cdf5b23c2a2f9f2af61c7967875680b5483c-E4E4yV_fw658webp_1752207744071.webp** - LOGO图片
   - client/src/components/Header.tsx

### CSS引用的图片
7. **82392f0cf5baf9187bb2409f36a8e13ea2af37083f22c-k3poD0_fw658webp_1751728495659.webp** - 金船背景主题
   - client/src/index.css (--golden-ship-bg变量)

## 🔍 检查活动图片使用情况

### 动态加载的图片 (通过数据库配置)
- activitySettings.image1Url, image2Url, image3Url
- 这些图片路径存储在数据库中，需要查询数据库确认

### 可能使用的活动图片
- activity_1_1752203704452.png - 可能是活动图片

## ❓ 需要数据库查询确认的图片
- 通过 settings 表查看哪些图片被配置为活动图片
- 检查是否有其他动态引用的图片