const fetch = require('node-fetch');

async function testAdminUsers() {
  try {
    // 先登录管理员
    const loginRes = await fetch('http://localhost:5000/api/admin/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'admin',
        password: '123456'
      })
    });
    
    const loginData = await loginRes.json();
    console.log('登录响应:', loginData);
    
    if (!loginData.token) {
      console.error('登录失败');
      return;
    }
    
    // 获取用户列表
    const usersRes = await fetch('http://localhost:5000/api/admin/users', {
      headers: {
        'Authorization': `Bearer ${loginData.token}`,
      }
    });
    
    const users = await usersRes.json();
    console.log('用户列表:', JSON.stringify(users.slice(0, 3), null, 2));
    
    // 检查代理信息
    users.forEach(user => {
      if (user.agentId) {
        console.log(`用户 ${user.username} 的代理信息:`, {
          agentId: user.agentId,
          agent: user.agent
        });
      }
    });
    
  } catch (error) {
    console.error('错误:', error);
  }
}

testAdminUsers();