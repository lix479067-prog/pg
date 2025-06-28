import { 
  users, games, gameRounds, userSessions, gameSettings,
  type User, type InsertUser, type Game, type InsertGame, 
  type GameRound, type InsertGameRound, type UserSession, type GameSetting 
} from "@shared/schema";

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
        name: "龙之宝藏",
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
      await this.createGame(gameData);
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
      balance: "1000.00",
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
}

export const storage = new MemStorage();
