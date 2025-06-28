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
    // Apply randomness while maintaining target RTP
    const randomFactor = 0.8 + (Math.random() * 0.4); // 0.8 to 1.2
    const rtpAdjustment = targetRtp * randomFactor;
    
    // For demo purposes, occasionally give bonus wins
    if (Math.random() < 0.05) { // 5% chance for bonus
      return winAmount * (1 + Math.random() * 2); // Up to 3x multiplier
    }

    // Normal RTP calculation
    if (winAmount > 0) {
      return winAmount * rtpAdjustment;
    }

    // Small consolation wins to maintain engagement
    if (Math.random() < 0.1) { // 10% chance for small win even on loss
      return betAmount * 0.5 * Math.random();
    }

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
