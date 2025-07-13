import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

async function testAdminAuth() {
  console.log('=== 测试管理员认证 ===\n');

  try {
    // 1. 管理员登录
    console.log('1. 测试管理员登录...');
    const loginResponse = await axios.post(`${API_URL}/admin/login`, {
      username: 'admin',
      password: '123456'
    });
    
    const adminToken = loginResponse.data.token;
    console.log('✓ 管理员登录成功');
    console.log(`  Token: ${adminToken}`);
    console.log(`  消息: ${loginResponse.data.message}\n`);

    // 2. 测试管理员API（使用令牌）
    console.log('2. 测试管理员API（/api/admin/agents）...');
    try {
      const agentsResponse = await axios.get(`${API_URL}/admin/agents`, {
        headers: {
          'Authorization': adminToken
        }
      });
      console.log('✓ 成功获取代理列表');
      console.log(`  代理数量: ${agentsResponse.data.agents.length}\n`);
    } catch (error: any) {
      console.log('✗ 获取代理列表失败');
      console.log(`  错误: ${error.response?.data?.message || error.message}\n`);
    }

    // 3. 测试管理员检查
    console.log('3. 测试管理员状态检查...');
    try {
      const checkResponse = await axios.get(`${API_URL}/admin/check`, {
        headers: {
          'Authorization': adminToken
        }
      });
      console.log('✓ 管理员状态检查成功');
      console.log(`  isAdmin: ${checkResponse.data.isAdmin}\n`);
    } catch (error: any) {
      console.log('✗ 管理员状态检查失败');
      console.log(`  错误: ${error.response?.data?.message || error.message}\n`);
    }

    // 4. 测试管理员用户列表API
    console.log('4. 测试管理员用户列表API...');
    try {
      const usersResponse = await axios.get(`${API_URL}/admin/users`, {
        headers: {
          'Authorization': adminToken
        }
      });
      console.log('✓ 成功获取用户列表');
      console.log(`  用户数量: ${usersResponse.data.users.length}\n`);
    } catch (error: any) {
      console.log('✗ 获取用户列表失败');
      console.log(`  错误: ${error.response?.data?.message || error.message}\n`);
    }

    // 5. 测试管理员登出
    console.log('5. 测试管理员登出...');
    try {
      const logoutResponse = await axios.post(`${API_URL}/admin/logout`, {}, {
        headers: {
          'Authorization': adminToken
        }
      });
      console.log('✓ 管理员登出成功');
      console.log(`  消息: ${logoutResponse.data.message}\n`);
    } catch (error: any) {
      console.log('✗ 管理员登出失败');
      console.log(`  错误: ${error.response?.data?.message || error.message}\n`);
    }

    // 6. 测试登出后的API访问
    console.log('6. 测试登出后的API访问...');
    try {
      await axios.get(`${API_URL}/admin/agents`, {
        headers: {
          'Authorization': adminToken
        }
      });
      console.log('✗ 错误：登出后仍可访问管理员API');
    } catch (error: any) {
      console.log('✓ 正确：登出后无法访问管理员API');
      console.log(`  错误: ${error.response?.data?.message || error.message}\n`);
    }

    console.log('=== 测试完成 ===');
    
  } catch (error: any) {
    console.error('测试失败:', error.response?.data || error.message);
  }
}

// 运行测试
testAdminAuth();