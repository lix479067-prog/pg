// 游戏主题配置系统
export interface GameTheme {
  name: string;
  symbols: string[];
  background: {
    primary: string;
    secondary: string;
    accent: string;
  };
  reelBackground: string;
  frameStyle: {
    border: string;
    shadow: string;
    glow: string;
  };
  symbolStyle: {
    size: number;
    shadowColor: string;
    glowColor: string;
  };
}

export const gameThemes: Record<string, GameTheme> = {
  // 财神主题
  '财神老虎': {
    name: '财神老虎',
    symbols: [
      // 按价值等级排序 - 最高价值符号
      '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp',  // 财神爷 (最高价值)
      '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_1751595121286.png',  // 财神像 (高价值)
      '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_1751595121287.png',  // 财神跳舞 (高价值)
      '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_1751595121287.png',  // 财神云朵 (中高价值)
      '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_1751595110106.png',  // 老虎 (中价值)
      '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp',  // 福袋 (中价值)
      '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp',  // 红包书 (中低价值)
      '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp'   // 红包 (基础价值)
    ],
    background: {
      primary: 'url(/attached_assets/d61ab49ee3f513ce04a70696e1b465255a71f50858630-t474n3_fw658webp_1751626383562.webp)',
      secondary: 'linear-gradient(135deg, rgba(0,0,0,0.7) 0%, rgba(139,0,0,0.5) 50%, rgba(0,0,0,0.8) 100%)',
      accent: '#FFD700'
    },
    reelBackground: 'linear-gradient(135deg, #1a1a1a 0%, #2d1b2d 50%, #000000 100%)',
    frameStyle: {
      border: '8px solid #FFD700',
      shadow: '0 0 50px rgba(255, 215, 0, 0.9)',
      glow: '0 0 80px #FFD700, inset 0 0 40px rgba(255, 215, 0, 0.4), 0 0 120px rgba(255, 140, 0, 0.6)'
    },
    symbolStyle: {
      size: 48,
      shadowColor: '#8B0000',
      glowColor: '#FFD700'
    }
  },

  // 麻将糊了主题
  '麻将糊了': {
    name: '麻将糊了',
    symbols: [
      // 高价值符号
      '/attached_assets/144d4cad0de3c24599a2f5e69f9a54c27321dae5294c8-3Npn0a_optimized.webp', // 胡 - 最高价值（优化后）
      '/attached_assets/9337e7573ac62f5b1aa9643c754d138d7185a3fdcce3-UymJ1k_fw1200_1751819545229.jpg', // 雀
      '/attached_assets/d2b2e16e98c029bda27ba9ec347591e57f21e25c2913a-5JHiJd_fw658webp_1751818035442.webp', // 中
      '/attached_assets/39cf095b13359b0d2767494e57044683b37824322ffaf-qRUbx4_optimized.webp', // 發（优化后）
      // 中等价值符号
      '/attached_assets/f7acf0b12e8503b420fb6d246d6c457e2cd8cc5d4aed3-Z3fdZx_fw658webp_1751818041340.webp', // 凤凰
      '/attached_assets/7e1941d8abd008047560674a36001e26c13f45443bdc3-SaDU60_optimized.webp', // 東（优化后）
      '/attached_assets/42231fd3211947e3ae87350872c4394e03fcfaf11dafb-h24t1v_optimized.webp', // 蜀（优化后）
      // 低价值符号
      '/attached_assets/33bd79f896d5aa764b88fa033974645e453c777c698e6-X13dEk_optimized.webp', // 九筒（优化后）
      '/attached_assets/75c801ec622307889f9deab6a933acbd64522a8a287ae-gjiZCN_fw658webp_1751819354891.webp', // 八万
      '/attached_assets/c0a1a8fc3129664a283ee2578fb728efd4c9f87e6928-IsbjJM_optimized.webp' // 二饼（优化后）
    ],
    background: {
      primary: 'linear-gradient(135deg, #B8860B 0%, #FFD700 50%, #FFA500 100%)',
      secondary: 'linear-gradient(45deg, #000000 0%, #B8860B 100%)',
      accent: '#FFD700'
    },
    reelBackground: 'linear-gradient(135deg, #000000 0%, #2F2F4F 100%)',
    frameStyle: {
      border: '6px solid #FFD700',
      shadow: '0 0 40px rgba(255, 215, 0, 0.8)',
      glow: '0 0 60px #FFD700, inset 0 0 30px rgba(255, 215, 0, 0.3)'
    },
    symbolStyle: {
      size: 46,
      shadowColor: '#B8860B',
      glowColor: '#FFD700'
    }
  },

  // 甜蜜糖果主题
  '甜蜜糖果': {
    name: '甜蜜糖果',
    symbols: ['🍭', '🍬', '🧁', '🍰', '🍩', '🍪', '🍫', '🎂'],
    background: {
      primary: 'linear-gradient(135deg, #FF69B4 0%, #FFB6C1 50%, #FFC0CB 100%)',
      secondary: 'linear-gradient(45deg, #FFE4E1 0%, #FF69B4 100%)',
      accent: '#FF69B4'
    },
    reelBackground: 'linear-gradient(135deg, #FFF0F5 0%, #FFE4E1 100%)',
    frameStyle: {
      border: '6px solid #FF69B4',
      shadow: '0 0 40px rgba(255, 105, 180, 0.8)',
      glow: '0 0 60px #FF69B4, inset 0 0 30px rgba(255, 105, 180, 0.3)'
    },
    symbolStyle: {
      size: 44,
      shadowColor: '#C71585',
      glowColor: '#FF69B4'
    }
  },

  // 黄金凤凰主题
  '黄金凤凰': {
    name: '黄金凤凰',
    symbols: ['🦅', '🔥', '☀️', '⭐', '💫', '✨', '🌟', '💥'],
    background: {
      primary: 'linear-gradient(135deg, #FF4500 0%, #FFD700 50%, #FFA500 100%)',
      secondary: 'linear-gradient(45deg, #8B0000 0%, #FF4500 100%)',
      accent: '#FF4500'
    },
    reelBackground: 'linear-gradient(135deg, #000000 0%, #8B0000 100%)',
    frameStyle: {
      border: '6px solid #FF4500',
      shadow: '0 0 40px rgba(255, 69, 0, 0.8)',
      glow: '0 0 60px #FF4500, inset 0 0 30px rgba(255, 69, 0, 0.3)'
    },
    symbolStyle: {
      size: 50,
      shadowColor: '#8B0000',
      glowColor: '#FF4500'
    }
  },

  // 熊猫财富主题
  '熊猫财富': {
    name: '熊猫财富',
    symbols: ['🐼', '🎋', '🍃', '🌿', '🥢', '🍱', '🍵', '🎎'],
    background: {
      primary: 'linear-gradient(135deg, #228B22 0%, #32CD32 50%, #90EE90 100%)',
      secondary: 'linear-gradient(45deg, #000000 0%, #228B22 100%)',
      accent: '#32CD32'
    },
    reelBackground: 'linear-gradient(135deg, #F5F5DC 0%, #FFFACD 100%)',
    frameStyle: {
      border: '6px solid #32CD32',
      shadow: '0 0 40px rgba(50, 205, 50, 0.8)',
      glow: '0 0 60px #32CD32, inset 0 0 30px rgba(50, 205, 50, 0.3)'
    },
    symbolStyle: {
      size: 46,
      shadowColor: '#006400',
      glowColor: '#32CD32'
    }
  },

  // 埃及法老主题
  '埃及法老': {
    name: '埃及法老',
    symbols: ['🏺', '🐪', '🏜️', '🔱', '👁️', '⚱️', '📜', '🗿'],
    background: {
      primary: 'linear-gradient(135deg, #DAA520 0%, #B8860B 50%, #8B4513 100%)',
      secondary: 'linear-gradient(45deg, #2F4F4F 0%, #696969 100%)',
      accent: '#DAA520'
    },
    reelBackground: 'linear-gradient(135deg, #F4A460 0%, #DEB887 100%)',
    frameStyle: {
      border: '6px solid #DAA520',
      shadow: '0 0 40px rgba(218, 165, 32, 0.8)',
      glow: '0 0 60px #DAA520, inset 0 0 30px rgba(218, 165, 32, 0.3)'
    },
    symbolStyle: {
      size: 44,
      shadowColor: '#8B4513',
      glowColor: '#DAA520'
    }
  },

  // 默认主题（经典水果机）
  'default': {
    name: '经典水果',
    symbols: ['🍎', '🍊', '🍋', '🍇', '🍒', '🔔', '💎', '7️⃣'],
    background: {
      primary: 'linear-gradient(135deg, #FF6B6B 0%, #4ECDC4 50%, #45B7D1 100%)',
      secondary: 'linear-gradient(45deg, #2C3E50 0%, #3498DB 100%)',
      accent: '#3498DB'
    },
    reelBackground: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    frameStyle: {
      border: '6px solid #3498DB',
      shadow: '0 0 40px rgba(52, 152, 219, 0.8)',
      glow: '0 0 60px #3498DB, inset 0 0 30px rgba(52, 152, 219, 0.3)'
    },
    symbolStyle: {
      size: 42,
      shadowColor: '#2C3E50',
      glowColor: '#3498DB'
    }
  }
};

// 获取游戏主题
export function getGameTheme(gameName: string): GameTheme {
  return gameThemes[gameName] || gameThemes['default'];
}

// 获取游戏符号
export function getGameSymbols(gameName: string): string[] {
  const theme = getGameTheme(gameName);
  return theme.symbols;
}

// 获取随机符号
export function getRandomSymbol(gameName: string): string {
  const symbols = getGameSymbols(gameName);
  return symbols[Math.floor(Math.random() * symbols.length)];
}