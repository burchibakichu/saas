import { pool } from '../lib/db.mjs';
import { read } from '../lib/auth.mjs';

async function isAdmin(s) {
  const list = (process.env.ADMIN_EMAILS || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  if (!list.length) return false;
  const r = await pool.query('SELECT email FROM sellers WHERE id=$1', [s.id]);
  return !!r.rows[0] && list.includes(r.rows[0].email);
}

export default async function handler(req, res) {
  try {
    const s = read(req);
    if (!s) return res.status(401).json({ error: 'Log in first.' });
    if (!(await isAdmin(s))) return res.status(403).json({ error: 'Admins only. Add your login email to ADMIN_EMAILS in Vercel.' });
    if (req.method === 'GET') {
      const r = await pool.query(
        `SELECT l.id,l.name,l.tagline,l.description,l.category,l.price,s.company
         FROM listings l JOIN sellers s ON s.id=l.seller_id WHERE l.status='pending' ORDER BY l.created_at ASC LIMIT 100`);
      return res.json({ listings: r.rows });
    }
    if (req.method === 'PATCH') {
      const st = req.query.status;
      if (!['approved', 'rejected'].includes(st)) return res.status(400).json({ error: 'Bad status.' });
      await pool.query(`UPDATE listings SET status=$1 WHERE id=$2 AND status='pending'`, [st, Number(req.query.id) || 0]);
      return res.json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
