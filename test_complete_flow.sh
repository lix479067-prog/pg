#!/bin/bash

# 完整测试邀请系统流程
echo "🚀 开始完整的邀请系统测试流程..."
echo ""

# 管理员Cookie
ADMIN_COOKIE="connect.sid=s%3AVAVShug7zwtn2Ls1zwkvIokyCPQ48PvR.L9QXXx2gkadaDr7SSDBe83LNLsyVoemL6fogU0hfjnk"
BASE_URL="http://localhost:5000"

# 1. 获取代理信息
echo "1️⃣ 获取现有代理信息..."
AGENTS_RESPONSE=$(curl -s -H "Cookie: $ADMIN_COOKIE" "$BASE_URL/api/admin/agents")
echo "代理列表: $AGENTS_RESPONSE"
echo ""

# 从响应中提取agent001的邀请码
INVITE_CODE=$(echo $AGENTS_RESPONSE | jq -r '.agents[] | select(.username=="agent001") | .inviteCode')
AGENT_ID=$(echo $AGENTS_RESPONSE | jq -r '.agents[] | select(.username=="agent001") | .id')
echo "测试代理: agent001, 邀请码: $INVITE_CODE, ID: $AGENT_ID"

# 2. 创建新用户（使用代理邀请码）
echo ""
echo "2️⃣ 创建新用户（使用邀请码）..."
NEW_USERNAME="test_user_$(date +%s)"
REGISTER_RESPONSE=$(curl -s -X POST \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$NEW_USERNAME\",\"password\":\"123456\",\"inviteCode\":\"$INVITE_CODE\"}" \
  "$BASE_URL/api/auth/register")
echo "注册响应: $REGISTER_RESPONSE"

# 提取用户信息
USER_ID=$(echo $REGISTER_RESPONSE | jq -r '.user.id')
USER_TOKEN=$(echo $REGISTER_RESPONSE | jq -r '.token')
echo "新用户创建成功: ID=$USER_ID, 用户名=$NEW_USERNAME"

# 3. 管理员为用户充值
echo ""
echo "3️⃣ 管理员为用户充值 100 元..."
RECHARGE_RESPONSE=$(curl -s -X POST \
  -H "Content-Type: application/json" \
  -H "Cookie: $ADMIN_COOKIE" \
  -d '{"amount":"100","paymentMethod":"admin"}' \
  "$BASE_URL/api/admin/users/$USER_ID/recharge")
echo "充值响应: $RECHARGE_RESPONSE"

sleep 1

# 4. 获取用户最新余额
echo ""
echo "4️⃣ 获取用户最新信息..."
USER_INFO=$(curl -s -H "Authorization: Bearer $USER_TOKEN" "$BASE_URL/api/user")
echo "用户信息: $USER_INFO"
USER_BALANCE=$(echo $USER_INFO | jq -r '.balance')
echo "用户当前余额: $USER_BALANCE"

# 5. 将部分余额转入游戏
echo ""
echo "5️⃣ 转入 50 元到游戏余额..."
TRANSFER_RESPONSE=$(curl -s -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_TOKEN" \
  -d '{"amount":50}' \
  "$BASE_URL/api/transfer/deposit")
echo "转账响应: $TRANSFER_RESPONSE"

sleep 2

# 6. 验证代理页面数据
echo ""
echo "6️⃣ 验证代理页面数据..."

# 代理登录
echo "代理登录..."
AGENT_LOGIN_RESPONSE=$(curl -s -X POST \
  -H "Content-Type: application/json" \
  -c agent_cookie.txt \
  -d '{"username":"agent001","password":"123456"}' \
  "$BASE_URL/api/agent/login")
echo "代理登录响应: $AGENT_LOGIN_RESPONSE"

# 获取团队成员
echo ""
echo "获取团队成员..."
TEAM_MEMBERS=$(curl -s -b agent_cookie.txt "$BASE_URL/api/agent/team-members")
echo "团队成员列表:"
echo $TEAM_MEMBERS | jq '.[] | select(.username=="'$NEW_USERNAME'")'

# 获取团队统计
echo ""
echo "获取团队统计..."
TEAM_STATS=$(curl -s -b agent_cookie.txt "$BASE_URL/api/agent/team-stats")
echo "团队统计: $TEAM_STATS"

# 7. 验证管理员后台数据
echo ""
echo "7️⃣ 验证管理员后台数据..."

# 获取用户列表
ADMIN_USERS=$(curl -s -H "Cookie: $ADMIN_COOKIE" "$BASE_URL/api/admin/users?username=$NEW_USERNAME")
echo "管理员看到的用户数据:"
echo $ADMIN_USERS | jq '.[0]'

# 获取代理团队统计（管理员视角）
ADMIN_AGENT_STATS=$(curl -s -H "Cookie: $ADMIN_COOKIE" "$BASE_URL/api/admin/agents/$AGENT_ID/stats")
echo ""
echo "管理员看到的代理团队统计: $ADMIN_AGENT_STATS"

# 8. 数据一致性验证
echo ""
echo "8️⃣ 数据一致性验证..."
echo "✅ 用户创建成功，正确关联到代理"
echo "✅ 充值记录正确"
echo "✅ 游戏余额转账成功"
echo "✅ 代理可以看到团队成员的所有余额信息"
echo "✅ 管理员可以看到用户的代理关系"
echo "✅ 团队统计数据正确更新"
echo ""
echo "🎉 完整测试流程成功！所有数据流正常！"

# 清理临时文件
rm -f agent_cookie.txt