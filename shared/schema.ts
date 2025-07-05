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

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  balance: decimal("balance", { precision: 10, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'slot' | 'fishing'
  category: text("category").notNull(), // 'pg' | 'wg' | 'ag'
  rtp: decimal("rtp", { precision: 5, scale: 2 }).notNull(), // Return to Player percentage
  minBet: decimal("min_bet", { precision: 10, scale: 2 }).default("1.00"),
  maxBet: decimal("max_bet", { precision: 10, scale: 2 }).default("100.00"),
  isActive: boolean("is_active").default(true),
  imageUrl: text("image_url"),
});

export const gameRounds = pgTable("game_rounds", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  gameId: integer("game_id").references(() => games.id).notNull(),
  betAmount: decimal("bet_amount", { precision: 10, scale: 2 }).notNull(),
  winAmount: decimal("win_amount", { precision: 10, scale: 2 }).default("0.00"),
  result: text("result"), // JSON string containing game result
  timestamp: timestamp("timestamp").defaultNow(),
});

export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const gameSettings = pgTable("game_settings", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id").references(() => games.id).notNull(),
  setting: text("setting").notNull(), // setting name
  value: text("value").notNull(), // setting value
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertGameRoundSchema = createInsertSchema(gameRounds).pick({
  gameId: true,
  betAmount: true,
});

export const insertGameSchema = createInsertSchema(games).omit({
  id: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Game = typeof games.$inferSelect;
export type InsertGame = z.infer<typeof insertGameSchema>;
export type GameRound = typeof gameRounds.$inferSelect;
export type InsertGameRound = z.infer<typeof insertGameRoundSchema>;
export type UserSession = typeof userSessions.$inferSelect;
export type GameSetting = typeof gameSettings.$inferSelect;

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

export type RechargeRecord = typeof rechargeRecords.$inferSelect;
export type CreditHistory = typeof creditHistory.$inferSelect;
