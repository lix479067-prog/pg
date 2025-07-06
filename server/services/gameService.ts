import { Game } from "@shared/schema";

export interface SlotResult {
  reels: string[][];
  lines: number[];
  multiplier: number;
  isBonus: boolean;
  freeSpins?: number;
  isWild?: boolean[][];
  scatterCount?: number;
}

export interface FishingResult {
  fishCaught: string[];
  multipliers: number[];
  totalMultiplier: number;
}

class GameService {
  // 特殊符号
  private readonly WILD_SYMBOL = '/attached_assets/678ebf33f7eff4490025c32f2c1b6bc2346b4821a61f-YDhdgb_fw1200_1751734326452.png'; // Wild百搭符号
  private readonly SCATTER_SYMBOL = '/attached_assets/c7ee84bc7821e4c028d9717a30775a93d39cfa364a406-uyugTs_1751734217482.png'; // Scatter分散符号（免费旋转）
  
  // 麻将糊了特殊符号
  private readonly MAHJONG_WILD_SYMBOL = '/attached_assets/9b9f028e578c3d6df3cfbb2008cee4604812222f6feab-oEg6ti_fw1200_1751820335413.png'; // 麻将百搭符号
  private readonly MAHJONG_SCATTER_SYMBOL = '/attached_assets/7005607b76517e7590037e9a903928639b6eb3149e4a-NnRxMt_fw658webp_1751820311191.webp'; // 麻将免费旋转符号（胜）
  
  // 游戏主题符号映射
  private gameSymbols: Record<string, string[]> = {
    '财神老虎': [
      // 按价值等级排序 - 符号价值从高到低
      '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp',  // 财神爷 (最高价值)
      '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp',  // 财神像 (高价值)
      '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp',  // 财神跳舞 (高价值)
      '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp',  // 财神云朵 (中高价值)
      '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp',  // 老虎 (中价值)
      '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp',  // 福袋 (中价值)
      '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp',  // 红包书 (中低价值)
      '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp'   // 红包 (基础价值)
    ],
    '麻将糊了': [
      // 高价值符号
      '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_1751818021708.png', // 胡 - 最高价值
      '/attached_assets/9337e7573ac62f5b1aa9643c754d138d7185a3fdcce3-UymJ1k_fw1200_1751819545229.jpg', // 雀
      '/attached_assets/d2b2e16e98c029bda27ba9ec347591e57f21e25c2913a-5JHiJd_fw658webp_1751818035442.webp', // 中
      '/attached_assets/39cf095b13359b0d2767494e57044683b37824322ffaf-qRUbx4_1751818015491.png', // 發
      // 中等价值符号
      '/attached_assets/f7acf0b12e8503b420fb6d246d6c457e2cd8cc5d4aed3-Z3fdZx_fw658webp_1751818041340.webp', // 凤凰
      '/attached_assets/7e1941d8abd008047560674a36001e26c13f45443bdc3-SaDU60_1751819504831.png', // 東
      '/attached_assets/42231fd3211947e3ae87350872c4394e03fcfaf11dafb-h24t1v_1751818871648.png', // 南
      // 低价值符号
      '/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_1751818015491.png', // 九筒
      '/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp', // 八万
      '/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_1751819368608.png' // 二饼
    ],
    '甜蜜糖果': ['🍭', '🍬', '🧁', '🍰', '🍩', '🍪', '🍫', '🎂'],
    '黄金凤凰': ['🦅', '🔥', '☀️', '⭐', '💫', '✨', '🌟', '💥'],
    '熊猫财富': ['🐼', '🎋', '🍃', '🌿', '🥢', '🍱', '🍵', '🎎'],
    '埃及法老': ['🏺', '🐪', '🏜️', '🔱', '👁️', '⚱️', '📜', '🗿'],
    'default': ['🍎', '🍊', '🍋', '🍇', '🍒', '🔔', '💎', '7️⃣']
  };
  
  // 财神老虎符号权重 (适合75%-85% RTP的权重分配)
  private fortuneTigerWeights: Record<string, number> = {
    '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': 3,   // 财神爷 3% (最高价值)
    '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp': 5,              // 财神像 5% (高价值)
    '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp': 8,              // 财神跳舞 8% (高价值)
    '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp': 10,             // 财神云朵 10% (中高价值)
    '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp': 14,             // 老虎 14% (中价值)
    '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': 16,  // 福袋 16% (中价值)
    '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': 22,  // 红包书 22% (低价值)
    '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': 22   // 红包 22% (低价值)
  };
  
