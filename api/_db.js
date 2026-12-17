import pg from 'pg';

const globalForPg = globalThis;

export const pool =
  globalForPg.__pgPool ??
  new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 5000
  });

if (!globalForPg.__pgPool) {
  pool.on('error', (e) => console.error('pg pool error', e.message));
  globalForPg.__pgPool = pool;
}

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const clean = (v, max) => String(v ?? '').trim().slice(0, max);

export function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}');
  }
  return req.body;
}
