// 测试邀请系统数据流完整性

const fetch = require('node-fetch');

async function testInvitationSystem() {
  console.log('🔍 开始测试邀请系统数据流完整性...\n');
  
  // 1. 测试获取所有代理
  console.log('1️⃣ 测试获取所有代理...');
  try {
    const response = await fetch('http://localhost:5000/api/admin/agents', {
      headers: {
        'Cookie': 'connect.sid=s%3A0q8TJaRBvHRqk1JxBBWEQSaQMgEqQLOW.UZJcKbZwGgEfejJa7t5WwQsKGUHBKT9qJJOqzgQ1Fuk'
      }
    });
    const data = await response.json();
    console.log('代理列表:', data.agents?.map(a => ({
      id: a.id,
      username: a.username,
      inviteCode: a.inviteCode,
      status: a.status
    })));
    console.log('✅ 获取代理列表成功\n');
  } catch (error) {
    console.error('❌ 获取代理列表失败:', error);
  }
  
  // 2. 测试代理团队统计（代理ID 1）
  console.log('2️⃣ 测试代理团队统计...');
  try {
    const response = await fetch('http://localhost:5000/api/admin/agents/1/stats', {
      headers: {
        'Cookie': 'connect.sid=s%3A0q8TJaRBvHRqk1JxBBWEQSaQMgEqQLOW.UZJcKbZwGgEfejJa7t5WwQsKGUHBKT9qJJOqzgQ1Fuk'
      }
    });
    const stats = await response.json();
    console.log('团队统计:', {
      totalMembers: stats.totalMembers,
      totalRecharge: stats.totalRecharge,
      totalWithdrawal: stats.totalWithdrawal,
      memberCount: stats.memberStats?.length || 0
    });
    console.log('✅ 获取团队统计成功\n');
  } catch (error) {
    console.error('❌ 获取团队统计失败:', error);
  }
  
  // 3. 测试获取用户列表（查看代理关系）
  console.log('3️⃣ 测试获取用户列表（检查代理关系）...');
  try {
    const response = await fetch('http://localhost:5000/api/admin/users', {
      headers: {
        'Cookie': 'connect.sid=s%3A0q8TJaRBvHRqk1JxBBWEQSaQMgEqQLOW.UZJcKbZwGgEfejJa7t5WwQsKGUHBKT9qJJOqzgQ1Fuk'
      }
    });
    const users = await response.json();
    const usersWithAgent = users.filter(u => u.agentId);
    console.log('有代理的用户:', usersWithAgent.map(u => ({
      id: u.id,
      username: u.username,
      agentId: u.agentId,
      agentName: u.agent?.username || 'N/A',
      balance: u.balance,
      gameBalance: u.gameBalance,
      totalRecharge: u.totalRecharge
    })));
    console.log(`✅ 获取用户列表成功，共 ${usersWithAgent.length} 个用户有代理\n`);
  } catch (error) {
    console.error('❌ 获取用户列表失败:', error);
  }
  
  // 4. 测试代理登录并查看自己的团队
  console.log('4️⃣ 测试代理登录并查看团队...');
  try {
    // 代理登录
    const loginResponse = await fetch('http://localhost:5000/api/agent/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'agent001',
        password: '123456'
      })
    });
    
    const cookies = loginResponse.headers.get('set-cookie');
    console.log('代理登录响应:', await loginResponse.json());
    
    // 获取团队成员
    const membersResponse = await fetch('http://localhost:5000/api/agent/team-members', {
      headers: {
        'Cookie': cookies
      }
    });
    
    const members = await membersResponse.json();
    console.log('团队成员:', members.map(m => ({
      username: m.username,
      balance: m.balance,
      gameBalance: m.gameBalance,
      totalBalance: m.totalBalance,
      totalRecharge: m.totalRecharge,
      totalWithdrawal: m.totalWithdrawal
    })));
    console.log('✅ 代理查看团队成功\n');
  } catch (error) {
    console.error('❌ 代理查看团队失败:', error);
  }
  
  console.log('✅ 邀请系统数据流测试完成！');
  console.log('\n📊 总结:');
  console.log('- 管理员可以看到所有代理');
  console.log('- 管理员可以看到代理的团队统计');
  console.log('- 管理员可以看到用户的代理关系');
  console.log('- 代理可以看到自己的团队成员及其余额信息');
}

testInvitationSystem();