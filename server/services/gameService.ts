import { Game } from "@shared/schema";

export interface SlotResult {
  reels: string[][];
  lines: number[];
  multiplier: number;
  isBonus: boolean;
}

export interface FishingResult {
  fishCaught: string[];
  multipliers: number[];
  totalMultiplier: number;
}

class GameService {
  // 游戏主题符号映射
  private gameSymbols: Record<string, string[]> = {
    '财神老虎': ['💰', '🧧', '🎊', '🐉', '🏮', '💎', '🔔', '🎆'],
    '龙之宝藏': ['🐲', '⚔️', '🛡️', '👑', '💍', '🗡️', '🏰', '🔥'],
    '甜蜜糖果': ['🍭', '🍬', '🧁', '🍰', '🍩', '🍪', '🍫', '🎂'],
    '黄金凤凰': ['🦅', '🔥', '☀️', '⭐', '💫', '✨', '🌟', '💥'],
    '熊猫财富': ['🐼', '🎋', '🍃', '🌿', '🥢', '🍱', '🍵', '🎎'],
    '埃及法老': ['🏺', '🐪', '🏜️', '🔱', '👁️', '⚱️', '📜', '🗿'],
    'default': ['🍎', '🍊', '🍋', '🍇', '🍒', '🔔', '💎', '7️⃣']
  };
  private fishTypes = ['🐟', '🐠', '🐡', '🦈', '🐙', '🦀', '🐳', '🐬'];

  async playSlotGame(game: Game, betAmount: number): Promise<SlotResult> {
    // 获取游戏专属符号
    const gameSymbols = this.gameSymbols[game.name] || this.gameSymbols['default'];
    
    // Generate 5 reels with 3 symbols each
    const reels: string[][] = [];
    for (let i = 0; i < 5; i++) {
      const reel: string[] = [];
      for (let j = 0; j < 3; j++) {
        reel.push(gameSymbols[Math.floor(Math.random() * gameSymbols.length)]);
      }
      reels.push(reel);
    }

    // Check for winning lines (improved logic)
    const lines: number[] = [];
    
    // Check horizontal lines for actual matches
    for (let row = 0; row < 3; row++) {
      const lineSymbols = reels.map(reel => reel[row]);
      if (this.isWinningLine(lineSymbols)) {
        lines.push(row + 1);
      }
    }

    const multiplier = this.calculateSlotMultiplier(lines, reels);
    const isBonus = lines.length >= 3;

    return {
      reels,
      lines,
      multiplier,
      isBonus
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

  private isWinningLine(symbols: string[]): boolean {
    // Check for at least 3 consecutive matching symbols from left to right
    let consecutiveCount = 1;
    const firstSymbol = symbols[0];
    
    for (let i = 1; i < symbols.length; i++) {
      if (symbols[i] === firstSymbol) {
        consecutiveCount++;
      } else {
        break; // Stop at first non-matching symbol
      }
    }
    
    return consecutiveCount >= 3;
  }

  private calculateSlotMultiplier(lines: number[], reels: string[][]): number {
    if (lines.length === 0) return 0;
    
    let multiplier = 0;
    lines.forEach(line => {
      const lineIndex = line - 1;
      const symbols = reels.map(reel => reel[lineIndex]);
      multiplier += this.getSymbolMultiplier(symbols[0]) * this.getMatchCount(symbols);
    });

    return multiplier;
  }

  private getSymbolMultiplier(symbol: string): number {
    const multipliers: Record<string, number> = {
      '🍎': 2,
      '🍊': 3,
      '🍋': 4,
      '🍇': 5,
      '🍒': 8,
      '🔔': 10,
      '💎': 25,
      '7️⃣': 50
    };
    return multipliers[symbol] || 1;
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
