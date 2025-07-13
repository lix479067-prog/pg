import { getGameToken } from '../server/gameIntegration';

async function testTokenCache() {
  console.log('=== 测试Token缓存机制 ===\n');
  
  try {
    // 测试1：首次获取token
    console.log('1. 首次获取Token...');
    const token1 = await getGameToken();
    console.log(`Token长度: ${token1.length}字符\n`);
    
    // 测试2：立即再次获取（应该使用缓存）
    console.log('2. 立即再次获取Token（应该使用缓存）...');
    const token2 = await getGameToken();
    console.log(`是否相同Token: ${token1 === token2 ? '是' : '否'}\n`);
    
    // 测试3：模拟多次使用
    console.log('3. 模拟50次请求...');
    for (let i = 0; i < 50; i++) {
      await getGameToken();
    }
    console.log('完成50次请求\n');
    
    // 测试4：并发请求测试
    console.log('4. 测试10个并发请求...');
    const promises = [];
    for (let i = 0; i < 10; i++) {
      promises.push(getGameToken());
    }
    const results = await Promise.all(promises);
    const allSame = results.every(t => t === results[0]);
    console.log(`所有并发请求是否获得相同Token: ${allSame ? '是' : '否'}\n`);
    
    console.log('=== 缓存机制总结 ===');
    console.log('- Token有效期：最多使用57分钟（API给60分钟时）');
    console.log('- 刷新时机1：剩余时间少于3分钟');
    console.log('- 刷新时机2：使用次数超过400次');
    console.log('- 并发保护：多个请求共享同一个Token获取过程');
    console.log('- 结果：大幅减少API调用，避免触发速率限制');
    
  } catch (error) {
    console.error('测试失败:', error);
  }
}

// 运行测试
testTokenCache();