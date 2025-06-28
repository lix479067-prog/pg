export interface GameConfig {
  rtp: number;
  minBet: number;
  maxBet: number;
  volatility: 'low' | 'medium' | 'high';
}

export interface SlotConfig extends GameConfig {
  reels: number;
  rows: number;
  paylines: number;
  symbols: string[];
}

export interface FishingConfig extends GameConfig {
  fishTypes: Array<{
    symbol: string;
    value: number;
    rarity: number;
  }>;
  maxFish: number;
}

export class GameEngine {
  private static instance: GameEngine;

  static getInstance(): GameEngine {
    if (!GameEngine.instance) {
      GameEngine.instance = new GameEngine();
    }
    return GameEngine.instance;
  }

  generateSlotResult(config: SlotConfig): {
    reels: string[][];
    winningLines: number[];
    multiplier: number;
  } {
    const reels: string[][] = [];
    
    // Generate random reels
    for (let i = 0; i < config.reels; i++) {
      const reel: string[] = [];
      for (let j = 0; j < config.rows; j++) {
        reel.push(config.symbols[Math.floor(Math.random() * config.symbols.length)]);
      }
      reels.push(reel);
    }

    // Check for winning lines
    const winningLines: number[] = [];
    let multiplier = 0;

    // Simple line checking (horizontal lines)
    for (let row = 0; row < config.rows; row++) {
      const line = reels.map(reel => reel[row]);
      if (this.isWinningLine(line)) {
        winningLines.push(row);
        multiplier += this.calculateLineMultiplier(line, config.symbols);
      }
    }

    return { reels, winningLines, multiplier };
  }

  generateFishingResult(config: FishingConfig, targetFish?: string): {
    fishCaught: string[];
    totalMultiplier: number;
  } {
    const fishCaught: string[] = [];
    let totalMultiplier = 0;

    // Simulate fishing based on config
    const numAttempts = Math.floor(Math.random() * 5) + 1;
    
    for (let i = 0; i < numAttempts; i++) {
      const fishType = this.selectRandomFish(config.fishTypes);
      if (fishType && Math.random() < fishType.rarity) {
        fishCaught.push(fishType.symbol);
        totalMultiplier += fishType.value;
      }
    }

    // Bonus for targeting specific fish
    if (targetFish && fishCaught.includes(targetFish)) {
      totalMultiplier *= 1.5; // 50% bonus
    }

    return { fishCaught, totalMultiplier };
  }

  private isWinningLine(symbols: string[]): boolean {
    // At least 3 consecutive matching symbols
    for (let i = 0; i <= symbols.length - 3; i++) {
      if (symbols[i] === symbols[i + 1] && symbols[i + 1] === symbols[i + 2]) {
        return true;
      }
    }
    return false;
  }

  private calculateLineMultiplier(symbols: string[], allSymbols: string[]): number {
    const symbolValues: Record<string, number> = {
      '🍎': 2, '🍊': 3, '🍋': 4, '🍇': 5,
      '🍒': 8, '🔔': 10, '💎': 25, '7️⃣': 50
    };

    const firstSymbol = symbols[0];
    const consecutiveCount = this.getConsecutiveCount(symbols);
    
    if (consecutiveCount >= 3) {
      const baseValue = symbolValues[firstSymbol] || 1;
      return baseValue * consecutiveCount;
    }
    
    return 0;
  }

  private getConsecutiveCount(symbols: string[]): number {
    let count = 1;
    for (let i = 1; i < symbols.length; i++) {
      if (symbols[i] === symbols[0]) {
        count++;
      } else {
        break;
      }
    }
    return count;
  }

  private selectRandomFish(fishTypes: Array<{ symbol: string; value: number; rarity: number }>) {
    const totalWeight = fishTypes.reduce((sum, fish) => sum + fish.rarity, 0);
    let random = Math.random() * totalWeight;
    
    for (const fish of fishTypes) {
      random -= fish.rarity;
      if (random <= 0) {
        return fish;
      }
    }
    
    return fishTypes[0]; // fallback
  }

  calculateRTP(wins: number[], bets: number[]): number {
    if (bets.length === 0) return 0;
    
    const totalWins = wins.reduce((sum, win) => sum + win, 0);
    const totalBets = bets.reduce((sum, bet) => sum + bet, 0);
    
    return (totalWins / totalBets) * 100;
  }

  applyVolatility(baseWin: number, volatility: 'low' | 'medium' | 'high'): number {
    const volatilityMultipliers = {
      low: { min: 0.8, max: 1.2 },
      medium: { min: 0.5, max: 2.0 },
      high: { min: 0.1, max: 5.0 }
    };

    const { min, max } = volatilityMultipliers[volatility];
    const multiplier = Math.random() * (max - min) + min;
    
    return baseWin * multiplier;
  }
}
