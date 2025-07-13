import axios from 'axios';

async function analyzeAllGames() {
  try {
    const proxyUrl = 'http://134.122.207.42:5000';
    
    // 获取token
    const tokenResponse = await axios.post(
      `${proxyUrl}/auth/createtoken`,
      {
        clientId: process.env.GAME_CLIENT_ID,
        clientSecret: process.env.GAME_CLIENT_SECRET
      }
    );
    
    const token = tokenResponse.data.token;
    
    // 获取所有供应商
    const vendorsResponse = await axios.get(
      `${proxyUrl}/vendors/list`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const vendors = vendorsResponse.data.message;
    
    console.log('=== 游戏供应商分析 ===\n');
    
    // 按类型分组
    const slotVendors = vendors.filter(v => v.type === 2);
    const miniGameVendors = vendors.filter(v => v.type === 3);
    const fishingVendors = vendors.filter(v => v.type === 4);
    
    console.log(`老虎机供应商 (Slot - Type 2): ${slotVendors.length}个`);
    slotVendors.forEach(v => console.log(`  - ${v.name} (${v.vendorCode})`));
    
    console.log(`\n迷你游戏供应商 (Mini-game - Type 3): ${miniGameVendors.length}个`);
    miniGameVendors.forEach(v => console.log(`  - ${v.name} (${v.vendorCode})`));
    
    console.log(`\n捕鱼游戏供应商 (Fishing - Type 4): ${fishingVendors.length}个`);
    fishingVendors.forEach(v => console.log(`  - ${v.name} (${v.vendorCode})`));
    
    // 测试主要供应商的游戏数量
    console.log('\n=== 主要供应商游戏数量 ===');
    const mainVendors = ['slot-pgsoft', 'slot-jili', 'slot-cq9', 'slot-jdb', 'fishing-jdb'];
    
    for (const vendorCode of mainVendors) {
      try {
        const gamesResponse = await axios.post(
          `${proxyUrl}/games/list`,
          { vendorCode, language: "zh" },
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        const vendor = vendors.find(v => v.vendorCode === vendorCode);
        console.log(`${vendor.name}: ${gamesResponse.data.message?.length || 0}个游戏`);
      } catch (error) {
        console.log(`${vendorCode}: 获取失败`);
      }
    }
    
  } catch (error) {
    console.error('错误:', error.message);
  }
}

analyzeAllGames();