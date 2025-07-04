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

    // Apply target RTP as a scaling factor
    const rtpFactor = targetRtp / 100;
    let adjustedWinAmount = winAmount;

    // Add some variance while maintaining overall RTP
    const variance = 0.8 + (Math.random() * 0.4); // 0.8 to 1.2 variance
    adjustedWinAmount *= variance;

    // Bonus chance for high-value wins
    if (winAmount >= betAmount * 10 && Math.random() < 0.03) { // 3% chance for jackpot bonus
      adjustedWinAmount *= (2 + Math.random() * 3); // 2x to 5x multiplier
    }

    // Apply RTP scaling
    adjustedWinAmount *= rtpFactor;

    return Math.max(0, adjustedWinAmount);

    return winAmount;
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
