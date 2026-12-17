import pg from 'pg';
const { Pool } = pg;
// Reuses one small pool per serverless instance. Accepts either variable name Vercel/Neon may have set.
export const pool = globalThis.__pool ??= new Pool({
  connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
  max: 2,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 8000
});
