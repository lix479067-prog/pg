import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;
// 优化连接配置，避免连接问题
neonConfig.poolQueryViaFetch = true;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// 优化连接池配置
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 20, // 增加最大连接数
  idleTimeoutMillis: 30000, // 增加空闲超时时间到30秒
  connectionTimeoutMillis: 10000, // 连接超时10秒
  maxUses: 10000, // 每个连接最多使用10000次
  allowExitOnIdle: true // 允许空闲时退出
});

// 添加错误处理
pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err);
});

export const db = drizzle({ client: pool, schema });