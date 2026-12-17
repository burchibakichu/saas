import crypto from 'node:crypto';
const secret = () => process.env.SESSION_SECRET || 'dev-only-secret-change-me';
const mac = (body) => crypto.createHmac('sha256', secret()).update(body).digest('base64url');

export function hash(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
}
export function verify(pw, stored) {
  const [salt, h] = String(stored).split(':');
  if (!salt || !h) return false;
  const a = crypto.scryptSync(pw, salt, 64), b = Buffer.from(h, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export function sign(data) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + 7 * 864e5 })).toString('base64url');
  return `${body}.${mac(body)}`;
}
export function read(req) {
  const m = /(?:^|; )sid=([^;]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const [body, sig] = m[1].split('.');
  if (!body || !sig) return null;
  const ok = mac(body);
  if (sig.length !== ok.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(ok))) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url')); return p.exp > Date.now() ? p : null; }
  catch { return null; }
}
const cookie = (v, age) => `sid=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;
export const setCookie = (res, token) => res.setHeader('Set-Cookie', cookie(token, 604800));
export const clearCookie = (res) => res.setHeader('Set-Cookie', cookie('', 0));