  // 麻将糊了符号权重 (适合75%-85% RTP的权重分配)
  private mahjongWeights: Record<string, number> = {
    '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_1751818021708.png': 3,   // 胡 3% (最高价值)
    '/attached_assets/9337e7573ac62f5b1aa9643c754d138d7185a3fdcce3-UymJ1k_fw1200_1751819545229.jpg': 5,   // 雀 5% (高价值)
    '/attached_assets/d2b2e16e98c029bda27ba9ec347591e57f21e25c2913a-5JHiJd_fw658webp_1751818035442.webp': 8,   // 中 8% (高价值)
    '/attached_assets/39cf095b13359b0d2767494e57044683b37824322ffaf-qRUbx4_1751818015491.png': 10,  // 發 10% (中高价值)
    '/attached_assets/f7acf0b12e8503b420fb6d246d6c457e2cd8cc5d4aed3-Z3fdZx_fw658webp_1751818041340.webp': 14,  // 凤凰 14% (中价值)
    '/attached_assets/7e1941d8abd008047560674a36001e26c13f45443bdc3-SaDU60_1751819504831.png': 16,  // 東 16% (中价值)
    '/attached_assets/42231fd3211947e3ae87350872c4394e03fcfaf11dafb-h24t1v_1751818871648.png': 18,  // 南 18% (中低价值)
    '/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_1751818015491.png': 20,  // 九筒 20% (低价值)
    '/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp': 22,  // 八万 22% (低价值)
    '/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_1751819368608.png': 22   // 二饼 22% (低价值)
  };
  
  private fishTypes = ['🐟', '🐠', '🐡', '🦈', '🐙', '🦀', '🐳', '🐬'];
  
  // 根据符号判断游戏类型
  private getGameNameBySymbol(symbols: string[]): string {
    for (const symbol of symbols) {
      if (symbol && !symbol.startsWith('/attached_assets/678ebf33') && !symbol.startsWith('/attached_assets/c7ee84bc')) { // 忽略Wild和Scatter
        if (this.gameSymbols['麻将糊了'].includes(symbol)) {
          return '麻将糊了';
        }
        if (this.gameSymbols['财神老虎'].includes(symbol)) {
          return '财神老虎';
        }
      }
    }
    return 'default';
  }
  
  // 根据权重选择符号
  private getWeightedSymbol(symbols: string[], weights?: Record<string, number>): string {
    const symbolWeights = weights || this.fortuneTigerWeights;
    const totalWeight = Object.values(symbolWeights).reduce((sum, weight) => sum + weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const symbol of symbols) {
      const weight = symbolWeights[symbol] || 10;
      random -= weight;
      if (random <= 0) {
        return symbol;
      }
    }
    
    return symbols[symbols.length - 1]; // 返回最后一个符号作为默认
  }

