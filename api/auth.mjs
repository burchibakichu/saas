import { pool } from '../lib/db.mjs';
import { hash, verify, sign, read, setCookie, clearCookie } from '../lib/auth.mjs';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const s = read(req);
      if (!s) return res.json({ seller: null });
      const r = await pool.query('SELECT id, company FROM sellers WHERE id = $1', [s.id]);
      if (!r.rows[0]) { clearCookie(res); return res.json({ seller: null }); }
      return res.json({ seller: r.rows[0] });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
    const action = req.query.action, b = req.body || {};
    if (action === 'logout') { clearCookie(res); return res.json({ ok: true }); }

    const email = String(b.email || '').trim().toLowerCase().slice(0, 254);
    const pw = String(b.password || '').slice(0, 200);

    if (action === 'register') {
      const company = String(b.company || '').trim().slice(0, 100);
      if (!company || !EMAIL.test(email) || pw.length < 8)
        return res.status(400).json({ error: 'Enter a company name, a valid email and a password of 8+ characters.' });
      const r = await pool.query(
        'INSERT INTO sellers (company,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id',
        [company, email, hash(pw)]);
      if (!r.rows[0]) return res.status(409).json({ error: 'That email is already registered. Try logging in.' });
      setCookie(res, sign({ id: r.rows[0].id, company }));
      return res.status(201).json({ ok: true });
    }
    if (action === 'login') {
      const r = await pool.query('SELECT id,company,password_hash FROM sellers WHERE email=$1', [email]);
      const s = r.rows[0];
      if (!s || !verify(pw, s.password_hash)) return res.status(401).json({ error: 'Wrong email or password.' });
      await pool.query('UPDATE sellers SET last_login_at = now() WHERE id = $1', [s.id]);
      setCookie(res, sign({ id: s.id, company: s.company }));
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'Unknown action.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
