import { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

// 密码哈希函数
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

// 密码比较函数
export async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// 生成邀请码
export function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// 扩展Request类型
declare global {
  namespace Express {
    interface Request {
      agent?: { id: number };
    }
  }
}

// 代理认证中间件
export const isAgentAuthenticated = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session?.agentId) {
    return res.status(401).json({ message: "未登录" });
  }
  req.agent = { id: req.session.agentId };
  next();
};

// 设置代理认证路由
export function setupAgentAuth(app: Express) {
  // 代理注册（仅管理员可用）
  app.post("/api/agent/register", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "请输入用户名和密码" });
      }
      
      // 检查用户名是否已存在
      const existingAgent = await storage.getAgentByUsername(username);
      if (existingAgent) {
        return res.status(400).json({ message: "用户名已存在" });
      }
      
      // 生成唯一邀请码
      const inviteCode = generateInviteCode();
      
      // 哈希密码
      const hashedPassword = await hashPassword(password);
      
      // 创建代理
      const agent = await storage.createAgent({
        username,
        password: hashedPassword,
        inviteCode,
      });
      
      res.json({
        id: agent.id,
        username: agent.username,
        inviteCode: agent.inviteCode,
        status: agent.status,
      });
    } catch (error) {
      console.error("创建代理失败:", error);
      res.status(500).json({ message: "创建代理失败" });
    }
  });
  
  // 代理修改密码
  app.put("/api/agent/change-password", isAgentAuthenticated, async (req, res) => {
    try {
      const { oldPassword, newPassword } = req.body;
      
      if (!oldPassword || !newPassword) {
        return res.status(400).json({ message: "请输入旧密码和新密码" });
      }
      
      if (newPassword.length < 6) {
        return res.status(400).json({ message: "新密码至少需要6个字符" });
      }
      
      const agent = await storage.getAgent(req.agent!.id);
      if (!agent) {
        return res.status(404).json({ message: "代理不存在" });
      }
      
      // 验证旧密码
      const isValidOldPassword = await comparePasswords(oldPassword, agent.password);
      if (!isValidOldPassword) {
        return res.status(400).json({ message: "旧密码错误" });
      }
      
      // 哈希新密码
      const hashedNewPassword = await hashPassword(newPassword);
      
      // 更新密码
      await storage.updateAgentPassword(req.agent!.id, hashedNewPassword);
      
      res.json({ message: "密码修改成功" });
    } catch (error) {
      console.error("修改密码失败:", error);
      res.status(500).json({ message: "修改密码失败" });
    }
  });
  
  // 代理登录
  app.post("/api/agent/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "请输入用户名和密码" });
      }
      
      const agent = await storage.getAgentByUsername(username);
      if (!agent) {
        return res.status(401).json({ message: "用户名或密码错误" });
      }
      
      if (agent.status !== 'active') {
        return res.status(403).json({ message: "账户已被禁用" });
      }
      
      const isValid = await comparePasswords(password, agent.password);
      if (!isValid) {
        return res.status(401).json({ message: "用户名或密码错误" });
      }
      
      // 设置session
      req.session.agentId = agent.id;
      
      // 确保session保存后再响应
      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({ message: "登录失败" });
        }
        
        res.json({
          id: agent.id,
          username: agent.username,
          inviteCode: agent.inviteCode,
        });
      });
    } catch (error) {
      console.error("代理登录失败:", error);
      res.status(500).json({ message: "登录失败" });
    }
  });
  
  // 代理登出
  app.post("/api/agent/logout", (req, res) => {
    req.session.agentId = undefined;
    req.session.save((err) => {
      if (err) {
        console.error('Session save error during logout:', err);
      }
      res.json({ success: true });
    });
  });
  
  // 获取当前代理信息
  app.get("/api/agent/me", isAgentAuthenticated, async (req, res) => {
    try {
      const agent = await storage.getAgent(req.agent!.id);
      if (!agent) {
        return res.status(404).json({ message: "代理不存在" });
      }
      
      res.json({
        id: agent.id,
        username: agent.username,
        inviteCode: agent.inviteCode,
      });
    } catch (error) {
      console.error("获取代理信息失败:", error);
      res.status(500).json({ message: "获取信息失败" });
    }
  });
  
  // 获取团队统计
  app.get("/api/agent/team-stats", isAgentAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      // 解析日期范围
      const dateRange = {
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined
      };
      
      const stats = await storage.getAgentTeamStats(req.agent!.id, dateRange);
      
      res.json(stats);
    } catch (error) {
      console.error("获取团队统计失败:", error);
      res.status(500).json({ message: "获取统计失败" });
    }
  });
  
  // 获取团队成员列表
  app.get("/api/agent/team-members", isAgentAuthenticated, async (req, res) => {
    try {
      const members = await storage.getAgentTeamMembers(req.agent!.id);
      
      // 获取每个成员的充值、提现总额和游戏余额
      const membersWithStats = await Promise.all(
        members.map(async (member) => {
          const totalRecharge = await storage.getTotalRecharge(member.id);
          const totalWithdrawal = await storage.getTotalWithdrawal(member.id);
          
          // 获取游戏余额
          let gameBalance = "0.00";
          try {
            const { getGameBalance } = await import('./transferAPI.js');
            const balance = await getGameBalance(member.username);
            gameBalance = balance.toFixed(2);
          } catch (error) {
            console.error(`获取用户 ${member.username} 游戏余额失败:`, error);
          }
          
          return {
            ...member,
            totalRecharge,
            totalWithdrawal,
            gameBalance,
            totalBalance: (parseFloat(member.balance) + parseFloat(gameBalance)).toFixed(2),
          };
        })
      );
      
      res.json(membersWithStats);
    } catch (error) {
      console.error("获取团队成员失败:", error);
      res.status(500).json({ message: "获取成员列表失败" });
    }
  });
}