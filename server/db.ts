import pkg from 'pg';
const { Pool } = pkg;
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// 使用标准 PostgreSQL 连接池
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 20, // 增加最大连接数
  idleTimeoutMillis: 30000, // 增加空闲超时时间到30秒
  connectionTimeoutMillis: 10000, // 连接超时10秒
});

// 添加错误处理
pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err);
});

export const db = drizzle(pool, { schema, logger: false });