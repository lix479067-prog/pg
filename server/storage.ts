import {
  users,
  userSessions,
  rechargeRecords,
  creditHistory,
  gameTransactions,
  userGameMapping,
  type User,
  type InsertUser,
  type UserSession,
  type RechargeRecord,
  type CreditHistory,
  type GameTransaction,
  type UserGameMapping,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte, lte, sql, ilike } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(userId: number, newBalance: string): Promise<void>;
  getAllUsers(username?: string): Promise<User[]>;

  // Session operations
  createSession(userId: number, token: string, expiresAt: Date): Promise<UserSession>;
  getSession(token: string): Promise<UserSession | undefined>;
  deleteSession(token: string): Promise<void>;

  // Recharge operations
  createRechargeRecord(record: {
    userId: number;
    amount: string;
    paymentMethod?: string | null;
    transactionId?: string | null;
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
    description?: string | null;
    balanceBefore: string;
    balanceAfter: string;
    relatedId?: number | null;
  }): Promise<CreditHistory>;
  getUserCreditHistory(userId: number, limit?: number): Promise<CreditHistory[]>;

  // Report operations
  getAllUsersReport(date?: Date, username?: string): Promise<Array<{
    user: User;
    recentCredits: string;
    totalRecharge: string;
    recentRecharge: string;
    todayRecharge: string;
  }>>;

  // Game transaction operations
  getTransactionByCode(transactionCode: string): Promise<GameTransaction | undefined>;
  createTransaction(transaction: {
    userId: number;
    userCode: string;
    vendorCode: string;
    gameCode: string;
    gameName?: string;
    historyId: string;
    roundId: string;
    gameType: number;
    transactionCode: string;
    isFinished: boolean;
    isCanceled: boolean;
    amount: string;
    beforeBalance: string;
    afterBalance: string;
    detail?: string;
    createdAt: Date;
  }): Promise<GameTransaction>;
  getUserGameTransactions(userId: number, limit: number, offset: number): Promise<GameTransaction[]>;
  
  // User game mapping operations
  createOrUpdateUserGameMapping(userId: number, username: string, gameUserCode: string): Promise<void>;
  getUserByGameCode(gameUserCode: string): Promise<User | undefined>;
  getGameCodeByUserId(userId: number): Promise<string | undefined>;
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

  async getAllUsers(username?: string): Promise<User[]> {
    let query = db.select().from(users);
    
    if (username) {
      query = query.where(ilike(users.username, `%${username}%`));
    }
    
    return await query.orderBy(users.id);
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

  // Recharge operations
  async createRechargeRecord(record: {
    userId: number;
    amount: string;
    paymentMethod?: string | null;
    transactionId?: string | null;
  }): Promise<RechargeRecord> {
    const [recharge] = await db
      .insert(rechargeRecords)
      .values({
        userId: record.userId,
        amount: record.amount,
        paymentMethod: record.paymentMethod || null,
        transactionId: record.transactionId || null,
        status: "success",
        completedAt: new Date(),
      })
      .returning();
    
    // 同时创建积分历史记录
    const user = await this.getUser(record.userId);
    if (user && user.balance) {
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
    description?: string | null;
    balanceBefore: string;
    balanceAfter: string;
    relatedId?: number | null;
  }): Promise<CreditHistory> {
    const [credit] = await db
      .insert(creditHistory)
      .values({
        userId: record.userId,
        amount: record.amount,
        type: record.type,
        description: record.description || null,
        balanceBefore: record.balanceBefore,
        balanceAfter: record.balanceAfter,
        relatedId: record.relatedId || null,
      })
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
  async getAllUsersReport(date?: Date, username?: string): Promise<Array<{
    user: User;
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
        recentCredits: recentCreditsData[0]?.total || "0.00",
        totalRecharge,
        recentRecharge: recentRecharges[0]?.total || "0.00",
        todayRecharge,
      });
    }

    return reports;
  }

  // Game transaction operations
  async getTransactionByCode(transactionCode: string): Promise<GameTransaction | undefined> {
    const [transaction] = await db
      .select()
      .from(gameTransactions)
      .where(eq(gameTransactions.transactionCode, transactionCode));
    return transaction;
  }

  async createTransaction(transaction: {
    userId: number;
    userCode: string;
    vendorCode: string;
    gameCode: string;
    gameName?: string;
    historyId: string;
    roundId: string;
    gameType: number;
    transactionCode: string;
    isFinished: boolean;
    isCanceled: boolean;
    amount: string;
    beforeBalance: string;
    afterBalance: string;
    detail?: string;
    createdAt: Date;
  }): Promise<GameTransaction> {
    const [newTransaction] = await db
      .insert(gameTransactions)
      .values({
        userId: transaction.userId,
        userCode: transaction.userCode,
        vendorCode: transaction.vendorCode,
        gameCode: transaction.gameCode,
        gameName: transaction.gameName || null,
        historyId: transaction.historyId,
        roundId: transaction.roundId,
        gameType: transaction.gameType,
        transactionCode: transaction.transactionCode,
        isFinished: transaction.isFinished,
        isCanceled: transaction.isCanceled,
        amount: transaction.amount,
        beforeBalance: transaction.beforeBalance,
        afterBalance: transaction.afterBalance,
        detail: transaction.detail || null,
        createdAt: transaction.createdAt,
        updatedAt: new Date()
      })
      .returning();
    return newTransaction;
  }

  async getUserGameTransactions(userId: number, limit: number, offset: number): Promise<GameTransaction[]> {
    return await db
      .select()
      .from(gameTransactions)
      .where(eq(gameTransactions.userId, userId))
      .orderBy(desc(gameTransactions.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async createOrUpdateUserGameMapping(userId: number, username: string, gameUserCode: string): Promise<void> {
    await db.insert(userGameMapping)
      .values({
        userId,
        username,
        gameUserCode
      })
      .onConflictDoUpdate({
        target: userGameMapping.userId,
        set: {
          username,
          gameUserCode
        }
      });
  }

  async getUserByGameCode(gameUserCode: string): Promise<User | undefined> {
    const result = await db.select()
      .from(userGameMapping)
      .innerJoin(users, eq(users.id, userGameMapping.userId))
      .where(eq(userGameMapping.gameUserCode, gameUserCode))
      .limit(1);
    
    return result[0]?.users;
  }

  async getGameCodeByUserId(userId: number): Promise<string | undefined> {
    const result = await db.select()
      .from(userGameMapping)
      .where(eq(userGameMapping.userId, userId))
      .limit(1);
    
    return result[0]?.gameUserCode;
  }
}

export const storage = new DatabaseStorage();