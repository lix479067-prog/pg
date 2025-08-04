import {
  users,
  agents,
  userSessions,
  rechargeRecords,
  withdrawalRecords,
  creditHistory,
  gameTransactions,
  userGameMapping,
  customerServiceSettings,
  rechargeSettings,
  pendingRechargeOrders,
  activitySettings,
  type User,
  type InsertUser,
  type UserSession,
  type RechargeRecord,
  type WithdrawalRecord,
  type CreditHistory,
  type GameTransaction,
  type UserGameMapping,
  type CustomerServiceSettings,
  type InsertCustomerServiceSettings,
  type RechargeSettings,
  type InsertRechargeSettings,
  type PendingRechargeOrder,
  type InsertPendingRechargeOrder,
  type ActivitySettings,
  type InsertActivitySettings,
  type Agent,
  type InsertAgent,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte, lte, sql, ilike, inArray } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(userId: number, newBalance: string): Promise<void>;
  getAllUsers(username?: string): Promise<User[]>;
  updateUserPassword(userId: number, password: string): Promise<void>;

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
    status?: string;
  }): Promise<RechargeRecord>;
  updateRechargeRecordStatus(recordId: number, status: string, transactionId?: string | null): Promise<void>;
  getPendingRechargeRecords(): Promise<RechargeRecord[]>;
  getUserRechargeRecords(userId: number): Promise<RechargeRecord[]>;
  getUserRechargeRecordsByDateRange(userId: number, startDate: Date, endDate: Date): Promise<RechargeRecord[]>;
  getTotalRecharge(userId: number): Promise<string>;
  getTodayRecharge(userId: number): Promise<string>;
  getRechargeRecordByTransactionId(transactionId: string): Promise<RechargeRecord | undefined>;
  
  // Withdrawal operations
  createWithdrawalRecord(record: {
    userId: number;
    amount: string;
    withdrawalMethod?: string | null;
    bankAccount?: string | null;
    bankName?: string | null;
    transactionId?: string | null;
  }): Promise<WithdrawalRecord>;
  getUserWithdrawalRecords(userId: number): Promise<WithdrawalRecord[]>;
  getUserWithdrawalRecordsByDateRange(userId: number, startDate: Date, endDate: Date): Promise<WithdrawalRecord[]>;
  getTotalWithdrawal(userId: number): Promise<string>;
  getTodayWithdrawal(userId: number): Promise<string>;
  
  // Financial operations
  getRechargeRecordsByDateRange(startDate: Date, endDate: Date, username?: string): Promise<RechargeRecord[]>;
  getWithdrawalRecordsByDateRange(startDate: Date, endDate: Date, username?: string): Promise<WithdrawalRecord[]>;
  getRechargeStatsByPeriod(period: 'today' | 'week' | 'month', username?: string): Promise<{ total: string; records: RechargeRecord[] }>;
  getWithdrawalStatsByPeriod(period: 'today' | 'week' | 'month', username?: string): Promise<{ total: string; records: WithdrawalRecord[] }>;
  getRechargeStatsByDateRange(dateRange: { startDate?: Date; endDate?: Date }, username?: string): Promise<{ total: string; records: RechargeRecord[] }>;
  getWithdrawalStatsByDateRange(dateRange: { startDate?: Date; endDate?: Date }, username?: string): Promise<{ total: string; records: WithdrawalRecord[] }>;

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
  
  // Customer service settings operations
  getCustomerServiceSettings(): Promise<CustomerServiceSettings | undefined>;
  updateCustomerServiceSettings(settings: InsertCustomerServiceSettings): Promise<CustomerServiceSettings>;
  
  // Recharge settings operations
  getRechargeSettings(): Promise<RechargeSettings | undefined>;
  updateRechargeSettings(settings: InsertRechargeSettings): Promise<RechargeSettings>;
  
  // Activity settings operations
  getActivitySettings(): Promise<ActivitySettings | undefined>;
  updateActivitySettings(settings: InsertActivitySettings): Promise<ActivitySettings>;
  
  // Pending recharge order operations
  createPendingRechargeOrder(order: {
    userId: number;
    originalAmount: string;
    finalAmount: string;
    trc20Address: string;
  }): Promise<PendingRechargeOrder>;
  getPendingRechargeOrder(userId: number, finalAmount: string): Promise<PendingRechargeOrder | undefined>;
  confirmRechargeOrder(orderId: number, transactionHash: string): Promise<void>;
  getActivePendingAmounts(): Promise<string[]>;
  getAllRechargeOrders(search?: string, dateRange?: { startDate?: Date; endDate?: Date }): Promise<any[]>;
  getAllWithdrawOrders(search?: string, dateRange?: { startDate?: Date; endDate?: Date }): Promise<any[]>;
  updateWithdrawalStatus(id: number, status: 'pending' | 'success' | 'failed'): Promise<void>;
  getWithdrawalRecord(id: number): Promise<WithdrawalRecord | undefined>;
  
  // Agent operations
  getAgent(id: number): Promise<Agent | undefined>;
  getAgentByUsername(username: string): Promise<Agent | undefined>;
  getAgentByInviteCode(inviteCode: string): Promise<Agent | undefined>;
  createAgent(agent: InsertAgent & { inviteCode: string }): Promise<Agent>;
  getAllAgents(): Promise<Agent[]>;
  updateAgentStatus(id: number, status: string): Promise<void>;
  updateAgentPassword(id: number, hashedPassword: string): Promise<void>;
  
  // Agent team operations
  getAgentTeamMembers(agentId: number): Promise<User[]>;
  getAgentTeamStats(agentId: number, dateRange?: { startDate?: Date; endDate?: Date }): Promise<{
    totalMembers: number;
    totalRecharge: string;
    totalWithdrawal: string;
    memberStats: Array<{
      user: User;
      recharge: string;
      withdrawal: string;
    }>;
  }>;
  getUserByInviteCode(inviteCode: string): Promise<User | undefined>;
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

  async createUser(insertUser: InsertUser & { agentId?: number; inviteCode?: string }): Promise<User> {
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
    
    const userList = await query.orderBy(users.id);
    
    // 获取所有用户的代理信息
    const agentIds = userList.filter(u => u.agentId).map(u => u.agentId!);
    const uniqueAgentIds = [...new Set(agentIds)];
    
    const agentInfo = new Map<number, Agent>();
    if (uniqueAgentIds.length > 0) {
      const agentList = await db.select().from(agents).where(inArray(agents.id, uniqueAgentIds));
      agentList.forEach(agent => agentInfo.set(agent.id, agent));
    }
    
    // 将代理信息附加到用户对象
    const usersWithAgentInfo = userList.map(user => ({
      ...user,
      agent: user.agentId ? agentInfo.get(user.agentId) : undefined
    }));
    
    return usersWithAgentInfo as any;
  }

  async updateUserPassword(userId: number, password: string): Promise<void> {
    await db
      .update(users)
      .set({ password })
      .where(eq(users.id, userId));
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
    status?: string;
  }): Promise<RechargeRecord> {
    const status = record.status || "success";
    const [recharge] = await db
      .insert(rechargeRecords)
      .values({
        userId: record.userId,
        amount: record.amount,
        paymentMethod: record.paymentMethod || null,
        transactionId: record.transactionId || null,
        status: status,
        completedAt: status === "success" ? new Date() : null,
      })
      .returning();
    
    // 只有成功状态才更新余额和创建积分历史记录
    if (status === "success") {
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
    }
    
    return recharge;
  }

  async updateRechargeRecordStatus(recordId: number, status: string, transactionId?: string | null): Promise<void> {
    await db
      .update(rechargeRecords)
      .set({ 
        status: status,
        transactionId: transactionId || null,
        completedAt: status === "success" ? new Date() : null
      })
      .where(eq(rechargeRecords.id, recordId));
  }

  async getPendingRechargeRecords(): Promise<RechargeRecord[]> {
    return await db
      .select({
        id: rechargeRecords.id,
        userId: rechargeRecords.userId,
        amount: rechargeRecords.amount,
        paymentMethod: rechargeRecords.paymentMethod,
        status: rechargeRecords.status,
        transactionId: rechargeRecords.transactionId,
        createdAt: rechargeRecords.createdAt,
        completedAt: rechargeRecords.completedAt,
        username: users.username,
      })
      .from(rechargeRecords)
      .innerJoin(users, eq(rechargeRecords.userId, users.id))
      .where(eq(rechargeRecords.status, "pending"))
      .orderBy(desc(rechargeRecords.createdAt));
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
  
  async getRechargeRecordByTransactionId(transactionId: string): Promise<RechargeRecord | undefined> {
    const [record] = await db
      .select()
      .from(rechargeRecords)
      .where(eq(rechargeRecords.transactionId, transactionId))
      .limit(1);
    return record;
  }

  // Withdrawal operations
  async createWithdrawalRecord(record: {
    userId: number;
    amount: string;
    withdrawalMethod?: string | null;
    bankAccount?: string | null;
    bankName?: string | null;
    transactionId?: string | null;
  }): Promise<WithdrawalRecord> {
    // 先获取用户信息并检查余额
    const user = await this.getUser(record.userId);
    if (!user) {
      throw new Error('用户不存在');
    }
    
    const currentBalance = parseFloat(user.balance);
    const withdrawAmount = parseFloat(record.amount);
    
    if (currentBalance < withdrawAmount) {
      throw new Error('余额不足');
    }
    
    // 创建提现记录，状态为待处理
    const [withdrawal] = await db
      .insert(withdrawalRecords)
      .values({
        userId: record.userId,
        amount: record.amount,
        withdrawalMethod: record.withdrawalMethod || null,
        bankAccount: record.bankAccount || null,
        bankName: record.bankName || null,
        transactionId: record.transactionId || null,
        status: "pending", // 状态为待处理
        completedAt: null, // 待处理时没有完成时间
      })
      .returning();
    
    // 立即扣除余额
    const balanceBefore = user.balance;
    const balanceAfter = (currentBalance - withdrawAmount).toFixed(2);
    
    // 创建积分历史记录
    await this.createCreditHistory({
      userId: record.userId,
      amount: `-${record.amount}`,
      type: "withdrawal",
      description: `提现申请 ${record.amount} 元 (待确认)`,
      balanceBefore,
      balanceAfter,
      relatedId: withdrawal.id,
    });
    
    // 更新用户余额
    await this.updateUserBalance(record.userId, balanceAfter);
    
    return withdrawal;
  }

  async getUserWithdrawalRecords(userId: number): Promise<WithdrawalRecord[]> {
    return await db
      .select()
      .from(withdrawalRecords)
      .where(eq(withdrawalRecords.userId, userId))
      .orderBy(desc(withdrawalRecords.createdAt));
  }

  async getUserWithdrawalRecordsByDateRange(userId: number, startDate: Date, endDate: Date): Promise<WithdrawalRecord[]> {
    return await db
      .select()
      .from(withdrawalRecords)
      .where(and(
        eq(withdrawalRecords.userId, userId),
        eq(withdrawalRecords.status, "success"),
        gte(withdrawalRecords.createdAt, startDate),
        lte(withdrawalRecords.createdAt, endDate)
      ))
      .orderBy(desc(withdrawalRecords.createdAt));
  }

  async getTotalWithdrawal(userId: number): Promise<string> {
    const result = await db
      .select({
        total: sql<string>`COALESCE(SUM(${withdrawalRecords.amount}), 0)`,
      })
      .from(withdrawalRecords)
      .where(and(
        eq(withdrawalRecords.userId, userId),
        eq(withdrawalRecords.status, "success")
      ));
    
    return result[0]?.total || "0.00";
  }

  async getTodayWithdrawal(userId: number): Promise<string> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const result = await db
      .select({
        total: sql<string>`COALESCE(SUM(${withdrawalRecords.amount}), 0)`,
      })
      .from(withdrawalRecords)
      .where(and(
        eq(withdrawalRecords.userId, userId),
        eq(withdrawalRecords.status, "success"),
        gte(withdrawalRecords.createdAt, today),
        lte(withdrawalRecords.createdAt, tomorrow)
      ));
    
    return result[0]?.total || "0.00";
  }

  // Financial operations
  async getRechargeRecordsByDateRange(startDate: Date, endDate: Date, username?: string): Promise<RechargeRecord[]> {
    let query = db
      .select({
        id: rechargeRecords.id,
        userId: rechargeRecords.userId,
        amount: rechargeRecords.amount,
        paymentMethod: rechargeRecords.paymentMethod,
        status: rechargeRecords.status,
        transactionId: rechargeRecords.transactionId,
        createdAt: rechargeRecords.createdAt,
        completedAt: rechargeRecords.completedAt,
        username: users.username,
      })
      .from(rechargeRecords)
      .innerJoin(users, eq(rechargeRecords.userId, users.id))
      .where(and(
        eq(rechargeRecords.status, "success"),
        gte(rechargeRecords.createdAt, startDate),
        lte(rechargeRecords.createdAt, endDate)
      ))
      .orderBy(desc(rechargeRecords.createdAt));
    
    if (username) {
      query = query.where(and(
        eq(rechargeRecords.status, "success"),
        gte(rechargeRecords.createdAt, startDate),
        lte(rechargeRecords.createdAt, endDate),
        ilike(users.username, `%${username}%`)
      ));
    }
    
    return await query;
  }

  async getWithdrawalRecordsByDateRange(startDate: Date, endDate: Date, username?: string): Promise<WithdrawalRecord[]> {
    let query = db
      .select({
        id: withdrawalRecords.id,
        userId: withdrawalRecords.userId,
        amount: withdrawalRecords.amount,
        withdrawalMethod: withdrawalRecords.withdrawalMethod,
        status: withdrawalRecords.status,
        transactionId: withdrawalRecords.transactionId,
        bankAccount: withdrawalRecords.bankAccount,
        bankName: withdrawalRecords.bankName,
        createdAt: withdrawalRecords.createdAt,
        completedAt: withdrawalRecords.completedAt,
        username: users.username,
      })
      .from(withdrawalRecords)
      .innerJoin(users, eq(withdrawalRecords.userId, users.id))
      .where(and(
        eq(withdrawalRecords.status, "success"),
        gte(withdrawalRecords.createdAt, startDate),
        lte(withdrawalRecords.createdAt, endDate)
      ))
      .orderBy(desc(withdrawalRecords.createdAt));
    
    if (username) {
      query = query.where(and(
        eq(withdrawalRecords.status, "success"),
        gte(withdrawalRecords.createdAt, startDate),
        lte(withdrawalRecords.createdAt, endDate),
        ilike(users.username, `%${username}%`)
      ));
    }
    
    return await query;
  }

  async getRechargeStatsByPeriod(period: 'today' | 'week' | 'month', username?: string): Promise<{ total: string; records: RechargeRecord[] }> {
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'today':
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }
    
    const records = await this.getRechargeRecordsByDateRange(startDate, now, username);
    const total = records.reduce((sum, record) => sum + parseFloat(record.amount), 0).toFixed(2);
    
    return { total, records };
  }

  async getWithdrawalStatsByPeriod(period: 'today' | 'week' | 'month', username?: string): Promise<{ total: string; records: WithdrawalRecord[] }> {
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'today':
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }
    
    const records = await this.getWithdrawalRecordsByDateRange(startDate, now, username);
    const total = records.reduce((sum, record) => sum + parseFloat(record.amount), 0).toFixed(2);
    
    return { total, records };
  }

  async getRechargeStatsByDateRange(dateRange: { startDate?: Date; endDate?: Date }, username?: string): Promise<{ total: string; records: RechargeRecord[] }> {
    const startDate = dateRange.startDate || new Date('2000-01-01');
    const endDate = dateRange.endDate || new Date();
    
    const records = await this.getRechargeRecordsByDateRange(startDate, endDate, username);
    const total = records.reduce((sum, record) => sum + parseFloat(record.amount), 0).toFixed(2);
    
    return { total, records };
  }

  async getWithdrawalStatsByDateRange(dateRange: { startDate?: Date; endDate?: Date }, username?: string): Promise<{ total: string; records: WithdrawalRecord[] }> {
    const startDate = dateRange.startDate || new Date('2000-01-01');
    const endDate = dateRange.endDate || new Date();
    
    const records = await this.getWithdrawalRecordsByDateRange(startDate, endDate, username);
    const total = records.reduce((sum, record) => sum + parseFloat(record.amount), 0).toFixed(2);
    
    return { total, records };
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

  // Customer service settings operations
  async getCustomerServiceSettings(): Promise<CustomerServiceSettings | undefined> {
    const [settings] = await db.select().from(customerServiceSettings).limit(1);
    return settings || undefined;
  }

  async updateCustomerServiceSettings(settings: InsertCustomerServiceSettings): Promise<CustomerServiceSettings> {
    // Check if settings exist
    const existingSettings = await this.getCustomerServiceSettings();
    
    if (existingSettings) {
      // Update existing settings
      const [updated] = await db
        .update(customerServiceSettings)
        .set({
          onlineServiceUrl: settings.onlineServiceUrl,
          telegramUrl: settings.telegramUrl,
          serviceContent: settings.serviceContent,
          updatedAt: new Date()
        })
        .where(eq(customerServiceSettings.id, existingSettings.id))
        .returning();
      return updated;
    } else {
      // Create new settings
      const [created] = await db
        .insert(customerServiceSettings)
        .values(settings)
        .returning();
      return created;
    }
  }
  
  // Recharge settings operations
  async getRechargeSettings(): Promise<RechargeSettings | undefined> {
    const [settings] = await db.select().from(rechargeSettings).limit(1);
    return settings || undefined;
  }

  async updateRechargeSettings(settings: InsertRechargeSettings): Promise<RechargeSettings> {
    // Check if settings exist
    const existingSettings = await this.getRechargeSettings();
    
    if (existingSettings) {
      // Update existing settings
      const [updated] = await db
        .update(rechargeSettings)
        .set({
          rechargeContent: settings.rechargeContent,
          trc20Address: settings.trc20Address,
          updatedAt: new Date()
        })
        .where(eq(rechargeSettings.id, existingSettings.id))
        .returning();
      return updated;
    } else {
      // Create new settings
      const [created] = await db
        .insert(rechargeSettings)
        .values(settings)
        .returning();
      return created;
    }
  }
  
  // Activity settings operations
  async getActivitySettings(): Promise<ActivitySettings | undefined> {
    const [settings] = await db.select().from(activitySettings).limit(1);
    return settings || undefined;
  }

  async updateActivitySettings(settings: InsertActivitySettings): Promise<ActivitySettings> {
    // Check if settings exist
    const existingSettings = await this.getActivitySettings();
    
    if (existingSettings) {
      // Update existing settings
      const [updated] = await db
        .update(activitySettings)
        .set({
          image1Url: settings.image1Url,
          image2Url: settings.image2Url,
          image3Url: settings.image3Url,
          title: settings.title,
          description: settings.description,
          buttonText: settings.buttonText,
          isActive: settings.isActive,
          updatedAt: new Date()
        })
        .where(eq(activitySettings.id, existingSettings.id))
        .returning();
      return updated;
    } else {
      // Create new settings
      const [created] = await db
        .insert(activitySettings)
        .values(settings)
        .returning();
      return created;
    }
  }
  
  // Pending recharge order operations
  async createPendingRechargeOrder(order: {
    userId: number;
    originalAmount: string;
    finalAmount: string;
    trc20Address: string;
  }): Promise<PendingRechargeOrder> {
    const [created] = await db
      .insert(pendingRechargeOrders)
      .values({
        userId: order.userId,
        originalAmount: order.originalAmount,
        finalAmount: order.finalAmount,
        trc20Address: order.trc20Address,
        status: 'pending',
        expiredAt: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes expiry
      })
      .returning();
    return created;
  }
  
  async getPendingRechargeOrder(userId: number, finalAmount: string): Promise<PendingRechargeOrder | undefined> {
    const [order] = await db
      .select()
      .from(pendingRechargeOrders)
      .where(
        and(
          eq(pendingRechargeOrders.userId, userId),
          eq(pendingRechargeOrders.finalAmount, finalAmount),
          eq(pendingRechargeOrders.status, 'pending')
        )
      )
      .limit(1);
    return order;
  }
  
  async confirmRechargeOrder(orderId: number, transactionHash: string): Promise<void> {
    await db
      .update(pendingRechargeOrders)
      .set({
        status: 'completed',
        transactionHash: transactionHash,
        confirmedAt: new Date()
      })
      .where(eq(pendingRechargeOrders.id, orderId));
  }
  
  async getActivePendingAmounts(): Promise<string[]> {
    const activeCutoff = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes ago
    const orders = await db
      .select({ finalAmount: pendingRechargeOrders.finalAmount })
      .from(pendingRechargeOrders)
      .where(
        and(
          eq(pendingRechargeOrders.status, 'pending'),
          gte(pendingRechargeOrders.createdAt, activeCutoff)
        )
      );
    return orders.map(o => o.finalAmount);
  }
  
  async getAllRechargeOrders(search?: string, dateRange?: { startDate?: Date; endDate?: Date }): Promise<any[]> {
    try {
      // Calculate date range based on dateRange parameter
      let startDate = dateRange?.startDate || new Date('2000-01-01');
      const endDate = dateRange?.endDate || new Date();
      
      // First get all pending recharge orders with user information
      const pendingOrdersQuery = db
        .select({
          id: pendingRechargeOrders.id,
          userId: pendingRechargeOrders.userId,
          username: users.username,
          originalAmount: pendingRechargeOrders.originalAmount,
          finalAmount: pendingRechargeOrders.finalAmount,
          status: pendingRechargeOrders.status,
          transactionHash: pendingRechargeOrders.transactionHash,
          trc20Address: pendingRechargeOrders.trc20Address,
          createdAt: pendingRechargeOrders.createdAt,
          confirmedAt: pendingRechargeOrders.confirmedAt,
          type: sql<string>`'pending_order'`,
          isManualConfirm: sql<boolean>`CASE WHEN ${pendingRechargeOrders.transactionHash} LIKE 'ADMIN-%' OR ${pendingRechargeOrders.transactionHash} LIKE 'MANUAL_CONFIRM%' THEN true ELSE false END`
        })
        .from(pendingRechargeOrders)
        .innerJoin(users, eq(users.id, pendingRechargeOrders.userId))
        .where(
          and(
            gte(pendingRechargeOrders.createdAt, startDate),
            lte(pendingRechargeOrders.createdAt, endDate)
          )
        );
      
      // Then get all completed recharge records
      const completedOrdersQuery = db
        .select({
          id: rechargeRecords.id,
          userId: rechargeRecords.userId,
          username: users.username,
          originalAmount: rechargeRecords.amount,
          finalAmount: rechargeRecords.amount, // For completed orders, both amounts are the same
          status: sql<string>`'completed'`,
          transactionHash: rechargeRecords.transactionId,
          trc20Address: sql<string>`NULL`,
          createdAt: rechargeRecords.createdAt,
          confirmedAt: rechargeRecords.completedAt,
          type: sql<string>`'recharge_record'`,
          isManualConfirm: sql<boolean>`CASE WHEN ${rechargeRecords.transactionId} LIKE 'ADMIN-%' OR ${rechargeRecords.transactionId} LIKE 'MANUAL_CONFIRM%' THEN true ELSE false END`
        })
        .from(rechargeRecords)
        .innerJoin(users, eq(users.id, rechargeRecords.userId))
        .where(
          and(
            eq(rechargeRecords.status, 'success'),
            gte(rechargeRecords.createdAt, startDate),
            lte(rechargeRecords.createdAt, endDate)
          )
        );
      
      // Execute both queries
      const [pendingOrders, completedOrders] = await Promise.all([
        pendingOrdersQuery,
        completedOrdersQuery
      ]);
      
      // Combine and sort by creation date (newest first)
      let allOrders = [...pendingOrders, ...completedOrders];
      
      // Apply search filter if provided
      if (search) {
        const searchLower = search.toLowerCase();
        allOrders = allOrders.filter(order => 
          order.username.toLowerCase().includes(searchLower) ||
          order.transactionHash?.toLowerCase().includes(searchLower) ||
          order.finalAmount.includes(search)
        );
      }
      
      // Sort by creation date (newest first)
      allOrders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      return allOrders;
    } catch (error) {
      console.error('获取所有充值订单失败:', error);
      throw error;
    }
  }
  
  // 获取所有提现订单
  async getAllWithdrawOrders(search?: string, dateRange?: { startDate?: Date; endDate?: Date }): Promise<any[]> {
    let query = db
      .select({
        id: withdrawalRecords.id,
        userId: withdrawalRecords.userId,
        amount: withdrawalRecords.amount,
        withdrawalMethod: withdrawalRecords.withdrawalMethod,
        status: withdrawalRecords.status,
        transactionId: withdrawalRecords.transactionId,
        bankAccount: withdrawalRecords.bankAccount,
        bankName: withdrawalRecords.bankName,
        createdAt: withdrawalRecords.createdAt,
        completedAt: withdrawalRecords.completedAt,
        username: users.username,
        gameUserCode: userGameMapping.gameUserCode,
      })
      .from(withdrawalRecords)
      .leftJoin(users, eq(withdrawalRecords.userId, users.id))
      .leftJoin(userGameMapping, eq(withdrawalRecords.userId, userGameMapping.userId));
    
    // 根据时间范围过滤
    let conditions: any[] = [];
    if (dateRange && (dateRange.startDate || dateRange.endDate)) {
      if (dateRange.startDate) {
        conditions.push(gte(withdrawalRecords.createdAt, dateRange.startDate));
      }
      if (dateRange.endDate) {
        conditions.push(lte(withdrawalRecords.createdAt, dateRange.endDate));
      }
    }
    
    // 根据搜索条件过滤
    if (search) {
      conditions.push(or(
        ilike(users.username, `%${search}%`),
        ilike(withdrawalRecords.bankAccount, `%${search}%`),
        eq(withdrawalRecords.amount, search)
      ));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    const results = await query.orderBy(desc(withdrawalRecords.createdAt));
    
    return results.map(r => ({
      ...r,
      // 确保金额是字符串格式
      amount: typeof r.amount === 'string' ? r.amount : r.amount?.toString() || '0.00'
    }));
  }
  
  // 更新提现状态
  async updateWithdrawalStatus(id: number, status: 'pending' | 'success' | 'failed'): Promise<void> {
    // 先获取提现记录
    const withdrawal = await this.getWithdrawalRecord(id);
    if (!withdrawal) {
      throw new Error('提现记录不存在');
    }
    
    // 如果状态改为失败，需要退还余额
    if (status === 'failed' && withdrawal.status === 'pending') {
      const user = await this.getUser(withdrawal.userId);
      if (!user) {
        throw new Error('用户不存在');
      }
      
      const currentBalance = parseFloat(user.balance);
      const withdrawAmount = parseFloat(withdrawal.amount);
      
      const balanceBefore = user.balance;
      const balanceAfter = (currentBalance + withdrawAmount).toFixed(2);
      
      // 创建积分历史记录（退还）
      await this.createCreditHistory({
        userId: withdrawal.userId,
        amount: withdrawal.amount,
        type: "withdrawal_refund",
        description: `提现失败退还 ${withdrawal.amount} 元`,
        balanceBefore,
        balanceAfter,
        relatedId: withdrawal.id,
      });
      
      // 更新用户余额（退还）
      await this.updateUserBalance(withdrawal.userId, balanceAfter);
    }
    
    // 如果状态改为成功，更新原有的交易记录描述
    if (status === 'success' && withdrawal.status === 'pending') {
      // 更新相关的交易记录描述
      await db
        .update(creditHistory)
        .set({
          description: `提现 ${withdrawal.amount} 元 (已完成)`
        })
        .where(and(
          eq(creditHistory.relatedId, withdrawal.id),
          eq(creditHistory.type, "withdrawal")
        ));
    }
    
    // 更新提现状态
    await db
      .update(withdrawalRecords)
      .set({ 
        status,
        completedAt: status === 'success' ? new Date() : null
      })
      .where(eq(withdrawalRecords.id, id));
  }
  
  // 获取单个提现记录
  async getWithdrawalRecord(id: number): Promise<WithdrawalRecord | undefined> {
    const [record] = await db
      .select()
      .from(withdrawalRecords)
      .where(eq(withdrawalRecords.id, id))
      .limit(1);
    return record;
  }

  // Agent operations
  async getAgent(id: number): Promise<Agent | undefined> {
    const [agent] = await db.select().from(agents).where(eq(agents.id, id));
    return agent || undefined;
  }

  async getAgentByUsername(username: string): Promise<Agent | undefined> {
    const [agent] = await db.select().from(agents).where(eq(agents.username, username));
    return agent || undefined;
  }

  async getAgentByInviteCode(inviteCode: string): Promise<Agent | undefined> {
    const [agent] = await db.select().from(agents).where(eq(agents.inviteCode, inviteCode));
    return agent || undefined;
  }

  async createAgent(agent: InsertAgent & { inviteCode: string }): Promise<Agent> {
    const [newAgent] = await db
      .insert(agents)
      .values(agent)
      .returning();
    return newAgent;
  }

  async getAllAgents(): Promise<Agent[]> {
    return await db.select().from(agents).orderBy(agents.id);
  }

  async updateAgentStatus(id: number, status: string): Promise<void> {
    await db
      .update(agents)
      .set({ status })
      .where(eq(agents.id, id));
  }
  
  async updateAgentPassword(id: number, hashedPassword: string): Promise<void> {
    await db
      .update(agents)
      .set({ password: hashedPassword })
      .where(eq(agents.id, id));
  }

  // Agent team operations
  async getAgentTeamMembers(agentId: number): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.agentId, agentId))
      .orderBy(users.createdAt);
  }

  async getAgentTeamStats(agentId: number, dateRange?: { startDate?: Date; endDate?: Date }): Promise<{
    totalMembers: number;
    totalRecharge: string;
    totalWithdrawal: string;
    memberStats: Array<{
      user: User;
      recharge: string;
      withdrawal: string;
    }>;
  }> {
    // 获取团队成员
    const teamMembers = await this.getAgentTeamMembers(agentId);
    
    // 计算时间范围
    const startDate = dateRange?.startDate || new Date('2000-01-01');
    const endDate = dateRange?.endDate || new Date();
    
    // 计算每个成员的充值和提现
    const memberStats = await Promise.all(
      teamMembers.map(async (user) => {
        // 获取充值总额
        const userRechargeRecords = await db
          .select({ amount: rechargeRecords.amount })
          .from(rechargeRecords)
          .where(
            and(
              eq(rechargeRecords.userId, user.id),
              eq(rechargeRecords.status, 'success'),
              gte(rechargeRecords.createdAt, startDate),
              lte(rechargeRecords.createdAt, endDate)
            )
          );
        
        const recharge = userRechargeRecords.reduce((sum, record) => 
          sum + parseFloat(record.amount), 0
        ).toFixed(2);
        
        // 获取提现总额
        const userWithdrawalRecords = await db
          .select({ amount: withdrawalRecords.amount })
          .from(withdrawalRecords)
          .where(
            and(
              eq(withdrawalRecords.userId, user.id),
              eq(withdrawalRecords.status, 'success'),
              gte(withdrawalRecords.createdAt, startDate),
              lte(withdrawalRecords.createdAt, endDate)
            )
          );
        
        const withdrawal = userWithdrawalRecords.reduce((sum, record) => 
          sum + parseFloat(record.amount), 0
        ).toFixed(2);
        
        return { user, recharge, withdrawal };
      })
    );
    
    // 计算总计
    const totalRecharge = memberStats.reduce((sum, stat) => 
      sum + parseFloat(stat.recharge), 0
    ).toFixed(2);
    
    const totalWithdrawal = memberStats.reduce((sum, stat) => 
      sum + parseFloat(stat.withdrawal), 0
    ).toFixed(2);
    
    return {
      totalMembers: teamMembers.length,
      totalRecharge,
      totalWithdrawal,
      memberStats
    };
  }

  async getUserByInviteCode(inviteCode: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.inviteCode, inviteCode))
      .limit(1);
    return user;
  }
}

export const storage = new DatabaseStorage();