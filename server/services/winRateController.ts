import { Game } from "@shared/schema";
import { SlotResult, FishingResult } from "./gameService";

class WinRateController {
  private userWinRates = new Map<number, number>(); // Track user win rates
  private houseEdgeTarget = 5; // 5% house edge target

  calculateWinAmount(game: Game, betAmount: number, result: SlotResult | FishingResult): number {
    const gameRtp = parseFloat(game.rtp) / 100;
    let baseWinAmount = 0;

    if ('reels' in result) {
      // Slot game
      baseWinAmount = betAmount * result.multiplier;
      
      // 调试异常低赔付
      if (result.multiplier > 0 && result.multiplier < 1) {
        console.log('警告：检测到异常低倍数', {
          multiplier: result.multiplier,
          lines: result.lines,
          betAmount,
          baseWinAmount
        });
      }
    } else {
      // Fishing game
      baseWinAmount = betAmount * result.totalMultiplier;
    }

    // Apply RTP adjustment
    const adjustedWinAmount = this.applyRtpControl(baseWinAmount, gameRtp, betAmount);
    
    return Math.max(0, adjustedWinAmount);
  }

  private applyRtpControl(winAmount: number, targetRtp: number, betAmount: number): number {
    if (winAmount === 0) {
      // No wins on this spin
      return 0;
    }

    // 直接返回原始赔付金额，不做额外的RTP控制
    // RTP应该通过符号出现概率来控制，而不是减少赔付金额
    let adjustedWinAmount = winAmount;

    // 保留大奖加成机制
    if (winAmount >= betAmount * 50 && Math.random() < 0.05) { // 5% chance for big win bonus
      adjustedWinAmount *= (1.5 + Math.random() * 0.5); // 1.5x to 2x multiplier
    }

    // 确保最小赔付不低于投注额的50%（如果有中奖）
    if (adjustedWinAmount > 0 && adjustedWinAmount < betAmount * 0.5) {
      adjustedWinAmount = betAmount * 0.5;
    }

    return Math.max(0, adjustedWinAmount);
  }

  getGameRtp(gameId: number): number {
    // In production, this would be configurable per game
    return 96.5; // Default RTP
  }

  setGameRtp(gameId: number, rtp: number): void {
    // Store RTP settings - in production this would go to database
    console.log(`Setting RTP for game ${gameId} to ${rtp}%`);
  }

  getUserStats(userId: number): { totalBets: number; totalWins: number; winRate: number } {
    // In production, calculate from game history
    return {
      totalBets: 0,
      totalWins: 0,
      winRate: 0
    };
  }

  // Anti-cheat: detect suspicious patterns
  validateGameResult(userId: number, betAmount: number, winAmount: number): boolean {
    // Simple validation - in production would be more sophisticated
    const maxWinMultiplier = 1000; // Max 1000x win
    if (winAmount > betAmount * maxWinMultiplier) {
      console.warn(`Suspicious win detected for user ${userId}: ${winAmount} on bet ${betAmount}`);
      return false;
    }
    return true;
  }
}

export const winRateController = new WinRateController();
