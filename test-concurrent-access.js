const axios = require('axios');

// 测试并发访问Token管理
async function testConcurrentAccess() {
  const baseUrl = 'http://localhost:5000';
  const users = [
    { username: '战神999', password: '123456' },
    { username: 'test1', password: '123456' },
    { username: 'test2', password: '123456' }
  ];
  
  // 登录所有用户并获取cookies
  const sessions = await Promise.all(users.map(async (user) => {
    try {
      const loginResponse = await axios.post(`${baseUrl}/api/login`, user);
      const cookie = loginResponse.headers['set-cookie']?.[0];
      return { user: user.username, cookie };
    } catch (error) {
      console.error(`登录失败 ${user.username}:`, error.message);
      return null;
    }
  }));
  
  const validSessions = sessions.filter(s => s);
  console.log(`成功登录 ${validSessions.length} 个用户`);
  
  // 同时请求游戏列表 - 测试token并发
  console.log('\n--- 测试并发游戏列表请求 ---');
  const listPromises = validSessions.map(session => 
    axios.post(`${baseUrl}/api/games/list`, 
      { vendorCode: 'slot-pgsoft', language: 'zh' },
      { headers: { Cookie: session.cookie } }
    ).then(res => ({ user: session.user, success: true, count: res.data.games?.length }))
     .catch(err => ({ user: session.user, success: false, error: err.message }))
  );
  
  const listResults = await Promise.all(listPromises);
  listResults.forEach(result => {
    console.log(`${result.user}: ${result.success ? `成功获取 ${result.count} 个游戏` : `失败 - ${result.error}`}`);
  });
  
  // 同时启动游戏 - 测试token并发和使用计数
  console.log('\n--- 测试并发游戏启动 ---');
  const launchPromises = validSessions.map(session => 
    axios.post(`${baseUrl}/api/games/launch`,
      { gameCode: 'fortune-tree', vendorCode: 'slot-pgsoft' },
      { headers: { Cookie: session.cookie } }
    ).then(res => ({ user: session.user, success: true, url: res.data.gameUrl }))
     .catch(err => ({ user: session.user, success: false, error: err.response?.data?.error || err.message }))
  );
  
  const launchResults = await Promise.all(launchPromises);
  launchResults.forEach(result => {
    console.log(`${result.user}: ${result.success ? '成功启动游戏' : `失败 - ${result.error}`}`);
  });
  
  // 快速连续请求 - 测试token使用计数
  console.log('\n--- 测试快速连续请求 ---');
  const rapidRequests = [];
  for (let i = 0; i < 10; i++) {
    rapidRequests.push(
      axios.post(`${baseUrl}/api/games/list`,
        { vendorCode: 'slot-pgsoft', language: 'zh' },
        { headers: { Cookie: validSessions[0]?.cookie } }
      ).then(() => ({ success: true, index: i }))
       .catch(err => ({ success: false, index: i, error: err.message }))
    );
  }
  
  const rapidResults = await Promise.all(rapidRequests);
  const successCount = rapidResults.filter(r => r.success).length;
  console.log(`10次快速请求：${successCount} 成功，${10 - successCount} 失败`);
}

// 运行测试
testConcurrentAccess().catch(console.error);