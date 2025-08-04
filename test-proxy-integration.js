import axios from 'axios';

const PROXY_SERVER = 'http://134.122.207.42:5000';
const LOCAL_SERVER = 'http://localhost:3000';

// 测试代理服务器各个功能
async function testProxyIntegration() {
  console.log('=== 代理服务器集成测试 ===\n');
  
  try {
    // 1. 测试代理服务器健康状态
    console.log('1. 测试代理服务器健康状态...');
    try {
      const healthResponse = await axios.get(`${PROXY_SERVER}/health`, { timeout: 5000 });
      console.log('✓ 代理服务器运行正常:', healthResponse.status);
    } catch (error) {
      console.log('✗ 代理服务器健康检查失败:', error.message);
    }
    
    // 2. 测试获取供应商列表
    console.log('\n2. 测试获取供应商列表...');
    try {
      const vendorsResponse = await axios.get(`${PROXY_SERVER}/api/vendors`, { timeout: 10000 });
      console.log('✓ 供应商列表获取成功:', vendorsResponse.data?.length || 0, '个供应商');
    } catch (error) {
      console.log('✗ 供应商列表获取失败:', error.message);
    }
    
    // 3. 测试Token获取
    console.log('\n3. 测试Token获取...');
    try {
      const tokenResponse = await axios.post(`${PROXY_SERVER}/auth/token`, {
        clientId: process.env.GAME_CLIENT_ID || 'test',
        clientSecret: process.env.GAME_CLIENT_SECRET || 'test'
      }, { timeout: 10000 });
      
      if (tokenResponse.data.success) {
        console.log('✓ Token获取成功');
        const token = tokenResponse.data.message;
        
        // 4. 测试游戏列表获取（使用获取的token）
        console.log('\n4. 测试PG游戏列表获取...');
        try {
          const gamesResponse = await axios.post(`${PROXY_SERVER}/games/list`, {
            vendorCode: 'slot-pgsoft',
            language: 'zh'
          }, {
            headers: { 'Authorization': `Bearer ${token}` },
            timeout: 15000
          });
          
          if (gamesResponse.data.success) {
            console.log('✓ PG游戏列表获取成功:', gamesResponse.data.message?.length || 0, '个游戏');
          } else {
            console.log('✗ PG游戏列表获取失败:', gamesResponse.data);
          }
        } catch (error) {
          console.log('✗ PG游戏列表获取失败:', error.message);
        }
        
        // 5. 测试JDB捕鱼游戏列表
        console.log('\n5. 测试JDB捕鱼游戏列表获取...');
        try {
          const fishingResponse = await axios.post(`${PROXY_SERVER}/games/list`, {
            vendorCode: 'fishing-jdb',
            language: 'zh'
          }, {
            headers: { 'Authorization': `Bearer ${token}` },
            timeout: 15000
          });
          
          if (fishingResponse.data.success) {
            console.log('✓ JDB捕鱼游戏列表获取成功:', fishingResponse.data.message?.length || 0, '个游戏');
          } else {
            console.log('✗ JDB捕鱼游戏列表获取失败:', fishingResponse.data);
          }
        } catch (error) {
          console.log('✗ JDB捕鱼游戏列表获取失败:', error.message);
        }
        
        // 6. 测试AG游戏列表（预期失败）
        console.log('\n6. 测试AG游戏列表获取（预期失败）...');
        try {
          const agResponse = await axios.post(`${PROXY_SERVER}/games/list`, {
            vendorCode: 'casino-ag',
            language: 'zh'
          }, {
            headers: { 'Authorization': `Bearer ${token}` },
            timeout: 15000
          });
          
          if (agResponse.data.success) {
            console.log('✓ AG游戏列表获取成功:', agResponse.data.message?.length || 0, '个游戏');
          } else {
            console.log('✓ AG游戏列表预期失败 (errorCode:', agResponse.data.errorCode + ')');
          }
        } catch (error) {
          console.log('✓ AG游戏列表预期失败:', error.message);
        }
        
      } else {
        console.log('✗ Token获取失败:', tokenResponse.data);
      }
    } catch (error) {
      console.log('✗ Token获取失败:', error.message);
    }
    
    // 7. 测试本地服务器API集成
    console.log('\n7. 测试本地服务器API集成...');
    try {
      const localApiResponse = await axios.post(`${LOCAL_SERVER}/api/games/list`, {
        vendorCode: 'slot-pgsoft'
      }, { timeout: 10000 });
      
      if (localApiResponse.data.success) {
        console.log('✓ 本地API集成正常:', localApiResponse.data.games?.length || 0, '个游戏');
      } else {
        console.log('✗ 本地API集成失败:', localApiResponse.data);
      }
    } catch (error) {
      console.log('✗ 本地API集成失败:', error.message);
    }
    
    // 8. 测试代理服务器到外部API的延迟
    console.log('\n8. 测试网络延迟...');
    const startTime = Date.now();
    try {
      await axios.get(`${PROXY_SERVER}/health`, { timeout: 5000 });
      const latency = Date.now() - startTime;
      console.log('✓ 代理服务器延迟:', latency + 'ms');
    } catch (error) {
      console.log('✗ 网络延迟测试失败:', error.message);
    }
    
  } catch (error) {
    console.error('测试过程中发生错误:', error.message);
  }
  
  console.log('\n=== 测试完成 ===');
}

// 运行测试
testProxyIntegration().catch(console.error);