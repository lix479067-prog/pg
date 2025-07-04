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
    symbols: ['💰', '🧧', '🎊', '🐉', '🏮', '💎', '🔔', '🎆'],
    background: {
      primary: 'linear-gradient(135deg, #D4AF37 0%, #FFD700 50%, #FFA500 100%)',
      secondary: 'linear-gradient(45deg, #8B0000 0%, #DC143C 100%)',
      accent: '#FFD700'
    },
    reelBackground: 'linear-gradient(135deg, #000000 0%, #8B0000 100%)',
    frameStyle: {
      border: '6px solid #FFD700',
      shadow: '0 0 40px rgba(255, 215, 0, 0.8)',
      glow: '0 0 60px #FFD700, inset 0 0 30px rgba(255, 215, 0, 0.3)'
    },
    symbolStyle: {
      size: 48,
      shadowColor: '#8B0000',
      glowColor: '#FFD700'
    }
  },

  // 龙之宝藏主题
  '龙之宝藏': {
    name: '龙之宝藏',
    symbols: ['🐲', '⚔️', '🛡️', '👑', '💍', '🗡️', '🏰', '🔥'],
    background: {
      primary: 'linear-gradient(135deg, #4B0082 0%, #8B008B 50%, #DC143C 100%)',
      secondary: 'linear-gradient(45deg, #000000 0%, #4B0082 100%)',
      accent: '#8B008B'
    },
    reelBackground: 'linear-gradient(135deg, #000000 0%, #2F2F4F 100%)',
    frameStyle: {
      border: '6px solid #8B008B',
      shadow: '0 0 40px rgba(139, 0, 139, 0.8)',
      glow: '0 0 60px #8B008B, inset 0 0 30px rgba(139, 0, 139, 0.3)'
    },
    symbolStyle: {
      size: 46,
      shadowColor: '#4B0082',
      glowColor: '#8B008B'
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