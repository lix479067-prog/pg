import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  boolean,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// 代理账户表
export const agents = pgTable("agents", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  inviteCode: varchar("invite_code", { length: 10 }).notNull().unique(), // 邀请码
  status: varchar("status", { length: 20 }).notNull().default("active"), // active, inactive
  createdAt: timestamp("created_at").defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  balance: decimal("balance", { precision: 10, scale: 2 }).default("0.00"),
  agentId: integer("agent_id").references(() => agents.id), // 所属代理ID
  inviteCode: varchar("invite_code", { length: 10 }), // 注册时使用的邀请码
  createdAt: timestamp("created_at").defaultNow(),
});

// Game tables removed for external game integration

export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Game settings table removed for external game integration

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertAgentSchema = createInsertSchema(agents).pick({
  username: true,
  password: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type UserSession = typeof userSessions.$inferSelect;
export type Agent = typeof agents.$inferSelect;
export type InsertAgent = z.infer<typeof insertAgentSchema>;

// 充值记录表
export const rechargeRecords = pgTable("recharge_records", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 50 }), // 支付方式：alipay, wechat, bank等
  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, success, failed
  transactionId: varchar("transaction_id", { length: 100 }), // 外部交易号
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// 积分变动记录表
export const creditHistory = pgTable("credit_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(), // 正数为增加，负数为减少
  type: varchar("type", { length: 50 }).notNull(), // recharge, bonus, game_win, game_loss, withdrawal等
  description: text("description"),
  balanceBefore: decimal("balance_before", { precision: 10, scale: 2 }).notNull(),
  balanceAfter: decimal("balance_after", { precision: 10, scale: 2 }).notNull(),
  relatedId: integer("related_id"), // 关联的记录ID（如gameRoundId, rechargeId等）
  createdAt: timestamp("created_at").defaultNow(),
});

// 提现记录表
export const withdrawalRecords = pgTable("withdrawal_records", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  withdrawalMethod: varchar("withdrawal_method", { length: 50 }), // bank, alipay, wechat等
  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, success, failed
  transactionId: varchar("transaction_id", { length: 100 }), // 外部交易号
  bankAccount: varchar("bank_account", { length: 100 }), // 银行账号或支付宝账号
  bankName: varchar("bank_name", { length: 100 }), // 银行名称
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export type RechargeRecord = typeof rechargeRecords.$inferSelect;
export type WithdrawalRecord = typeof withdrawalRecords.$inferSelect;
export type CreditHistory = typeof creditHistory.$inferSelect;

// 游戏交易记录表
export const gameTransactions = pgTable("game_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  userCode: varchar("user_code", { length: 255 }).notNull(),
  vendorCode: varchar("vendor_code", { length: 255 }).notNull(),
  gameCode: varchar("game_code", { length: 255 }).notNull(),
  gameName: varchar("game_name", { length: 255 }),
  historyId: varchar("history_id", { length: 255 }).notNull(),
  roundId: varchar("round_id", { length: 255 }).notNull(),
  gameType: integer("game_type").notNull(), // 1: Casino, 2: Slot, 3: Other, 4: Fishing
  transactionCode: varchar("transaction_code", { length: 255 }).unique().notNull(),
  isFinished: boolean("is_finished").default(false).notNull(),
  isCanceled: boolean("is_canceled").default(false).notNull(),
  amount: decimal("amount", { precision: 20, scale: 2 }).notNull(),
  beforeBalance: decimal("before_balance", { precision: 20, scale: 2 }).notNull(),
  afterBalance: decimal("after_balance", { precision: 20, scale: 2 }).notNull(),
  detail: text("detail"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export type GameTransaction = typeof gameTransactions.$inferSelect;

// 用户游戏映射表 - 关键表，用于关联平台用户和游戏用户
export const userGameMapping = pgTable("user_game_mapping", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  username: varchar("username", { length: 255 }).notNull(),
  gameUserCode: varchar("game_user_code", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UserGameMapping = typeof userGameMapping.$inferSelect;
export type InsertGameTransaction = typeof gameTransactions.$inferInsert;

// 客服设置表
export const customerServiceSettings = pgTable("customer_service_settings", {
  id: serial("id").primaryKey(),
  onlineServiceUrl: varchar("online_service_url", { length: 500 }), // 在线客服链接
  telegramUrl: varchar("telegram_url", { length: 500 }), // 电报客服链接
  serviceContent: text("service_content"), // 客服内容描述
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type CustomerServiceSettings = typeof customerServiceSettings.$inferSelect;
export type InsertCustomerServiceSettings = typeof customerServiceSettings.$inferInsert;

// 充值设置表
export const rechargeSettings = pgTable("recharge_settings", {
  id: serial("id").primaryKey(),
  rechargeContent: text("recharge_content"), // 充值内容描述
  trc20Address: varchar("trc20_address", { length: 500 }), // TRC20 USDT地址
  isRechargeEnabled: boolean("is_recharge_enabled").notNull().default(true), // 充值开关
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type RechargeSettings = typeof rechargeSettings.$inferSelect;
export type InsertRechargeSettings = typeof rechargeSettings.$inferInsert;

// 待确认充值订单表
export const pendingRechargeOrders = pgTable("pending_recharge_orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  originalAmount: decimal("original_amount", { precision: 10, scale: 2 }).notNull(),
  finalAmount: decimal("final_amount", { precision: 10, scale: 3 }).notNull(),
  trc20Address: varchar("trc20_address", { length: 255 }).notNull(),
  status: varchar("status", { length: 50 }).default('pending').notNull(), // pending, confirmed, expired
  transactionHash: varchar("transaction_hash", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow(),
  confirmedAt: timestamp("confirmed_at"),
  expiredAt: timestamp("expired_at")
});

export type PendingRechargeOrder = typeof pendingRechargeOrders.$inferSelect;
export type InsertPendingRechargeOrder = typeof pendingRechargeOrders.$inferInsert;

// 活动设置表
export const activitySettings = pgTable("activity_settings", {
  id: serial("id").primaryKey(),
  image1Url: text("image1_url"),
  image2Url: text("image2_url"),
  image3Url: text("image3_url"),
  title: varchar("title", { length: 255 }),
  description: text("description"),
  buttonText: varchar("button_text", { length: 100 }).default("敬请期待"),
  isActive: boolean("is_active").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type ActivitySettings = typeof activitySettings.$inferSelect;
export type InsertActivitySettings = typeof activitySettings.$inferInsert;
