import {
  users,
  games,
  gameRounds,
  userSessions,
  gameSettings,
  rechargeRecords,
  creditHistory,
  type User,
  type InsertUser,
  type Game,
  type InsertGame,
  type GameRound,
  type InsertGameRound,
  type UserSession,
  type GameSetting,
  type RechargeRecord,
  type CreditHistory,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(userId: number, newBalance: string): Promise<void>;

  // Game operations
  getAllGames(): Promise<Game[]>;
  getGamesByCategory(category: string): Promise<Game[]>;
  getGame(id: number): Promise<Game | undefined>;
  createGame(game: InsertGame): Promise<Game>;

  // Game round operations
  createGameRound(round: InsertGameRound & { userId: number; result?: string; winAmount?: string }): Promise<GameRound>;
  getUserGameRounds(userId: number, limit?: number): Promise<GameRound[]>;

  // Session operations
  createSession(userId: number, token: string, expiresAt: Date): Promise<UserSession>;
  getSession(token: string): Promise<UserSession | undefined>;
  deleteSession(token: string): Promise<void>;

  // Game settings
  getGameSettings(gameId: number): Promise<GameSetting[]>;
  setGameSetting(gameId: number, setting: string, value: string): Promise<void>;

  // Recharge operations
  createRechargeRecord(record: {
    userId: number;
    amount: string;
    paymentMethod?: string;
    transactionId?: string;
  }): Promise<RechargeRecord>;
  getUserRechargeRecords(userId: number): Promise<RechargeRecord[]>;
  getUserRechargeRecordsByDateRange(userId: number, startDate: Date, endDate: Date): Promise<RechargeRecord[]>;
  getTotalRecharge(userId: number): Promise<string>;
  getTodayRecharge(userId: number): Promise<string>;

  // Credit history operations
  createCreditHistory(record: {
    userId: number;
    amount: string;
    type: string;
    description?: string;
    balanceBefore: string;
    balanceAfter: string;
    relatedId?: number;
  }): Promise<CreditHistory>;
  getUserCreditHistory(userId: number, limit?: number): Promise<CreditHistory[]>;

  // Report operations
  getUserDailyStats(userId: number, date: Date): Promise<{
    totalBets: number;
    totalWins: number;
    winRate: number;
    netProfit: string;
  }>;
  getAllUsersReport(date?: Date, username?: string): Promise<Array<{
    user: User;
    dailyStats: {
      totalBets: number;
      totalWins: number;
      winRate: number;
      netProfit: string;
    };
    recentCredits: string;
    totalRecharge: string;
    recentRecharge: string;
    todayRecharge: string;
  }>>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserBalance(userId: number, newBalance: string): Promise<void> {
    await db
      .update(users)
      .set({ balance: newBalance })
      .where(eq(users.id, userId));
  }

  async getAllGames(): Promise<Game[]> {
    return await db.select().from(games).where(eq(games.isActive, true));
  }

  async getGamesByCategory(category: string): Promise<Game[]> {
    return await db
      .select()
      .from(games)
      .where(and(eq(games.category, category), eq(games.isActive, true)));
  }

  async getGame(id: number): Promise<Game | undefined> {
    const [game] = await db.select().from(games).where(eq(games.id, id));
    return game || undefined;
  }

  async createGame(gameData: InsertGame): Promise<Game> {
    const [game] = await db
      .insert(games)
      .values(gameData)
      .returning();
    return game;
  }

  async createGameRound(roundData: InsertGameRound & { userId: number; result?: string; winAmount?: string }): Promise<GameRound> {
    const [round] = await db
      .insert(gameRounds)
      .values({
        userId: roundData.userId,
        gameId: roundData.gameId,
        betAmount: roundData.betAmount,
        winAmount: roundData.winAmount || "0.00",
        result: roundData.result,
      })
      .returning();
    return round;
  }

  async getUserGameRounds(userId: number, limit = 10): Promise<GameRound[]> {
    return await db
      .select()
      .from(gameRounds)
      .where(eq(gameRounds.userId, userId))
      .orderBy(gameRounds.timestamp)
      .limit(limit);
  }

  async createSession(userId: number, token: string, expiresAt: Date): Promise<UserSession> {
    const [session] = await db
      .insert(userSessions)
      .values({
        userId,
        token,
        expiresAt,
      })
      .returning();
    return session;
  }

  async getSession(token: string): Promise<UserSession | undefined> {
    const [session] = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.token, token));
    
    if (session && session.expiresAt > new Date()) {
      return session;
    }
    
    if (session) {
      await this.deleteSession(token);
    }
    
    return undefined;
  }

  async deleteSession(token: string): Promise<void> {
    await db.delete(userSessions).where(eq(userSessions.token, token));
  }

  async getGameSettings(gameId: number): Promise<GameSetting[]> {
    return await db
      .select()
      .from(gameSettings)
      .where(eq(gameSettings.gameId, gameId));
  }

  async setGameSetting(gameId: number, setting: string, value: string): Promise<void> {
    const [existing] = await db
      .select()
      .from(gameSettings)
      .where(and(eq(gameSettings.gameId, gameId), eq(gameSettings.setting, setting)));

    if (existing) {
      await db
        .update(gameSettings)
        .set({ value })
        .where(eq(gameSettings.id, existing.id));
    } else {
      await db
        .insert(gameSettings)
        .values({ gameId, setting, value });
    }
  }

  // Initialize default games for new database
  async initializeDefaultGames(): Promise<void> {
    const existingGames = await this.getAllGames();
    if (existingGames.length > 0) return; // Already initialized

    const defaultGames: InsertGame[] = [
      {
        name: "财神老虎",
        type: "slot",
        category: "pg",
        rtp: "96.80",
        minBet: "1.00",
        maxBet: "100.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "麻将糊了",
        type: "slot",
        category: "pg",
        rtp: "97.20",
        minBet: "1.00",
        maxBet: "200.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "甜蜜糖果",
        type: "slot", 
        category: "pg",
        rtp: "96.50",
        minBet: "0.50",
        maxBet: "50.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "黄金凤凰",
        type: "slot",
        category: "pg", 
        rtp: "98.10",
        minBet: "2.00",
        maxBet: "500.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "熊猫财富",
        type: "slot",
        category: "pg",
        rtp: "97.80",
        minBet: "1.00",
        maxBet: "300.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "埃及法老",
        type: "slot",
        category: "pg",
        rtp: "96.90",
        minBet: "1.00",
        maxBet: "150.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1539650116574-75c0c6d5d015?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "海洋之王",
        type: "fishing",
        category: "wg",
        rtp: "96.00",
        minBet: "1.00",
        maxBet: "100.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "深海狩猎",
        type: "fishing",
        category: "wg",
        rtp: "95.80",
        minBet: "2.00",
        maxBet: "200.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1559827260-dc66d52bef19?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "雷电风暴",
        type: "slot",
        category: "ag",
        rtp: "97.50",
        minBet: "1.00",
        maxBet: "150.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      }
    ];

    for (const gameData of defaultGames) {
      const game = await this.createGame(gameData);
      
      // 为财神老虎初始化符号权重和特殊符号概率
      if (game.name === "财神老虎") {
        // 初始化符号权重（总和必须为100）
        const symbolWeights = {
          '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': 5,  // 财神爷
          '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp': 8,            // 财神像
          '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp': 10,           // 财神跳舞
          '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp': 12,           // 财神云朵
          '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp': 15,           // 老虎
          '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': 15, // 福袋
          '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': 20, // 红包书
          '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': 15  // 红包
        };
        
        await this.setGameSetting(game.id, 'symbolWeights', JSON.stringify(symbolWeights));
        await this.setGameSetting(game.id, 'wildProbability', '3');     // 默认3% Wild概率
        await this.setGameSetting(game.id, 'scatterProbability', '2');  // 默认2% Scatter概率
        await this.setGameSetting(game.id, 'rtp', game.rtp);           // 保存初始RTP到设置中
        
        // 初始化赔付表（符号倍数）
        const payoutTable = {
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
          }
        };
        
        await this.setGameSetting(game.id, 'payoutTable', JSON.stringify(payoutTable));
      }
    }
  }

  // Recharge operations
  async createRechargeRecord(record: {
    userId: number;
    amount: string;
    paymentMethod?: string;
    transactionId?: string;
  }): Promise<RechargeRecord> {
    const [recharge] = await db
      .insert(rechargeRecords)
      .values({
        ...record,
        status: "success",
        completedAt: new Date(),
      })
      .returning();
    
    // 同时创建积分历史记录
    const user = await this.getUser(record.userId);
    if (user) {
      const balanceBefore = user.balance;
      const balanceAfter = (parseFloat(balanceBefore) + parseFloat(record.amount)).toFixed(2);
      
      await this.createCreditHistory({
        userId: record.userId,
        amount: record.amount,
        type: "recharge",
        description: `充值 ${record.amount} 元`,
        balanceBefore,
        balanceAfter,
        relatedId: recharge.id,
      });
      
      await this.updateUserBalance(record.userId, balanceAfter);
    }
    
    return recharge;
  }

  async getUserRechargeRecords(userId: number): Promise<RechargeRecord[]> {
    return await db
      .select()
      .from(rechargeRecords)
      .where(eq(rechargeRecords.userId, userId))
      .orderBy(desc(rechargeRecords.createdAt));
  }

  async getTotalRecharge(userId: number): Promise<string> {
    const result = await db
      .select({
        total: sql<string>`COALESCE(SUM(${rechargeRecords.amount}), 0)`,
      })
      .from(rechargeRecords)
      .where(and(
        eq(rechargeRecords.userId, userId),
        eq(rechargeRecords.status, "success")
      ));
    
    return result[0]?.total || "0.00";
  }

  async getUserRechargeRecordsByDateRange(userId: number, startDate: Date, endDate: Date): Promise<RechargeRecord[]> {
    return await db
      .select()
      .from(rechargeRecords)
      .where(and(
        eq(rechargeRecords.userId, userId),
        eq(rechargeRecords.status, "success"),
        gte(rechargeRecords.createdAt, startDate),
        lte(rechargeRecords.createdAt, endDate)
      ))
      .orderBy(desc(rechargeRecords.createdAt));
  }

  async getTodayRecharge(userId: number): Promise<string> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const result = await db
      .select({
        total: sql<string>`COALESCE(SUM(${rechargeRecords.amount}), 0)`,
      })
      .from(rechargeRecords)
      .where(and(
        eq(rechargeRecords.userId, userId),
        eq(rechargeRecords.status, "success"),
        gte(rechargeRecords.createdAt, today),
        lte(rechargeRecords.createdAt, tomorrow)
      ));
    
    return result[0]?.total || "0.00";
  }

  // Credit history operations
  async createCreditHistory(record: {
    userId: number;
    amount: string;
    type: string;
    description?: string;
    balanceBefore: string;
    balanceAfter: string;
    relatedId?: number;
  }): Promise<CreditHistory> {
    const [credit] = await db
      .insert(creditHistory)
      .values(record)
      .returning();
    return credit;
  }

  async getUserCreditHistory(userId: number, limit = 50): Promise<CreditHistory[]> {
    return await db
      .select()
      .from(creditHistory)
      .where(eq(creditHistory.userId, userId))
      .orderBy(desc(creditHistory.createdAt))
      .limit(limit);
  }

  // Report operations
  async getUserDailyStats(userId: number, date: Date): Promise<{
    totalBets: number;
    totalWins: number;
    winRate: number;
    netProfit: string;
  }> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const rounds = await db
      .select()
      .from(gameRounds)
      .where(and(
        eq(gameRounds.userId, userId),
        gte(gameRounds.timestamp, startOfDay),
        lte(gameRounds.timestamp, endOfDay)
      ));

    const totalBets = rounds.length;
    const totalWins = rounds.filter(r => parseFloat(r.winAmount || "0") > 0).length;
    const winRate = totalBets > 0 ? (totalWins / totalBets) * 100 : 0;
    
    const totalBetAmount = rounds.reduce((sum, r) => sum + parseFloat(r.betAmount), 0);
    const totalWinAmount = rounds.reduce((sum, r) => sum + parseFloat(r.winAmount || "0"), 0);
    const netProfit = (totalWinAmount - totalBetAmount).toFixed(2);

    return {
      totalBets,
      totalWins,
      winRate: Math.round(winRate * 100) / 100,
      netProfit,
    };
  }

  async getAllUsersReport(date?: Date, username?: string): Promise<Array<{
    user: User;
    dailyStats: {
      totalBets: number;
      totalWins: number;
      winRate: number;
      netProfit: string;
    };
    recentCredits: string;
    totalRecharge: string;
    recentRecharge: string;
    todayRecharge: string;
  }>> {
    const targetDate = date || new Date();
    let allUsers = await db.select().from(users);
    
    // Filter by username if provided
    if (username) {
      allUsers = allUsers.filter(user => 
        user.username.toLowerCase().includes(username.toLowerCase())
      );
    }
    
    const reports = [];

    for (const user of allUsers) {
      const dailyStats = await this.getUserDailyStats(user.id, targetDate);
      
      // 获取最近充值（7天内）
      const sevenDaysAgo = new Date(targetDate);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const recentRecharges = await db
        .select({
          total: sql<string>`COALESCE(SUM(${rechargeRecords.amount}), 0)`,
        })
        .from(rechargeRecords)
        .where(and(
          eq(rechargeRecords.userId, user.id),
          eq(rechargeRecords.status, "success"),
          gte(rechargeRecords.createdAt, sevenDaysAgo)
        ));
      
      // 获取最近积分变动（7天内）
      const recentCreditsData = await db
        .select({
          total: sql<string>`COALESCE(SUM(${creditHistory.amount}), 0)`,
        })
        .from(creditHistory)
        .where(and(
          eq(creditHistory.userId, user.id),
          gte(creditHistory.createdAt, sevenDaysAgo),
          sql`${creditHistory.amount} > 0`
        ));

      const totalRecharge = await this.getTotalRecharge(user.id);
      const todayRecharge = await this.getTodayRecharge(user.id);
      
      reports.push({
        user,
        dailyStats,
        recentCredits: recentCreditsData[0]?.total || "0.00",
        totalRecharge,
        recentRecharge: recentRecharges[0]?.total || "0.00",
        todayRecharge,
      });
    }

    return reports;
  }
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private games: Map<number, Game>;
  private gameRounds: Map<number, GameRound>;
  private userSessions: Map<string, UserSession>;
  private gameSettings: Map<string, GameSetting>;
  private currentUserId: number;
  private currentGameId: number;
  private currentRoundId: number;
  private currentSessionId: number;
  private currentSettingId: number;

  constructor() {
    this.users = new Map();
    this.games = new Map();
    this.gameRounds = new Map();
    this.userSessions = new Map();
    this.gameSettings = new Map();
    this.currentUserId = 1;
    this.currentGameId = 1;
    this.currentRoundId = 1;
    this.currentSessionId = 1;
    this.currentSettingId = 1;

    // Initialize default games
    this.initializeDefaultGames();
  }

  private async initializeDefaultGames() {
    const defaultGames: InsertGame[] = [
      {
        name: "财神老虎",
        type: "slot",
        category: "pg",
        rtp: "96.80",
        minBet: "1.00",
        maxBet: "100.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "麻将糊了",
        type: "slot",
        category: "pg",
        rtp: "97.20",
        minBet: "1.00",
        maxBet: "200.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "甜蜜糖果",
        type: "slot", 
        category: "pg",
        rtp: "96.50",
        minBet: "0.50",
        maxBet: "50.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "黄金凤凰",
        type: "slot",
        category: "pg", 
        rtp: "98.10",
        minBet: "2.00",
        maxBet: "500.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "熊猫财富",
        type: "slot",
        category: "pg",
        rtp: "97.80",
        minBet: "1.00",
        maxBet: "300.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "埃及法老",
        type: "slot",
        category: "pg",
        rtp: "96.90",
        minBet: "1.00",
        maxBet: "150.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1539650116574-75c0c6d5d015?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "海洋之王",
        type: "fishing",
        category: "wg",
        rtp: "96.00",
        minBet: "1.00",
        maxBet: "100.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "深海狩猎",
        type: "fishing",
        category: "wg",
        rtp: "95.80",
        minBet: "2.00",
        maxBet: "200.00",
        isActive: true,
        imageUrl: "https://images.unsplash.com/photo-1559827260-dc66d52bef19?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "雷电风暴",
        type: "slot",
        category: "ag",
        rtp: "97.50",
        minBet: "1.00",
        maxBet: "150.00",
        isActive: false,
        imageUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "龙腾虎跃",
        type: "slot",
        category: "ag",
        rtp: "98.00",
        minBet: "2.00",
        maxBet: "300.00",
        isActive: false,
        imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "财神进宝",
        type: "slot",
        category: "ag",
        rtp: "97.80",
        minBet: "1.00",
        maxBet: "200.00",
        isActive: false,
        imageUrl: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      },
      {
        name: "黄金战士",
        type: "slot",
        category: "ag",
        rtp: "97.60",
        minBet: "1.50",
        maxBet: "250.00",
        isActive: false,
        imageUrl: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=240"
      }
    ];

    for (const gameData of defaultGames) {
      const game = await this.createGame(gameData);
      
      // 为财神老虎初始化符号权重和特殊符号概率
      if (game.name === "财神老虎") {
        // 初始化符号权重（总和必须为100）
        const symbolWeights = {
          '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp': 5,  // 财神爷
          '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_optimized.webp': 8,            // 财神像
          '/attached_assets/486007d7ae24a2c3bce1e0c2606d480c07957b1293b73-HmkKnN_optimized.webp': 10,           // 财神跳舞
          '/attached_assets/1430901ef48ecccaf8d197c92cc82788b0cb6a83b97c7-wZYgtW_optimized.webp': 12,           // 财神云朵
          '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_optimized.webp': 15,           // 老虎
          '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp': 15, // 福袋
          '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp': 20, // 红包书
          '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp': 15  // 红包
        };
        
        await this.setGameSetting(game.id, 'symbolWeights', JSON.stringify(symbolWeights));
        await this.setGameSetting(game.id, 'wildProbability', '3');     // 默认3% Wild概率
        await this.setGameSetting(game.id, 'scatterProbability', '2');  // 默认2% Scatter概率
        await this.setGameSetting(game.id, 'rtp', game.rtp);           // 保存初始RTP到设置中
        
        // 初始化赔付表（符号倍数）
        const payoutTable = {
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
          }
        };
        
        await this.setGameSetting(game.id, 'payoutTable', JSON.stringify(payoutTable));
      }
    }
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { 
      ...insertUser, 
      id, 
      balance: "0.00",
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserBalance(userId: number, newBalance: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      this.users.set(userId, { ...user, balance: newBalance });
    }
  }

  async getAllGames(): Promise<Game[]> {
    return Array.from(this.games.values()).filter(game => game.isActive);
  }

  async getGamesByCategory(category: string): Promise<Game[]> {
    return Array.from(this.games.values()).filter(game => 
      game.category === category && game.isActive
    );
  }

  async getGame(id: number): Promise<Game | undefined> {
    return this.games.get(id);
  }

  async createGame(gameData: InsertGame): Promise<Game> {
    const id = this.currentGameId++;
    const game: Game = { ...gameData, id };
    this.games.set(id, game);
    return game;
  }

  async createGameRound(roundData: InsertGameRound & { userId: number; result?: string; winAmount?: string }): Promise<GameRound> {
    const id = this.currentRoundId++;
    const round: GameRound = {
      id,
      userId: roundData.userId,
      gameId: roundData.gameId,
      betAmount: roundData.betAmount,
      winAmount: roundData.winAmount || "0.00",
      result: roundData.result || null,
      timestamp: new Date()
    };
    this.gameRounds.set(id, round);
    return round;
  }

  async getUserGameRounds(userId: number, limit = 10): Promise<GameRound[]> {
    return Array.from(this.gameRounds.values())
      .filter(round => round.userId === userId)
      .sort((a, b) => (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0))
      .slice(0, limit);
  }

  async createSession(userId: number, token: string, expiresAt: Date): Promise<UserSession> {
    const id = this.currentSessionId++;
    const session: UserSession = {
      id,
      userId,
      token,
      expiresAt,
      createdAt: new Date()
    };
    this.userSessions.set(token, session);
    return session;
  }

  async getSession(token: string): Promise<UserSession | undefined> {
    const session = this.userSessions.get(token);
    if (session && session.expiresAt > new Date()) {
      return session;
    }
    if (session) {
      this.userSessions.delete(token);
    }
    return undefined;
  }

  async deleteSession(token: string): Promise<void> {
    this.userSessions.delete(token);
  }

  async getGameSettings(gameId: number): Promise<GameSetting[]> {
    return Array.from(this.gameSettings.values()).filter(setting => 
      setting.gameId === gameId
    );
  }

  async setGameSetting(gameId: number, setting: string, value: string): Promise<void> {
    const key = `${gameId}-${setting}`;
    const existing = Array.from(this.gameSettings.values()).find(s => 
      s.gameId === gameId && s.setting === setting
    );
    
    if (existing) {
      this.gameSettings.set(key, { ...existing, value });
    } else {
      const id = this.currentSettingId++;
      this.gameSettings.set(key, { id, gameId, setting, value });
    }
  }

  // Recharge operations (Memory implementation)
  private rechargeRecords: Map<number, RechargeRecord> = new Map();
  private creditHistories: Map<number, CreditHistory> = new Map();
  private currentRechargeId: number = 1;
  private currentCreditId: number = 1;

  async createRechargeRecord(record: {
    userId: number;
    amount: string;
    paymentMethod?: string;
    transactionId?: string;
  }): Promise<RechargeRecord> {
    const id = this.currentRechargeId++;
    const recharge: RechargeRecord = {
      id,
      ...record,
      status: "success",
      createdAt: new Date(),
      completedAt: new Date(),
    };
    this.rechargeRecords.set(id, recharge);
    
    // 同时创建积分历史记录
    const user = await this.getUser(record.userId);
    if (user) {
      const balanceBefore = user.balance;
      const balanceAfter = (parseFloat(balanceBefore) + parseFloat(record.amount)).toFixed(2);
      
      await this.createCreditHistory({
        userId: record.userId,
        amount: record.amount,
        type: "recharge",
        description: `充值 ${record.amount} 元`,
        balanceBefore,
        balanceAfter,
        relatedId: id,
      });
      
      await this.updateUserBalance(record.userId, balanceAfter);
    }
    
    return recharge;
  }

  async getUserRechargeRecords(userId: number): Promise<RechargeRecord[]> {
    return Array.from(this.rechargeRecords.values())
      .filter(r => r.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getTotalRecharge(userId: number): Promise<string> {
    const records = Array.from(this.rechargeRecords.values())
      .filter(r => r.userId === userId && r.status === "success");
    const total = records.reduce((sum, r) => sum + parseFloat(r.amount), 0);
    return total.toFixed(2);
  }

  async getUserRechargeRecordsByDateRange(userId: number, startDate: Date, endDate: Date): Promise<RechargeRecord[]> {
    return Array.from(this.rechargeRecords.values())
      .filter(r => 
        r.userId === userId && 
        r.status === "success" &&
        r.createdAt &&
        r.createdAt >= startDate &&
        r.createdAt <= endDate
      )
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getTodayRecharge(userId: number): Promise<string> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const records = Array.from(this.rechargeRecords.values())
      .filter(r => 
        r.userId === userId && 
        r.status === "success" &&
        r.createdAt &&
        r.createdAt >= today &&
        r.createdAt < tomorrow
      );
    const total = records.reduce((sum, r) => sum + parseFloat(r.amount), 0);
    return total.toFixed(2);
  }

  async createCreditHistory(record: {
    userId: number;
    amount: string;
    type: string;
    description?: string;
    balanceBefore: string;
    balanceAfter: string;
    relatedId?: number;
  }): Promise<CreditHistory> {
    const id = this.currentCreditId++;
    const credit: CreditHistory = {
      id,
      ...record,
      createdAt: new Date(),
    };
    this.creditHistories.set(id, credit);
    return credit;
  }

  async getUserCreditHistory(userId: number, limit = 50): Promise<CreditHistory[]> {
    return Array.from(this.creditHistories.values())
      .filter(c => c.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async getUserDailyStats(userId: number, date: Date): Promise<{
    totalBets: number;
    totalWins: number;
    winRate: number;
    netProfit: string;
  }> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const rounds = Array.from(this.gameRounds.values())
      .filter(r => 
        r.userId === userId &&
        r.timestamp && 
        r.timestamp >= startOfDay &&
        r.timestamp <= endOfDay
      );

    const totalBets = rounds.length;
    const totalWins = rounds.filter(r => parseFloat(r.winAmount || "0") > 0).length;
    const winRate = totalBets > 0 ? (totalWins / totalBets) * 100 : 0;
    
    const totalBetAmount = rounds.reduce((sum, r) => sum + parseFloat(r.betAmount), 0);
    const totalWinAmount = rounds.reduce((sum, r) => sum + parseFloat(r.winAmount || "0"), 0);
    const netProfit = (totalWinAmount - totalBetAmount).toFixed(2);

    return {
      totalBets,
      totalWins,
      winRate: Math.round(winRate * 100) / 100,
      netProfit,
    };
  }

  async getAllUsersReport(date?: Date, username?: string): Promise<Array<{
    user: User;
    dailyStats: {
      totalBets: number;
      totalWins: number;
      winRate: number;
      netProfit: string;
    };
    recentCredits: string;
    totalRecharge: string;
    recentRecharge: string;
    todayRecharge: string;
  }>> {
    const targetDate = date || new Date();
    let allUsers = Array.from(this.users.values());
    
    // Filter by username if provided
    if (username) {
      allUsers = allUsers.filter(user => 
        user.username.toLowerCase().includes(username.toLowerCase())
      );
    }
    
    const reports = [];

    for (const user of allUsers) {
      const dailyStats = await this.getUserDailyStats(user.id, targetDate);
      
      // 获取最近充值（7天内）
      const sevenDaysAgo = new Date(targetDate);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const recentRecharges = Array.from(this.rechargeRecords.values())
        .filter(r => 
          r.userId === user.id && 
          r.status === "success" &&
          r.createdAt &&
          r.createdAt >= sevenDaysAgo
        );
      const recentRechargeTotal = recentRecharges.reduce((sum, r) => sum + parseFloat(r.amount), 0);
      
      // 获取最近积分变动（7天内）
      const recentCredits = Array.from(this.creditHistories.values())
        .filter(c => 
          c.userId === user.id &&
          c.createdAt &&
          c.createdAt >= sevenDaysAgo &&
          parseFloat(c.amount) > 0
        );
      const recentCreditTotal = recentCredits.reduce((sum, c) => sum + parseFloat(c.amount), 0);

      const totalRecharge = await this.getTotalRecharge(user.id);
      const todayRecharge = await this.getTodayRecharge(user.id);
      
      reports.push({
        user,
        dailyStats,
        recentCredits: recentCreditTotal.toFixed(2),
        totalRecharge,
        recentRecharge: recentRechargeTotal.toFixed(2),
        todayRecharge,
      });
    }

    return reports;
  }
}

export const storage = new DatabaseStorage();

// Initialize default games on startup
(async () => {
  try {
    await (storage as DatabaseStorage).initializeDefaultGames();
    console.log('Database initialized with default games');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
})();
