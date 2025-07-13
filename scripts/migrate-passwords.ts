import { db } from "../server/db";
import { users } from "../shared/schema";
import bcryptjs from "bcryptjs";
import crypto from "crypto";
import { eq } from "drizzle-orm";

async function migratePasswords() {
  console.log("开始密码迁移...");

  try {
    // 获取所有用户
    const allUsers = await db.select().from(users);
    
    let migratedCount = 0;
    let bcryptCount = 0;
    let sha256Count = 0;
    let plainTextCount = 0;

    for (const user of allUsers) {
      const password = user.password;
      
      // 检查密码格式
      if (password.startsWith('$2a$') || password.startsWith('$2b$')) {
        // 已经是 bcrypt 格式
        bcryptCount++;
        console.log(`用户 ${user.username} (ID: ${user.id}) - 已经是 bcrypt 格式`);
      } else if (password.length === 64 && /^[a-f0-9]+$/.test(password)) {
        // SHA256 格式（64个十六进制字符）
        sha256Count++;
        console.log(`用户 ${user.username} (ID: ${user.id}) - SHA256 格式，将在用户登录时自动升级`);
      } else {
        // 明文密码
        plainTextCount++;
        console.log(`用户 ${user.username} (ID: ${user.id}) - 明文密码，正在迁移...`);
        
        // 将明文密码转换为 bcrypt
        const hashedPassword = await bcryptjs.hash(password, 10);
        
        // 更新数据库
        await db.update(users)
          .set({ password: hashedPassword })
          .where(eq(users.id, user.id));
        
        migratedCount++;
        console.log(`✓ 用户 ${user.username} 密码已迁移到 bcrypt`);
      }
    }

    console.log("\n密码迁移完成！");
    console.log(`总用户数: ${allUsers.length}`);
    console.log(`bcrypt 格式: ${bcryptCount}`);
    console.log(`SHA256 格式: ${sha256Count} (将在登录时自动升级)`);
    console.log(`明文密码: ${plainTextCount}`);
    console.log(`已迁移: ${migratedCount}`);
    
  } catch (error) {
    console.error("密码迁移失败:", error);
    process.exit(1);
  }
  
  process.exit(0);
}

// 运行迁移
migratePasswords();