  async playSlotGame(game: Game, betAmount: number, gameSettings?: any[]): Promise<SlotResult> {
    const isFortuneTiger = game.name === '财神老虎';
    const isMahjong = game.name === '麻将糊了';
    const gameSymbols = this.gameSymbols[game.name] || this.gameSymbols['default'];
    
    // 从数据库设置中获取权重和特殊符号概率
    let symbolWeights = isFortuneTiger ? this.fortuneTigerWeights : 
                       isMahjong ? this.mahjongWeights : 
                       this.fortuneTigerWeights;
    let wildProbability = 3; // 默认3%
    let scatterProbability = 2; // 默认2%
    
    if (gameSettings && isFortuneTiger) {
      // 获取符号权重
      const weightSetting = gameSettings.find(s => s.setting === 'symbolWeights');
      if (weightSetting) {
        try {
          symbolWeights = JSON.parse(weightSetting.value);
        } catch (e) {
          console.error('Failed to parse symbol weights:', e);
        }
      }
      
      // 获取Wild概率
      const wildSetting = gameSettings.find(s => s.setting === 'wildProbability');
      if (wildSetting) {
        wildProbability = parseFloat(wildSetting.value);
      }
      
      // 获取Scatter概率
      const scatterSetting = gameSettings.find(s => s.setting === 'scatterProbability');
      if (scatterSetting) {
        scatterProbability = parseFloat(scatterSetting.value);
      }
    }
    
    // Generate 5 reels with 3 symbols each
    const reels: string[][] = [];
    const isWild: boolean[][] = [];
    let scatterCount = 0;
    
    for (let i = 0; i < 5; i++) {
      const reel: string[] = [];
      const wildReel: boolean[] = [];
      
      for (let j = 0; j < 3; j++) {
        // 特殊符号生成几率
        const rand = Math.random() * 100;
        
        if ((isFortuneTiger || isMahjong) && rand < wildProbability) { // Wild符号
          reel.push(isMahjong ? this.MAHJONG_WILD_SYMBOL : this.WILD_SYMBOL);
          wildReel.push(true);
        } else if ((isFortuneTiger || isMahjong) && rand < wildProbability + scatterProbability) { // Scatter符号
          reel.push(isMahjong ? this.MAHJONG_SCATTER_SYMBOL : this.SCATTER_SYMBOL);
          wildReel.push(false);
          scatterCount++;
        } else {
          // 使用权重分配选择符号
          const symbol = (isFortuneTiger || isMahjong)
            ? this.getWeightedSymbol(gameSymbols, symbolWeights) 
            : gameSymbols[Math.floor(Math.random() * gameSymbols.length)];
          reel.push(symbol);
          wildReel.push(false);
        }
      }
      reels.push(reel);
      isWild.push(wildReel);
    }

    // 检查中奖线（包括更多赔付线）
    const lines = this.checkWinningLines(reels, isWild);
    
    // 计算倍数
    const multiplier = this.calculateSlotMultiplier(lines, reels, isWild, gameSettings);
    
    // 调试日志
    if (multiplier > 0 && multiplier < 1) {
      console.log('异常低倍数检测:', {
        lines,
        multiplier,
        reels: reels.map(r => r.map(s => s.substring(s.lastIndexOf('/') + 1, s.lastIndexOf('.'))).join(',')).join(' | ')
      });
    }
    
    // Scatter触发免费旋转
    const freeSpins = scatterCount >= 3 ? 10 + (scatterCount - 3) * 5 : 0;
    
    const isBonus = lines.length >= 3 || freeSpins > 0;

    return {
      reels,
      lines,
      multiplier,
      isBonus,
      freeSpins,
      isWild,
      scatterCount
    };
  }

  async playFishingGame(game: Game, betAmount: number, targetFish?: string): Promise<FishingResult> {
    const fishCaught: string[] = [];
    const multipliers: number[] = [];
    
    // Simulate catching fish based on RTP
    const winChance = parseFloat(game.rtp) / 100;
    const numFish = Math.floor(Math.random() * 5) + 1; // 1-5 fish

    for (let i = 0; i < numFish; i++) {
      if (Math.random() < winChance) {
        const fish = this.fishTypes[Math.floor(Math.random() * this.fishTypes.length)];
        const multiplier = this.getFishMultiplier(fish);
        
        fishCaught.push(fish);
        multipliers.push(multiplier);
      }
    }

    const totalMultiplier = multipliers.reduce((sum, mult) => sum + mult, 0);

    return {
      fishCaught,
      multipliers,
      totalMultiplier
    };
  }

  // 检查所有赔付线
  private checkWinningLines(reels: string[][], isWild: boolean[][]): number[] {
    const winningLines: number[] = [];
    const paylines = [
      // 水平线
      [[0,0], [1,0], [2,0], [3,0], [4,0]], // 上线 (1)
      [[0,1], [1,1], [2,1], [3,1], [4,1]], // 中线 (2)
      [[0,2], [1,2], [2,2], [3,2], [4,2]], // 下线 (3)
      // V形线
      [[0,0], [1,1], [2,2], [3,1], [4,0]], // V形 (4)
      [[0,2], [1,1], [2,0], [3,1], [4,2]], // 倒V形 (5)
      // 对角线
      [[0,0], [1,1], [2,2], [3,2], [4,2]], // 斜下 (6)
      [[0,2], [1,1], [2,0], [3,0], [4,0]], // 斜上 (7)
      // Z形线
      [[0,0], [1,0], [2,1], [3,2], [4,2]], // Z形 (8)
      [[0,2], [1,2], [2,1], [3,0], [4,0]]  // 倒Z形 (9)
    ];
    
    paylines.forEach((line, index) => {
      const symbols = line.map(([reel, row]) => reels[reel][row]);
      const wilds = line.map(([reel, row]) => isWild[reel][row]);
      
      if (this.isWinningLine(symbols, wilds)) {
        winningLines.push(index + 1);
      }
    });
    
    return winningLines;
  }
  
