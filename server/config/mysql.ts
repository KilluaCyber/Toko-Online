import mysql from 'mysql2/promise';
import { ENV } from './env.ts';

let pool: mysql.Pool | null = null;

export function hasMySqlEnv(): boolean {
  return Boolean(ENV.DB_HOST && ENV.DB_USER && ENV.DB_NAME);
}

export function getMySqlPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: ENV.DB_HOST,
      port: ENV.DB_PORT,
      user: ENV.DB_USER,
      password: ENV.DB_PASSWORD,
      database: ENV.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      decimalNumbers: true,
      timezone: 'Z',
    });
  }
  return pool;
}

export async function testMySqlConnection(): Promise<boolean> {
  if (!hasMySqlEnv()) return false;
  try {
    const p = getMySqlPool();
    const conn = await p.getConnection();
    await conn.ping();
    conn.release();
    return true;
  } catch {
    return false;
  }
}
