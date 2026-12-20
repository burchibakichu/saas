import { pool } from '../lib/db.mjs';
import { read } from '../lib/auth.mjs';

const adminEmails = () =>
  (process.env.ADMIN_EMAILS || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);

async function isAdmin(s) {
  const list = adminEmails();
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
      if (req.query.users === '1') {
        const list = adminEmails();
        const r = await pool.query(
          `SELECT s.id,s.company,s.email,s.created_at,s.last_login_at,COUNT(l.id)::int AS listing_count
           FROM sellers s LEFT JOIN listings l ON l.seller_id=s.id
           GROUP BY s.id ORDER BY s.created_at DESC LIMIT 200`);
        const users = r.rows.map((u) => ({ ...u, is_admin: list.includes(String(u.email || '').toLowerCase()) }));
        return res.json({ users });
      }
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
    if (req.method === 'DELETE') {
      const uid = Number(req.query.user) || 0;
      if (!uid) return res.status(400).json({ error: 'Invalid user id.' });
      if (uid === Number(s.id)) return res.status(400).json({ error: 'You cannot remove your own account.' });
      const r = await pool.query('SELECT id,email FROM sellers WHERE id=$1', [uid]);
      if (!r.rows[0]) return res.status(404).json({ error: 'User not found.' });
      if (adminEmails().includes(String(r.rows[0].email || '').toLowerCase())) {
        return res.status(403).json({ error: 'Admin accounts cannot be removed.' });
      }
      await pool.query('DELETE FROM sellers WHERE id=$1', [uid]);
      return res.json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