  private isWinningLine(symbols: string[], wilds: boolean[]): boolean {
    // 忽略Scatter符号，因为它们不参与线路中奖
    const validSymbols = symbols.filter(s => s !== this.SCATTER_SYMBOL);
    if (validSymbols.length < 3) return false;
    
    // 找到第一个非Wild符号作为匹配目标
    let targetSymbol = '';
    for (let i = 0; i < symbols.length; i++) {
      if (!wilds[i] && symbols[i] !== this.SCATTER_SYMBOL) {
        targetSymbol = symbols[i];
        break;
      }
    }
    
    // 如果全是Wild，则算作最高价值符号
    if (!targetSymbol) {
      return true;
    }
    
    // 从左到右检查连续匹配
    let consecutiveCount = 0;
    for (let i = 0; i < symbols.length; i++) {
      if (symbols[i] === targetSymbol || wilds[i]) {
        consecutiveCount++;
      } else {
        break;
      }
    }
    
    return consecutiveCount >= 3;
  }

  private calculateSlotMultiplier(lines: number[], reels: string[][], isWild: boolean[][], gameSettings?: any[]): number {
    if (lines.length === 0) return 0;
    
    let totalMultiplier = 0;
    const paylines = [
      [[0,0], [1,0], [2,0], [3,0], [4,0]], // 上线
      [[0,1], [1,1], [2,1], [3,1], [4,1]], // 中线
      [[0,2], [1,2], [2,2], [3,2], [4,2]], // 下线
      [[0,0], [1,1], [2,2], [3,1], [4,0]], // V形
      [[0,2], [1,1], [2,0], [3,1], [4,2]], // 倒V形
      [[0,0], [1,1], [2,2], [3,2], [4,2]], // 斜下
      [[0,2], [1,1], [2,0], [3,0], [4,0]], // 斜上
      [[0,0], [1,0], [2,1], [3,2], [4,2]], // Z形
      [[0,2], [1,2], [2,1], [3,0], [4,0]]  // 倒Z形
    ];
    
    lines.forEach(lineNum => {
      const line = paylines[lineNum - 1];
      const symbols = line.map(([reel, row]) => reels[reel][row]);
      const wilds = line.map(([reel, row]) => isWild[reel][row]);
      
      // 找到实际的符号（非Wild）
      let actualSymbol = '';
      for (let i = 0; i < symbols.length; i++) {
        if (!wilds[i] && symbols[i] !== this.SCATTER_SYMBOL) {
          actualSymbol = symbols[i];
          break;
        }
      }
      
      // 如果全是Wild，使用最高价值符号
      if (!actualSymbol) {
        // 根据游戏类型选择最高价值符号
        const gameName = this.getGameNameBySymbol(symbols);
        if (gameName === '麻将糊了') {
          actualSymbol = '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_1751818021708.png'; // 胡
        } else {
          actualSymbol = '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp'; // 财神爷
        }
      }
      
      // 计算连续匹配数
      let matchCount = 0;
      for (let i = 0; i < symbols.length; i++) {
        if (symbols[i] === actualSymbol || wilds[i]) {
          matchCount++;
        } else {
          break;
        }
      }
      
      // 使用固定赔付表
      if (matchCount >= 3) {
        const payout = this.getFixedPayout(actualSymbol, matchCount, gameSettings);
        
        // 调试：如果赔付倍数异常低，记录详情
        if (payout > 0 && payout < 1) {
          console.log('异常低赔付检测 - 符号:', {
            lineNum,
            actualSymbol,
            matchCount,
            payout,
            symbols: symbols.map(s => s.substring(s.lastIndexOf('/') + 1))
          });
        }
        
        totalMultiplier += payout;
      }
    });

    return totalMultiplier;
  }

  // 固定赔付表 - 根据符号和数量返回倍数
  private getFixedPayout(symbol: string, count: number, gameSettings?: any[]): number {
    // 默认财神老虎固定赔付表 - 使用带斜杠的路径以匹配前端
    const defaultPayouts: Record<string, Record<number, number>> = {
      // 财神爷 (最高价值)
      '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': {
        3: 50, 4: 200, 5: 500
      },
      // 财神像 (高价值)
      '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp': {
        3: 20, 4: 80, 5: 200
      },
      // 财神跳舞 (高价值)
      '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp': {
        3: 15, 4: 60, 5: 150
      },
      // 财神云朵 (中高价值)
      '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp': {
        3: 10, 4: 40, 5: 100
      },
      // 老虎 (中价值)
      '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp': {
        3: 8, 4: 30, 5: 80
      },
      // 福袋 (中价值)
      '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': {
        3: 5, 4: 20, 5: 50
      },
      // 红包书 (中低价值)
      '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': {
        3: 3, 4: 10, 5: 25
      },
      // 红包 (基础价值)
      '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': {
        3: 2, 4: 5, 5: 10
      },
      
      // 麻将糊了符号赔付表
      // 胡 (最高价值)
      '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_1751818021708.png': {
        3: 50, 4: 200, 5: 500
      },
      // 雀 (高价值)
      '/attached_assets/9337e7573ac62f5b1aa9643c754d138d7185a3fdcce3-UymJ1k_fw1200_1751819545229.jpg': {
        3: 20, 4: 80, 5: 200
      },
      // 中 (高价值)
      '/attached_assets/d2b2e16e98c029bda27ba9ec347591e57f21e25c2913a-5JHiJd_fw658webp_1751818035442.webp': {
        3: 15, 4: 60, 5: 150
      },
      // 發 (中高价值)
      '/attached_assets/39cf095b13359b0d2767494e57044683b37824322ffaf-qRUbx4_1751818015491.png': {
        3: 10, 4: 40, 5: 100
      },
      // 凤凰 (中价值)
      '/attached_assets/f7acf0b12e8503b420fb6d246d6c457e2cd8cc5d4aed3-Z3fdZx_fw658webp_1751818041340.webp': {
        3: 8, 4: 30, 5: 80
      },
      // 東 (中价值)
      '/attached_assets/7e1941d8abd008047560674a36001e26c13f45443bdc3-SaDU60_1751819504831.png': {
        3: 5, 4: 20, 5: 50
      },
      // 南 (中低价值)
      '/attached_assets/42231fd3211947e3ae87350872c4394e03fcfaf11dafb-h24t1v_1751818871648.png': {
        3: 3, 4: 10, 5: 25
      },
      // 九筒 (低价值)
      '/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_1751818015491.png': {
        3: 2, 4: 5, 5: 10
      },
      // 八万 (低价值)
      '/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp': {
        3: 2, 4: 5, 5: 10
      },
      // 二饼 (低价值)
      '/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_1751819368608.png': {
        3: 2, 4: 5, 5: 10
      }
    };
    
    // 尝试从gameSettings获取自定义赔付表
    let payoutTable = defaultPayouts;
    if (gameSettings) {
      const payoutSetting = gameSettings.find(s => s.setting === 'payoutTable');
      if (payoutSetting) {
        try {
          payoutTable = JSON.parse(payoutSetting.value);
        } catch (e) {
          console.error('Failed to parse payout table:', e);
        }
      }
    }
    
    // 特殊符号赔付
    if (symbol === this.WILD_SYMBOL) {
      return payoutTable['/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp'][count] || 0;
    }
    
    // 直接使用原始符号查找（带斜杠）
    const payouts = payoutTable[symbol];
    const payout = payouts && payouts[count] || 0;
    
    // 调试：记录找不到赔付的情况
    if (count >= 3 && payout === 0) {
      console.error('赔付表查找失败:', {
        symbol,
        count,
        symbolExists: !!payouts,
        availableCounts: payouts ? Object.keys(payouts) : [],
        availableSymbols: Object.keys(payoutTable).slice(0, 3) + '...'
      });
    }
    
    return payout;
  }
  
  private getSymbolMultiplier(symbol: string): number {
    // 保留此方法以兼容旧代码，但实际使用getFixedPayout
    return this.getFixedPayout(symbol, 3);
  }

  private getMatchCount(symbols: string[]): number {
    // Count consecutive matching symbols from left to right
    let count = 1;
    const firstSymbol = symbols[0];
    
    for (let i = 1; i < symbols.length; i++) {
      if (symbols[i] === firstSymbol) {
        count++;
      } else {
        break; // Stop at first non-matching symbol
      }
    }
    
    return count >= 3 ? count : 0;
  }

  private getFishMultiplier(fish: string): number {
    const multipliers: Record<string, number> = {
      '🐟': 2,
      '🐠': 3,
      '🐡': 5,
      '🦈': 10,
      '🐙': 8,
      '🦀': 6,
      '🐳': 20,
      '🐬': 15
    };
    return multipliers[fish] || 1;
  }
}

export const gameService = new GameService();
