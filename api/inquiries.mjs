import { pool } from '../lib/db.mjs';
import { read } from '../lib/auth.mjs';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (v, n) => String(v ?? '').trim().slice(0, n);

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      const b = req.body || {};
      if (b.website) return res.status(201).json({ ok: true }); // honeypot: bots fill this hidden field
      const name = str(b.name, 100), email = str(b.email, 254).toLowerCase(), message = str(b.message, 2000), lid = Number(b.listing_id) || 0;
      if (!name || !EMAIL.test(email) || message.length < 10 || !lid)
        return res.status(400).json({ error: 'Enter your name, a valid email and a message of 10+ characters.' });
      const l = await pool.query(`SELECT id,seller_id FROM listings WHERE id=$1 AND status='approved'`, [lid]);
      if (!l.rows[0]) return res.status(404).json({ error: 'Listing not found.' });
      const recent = await pool.query(`SELECT count(*)::int AS n FROM inquiries WHERE email=$1 AND created_at > now() - interval '1 hour'`, [email]);
      if (recent.rows[0].n >= 5) return res.status(429).json({ error: 'Too many messages. Please try again later.' });
      await pool.query('INSERT INTO inquiries (listing_id,seller_id,name,email,message) VALUES ($1,$2,$3,$4,$5)', [lid, l.rows[0].seller_id, name, email, message]);
      return res.status(201).json({ ok: true });
    }
    const s = read(req);
    if (!s) return res.status(401).json({ error: 'Log in first.' });
    if (req.method === 'GET') {
      const r = await pool.query(
        `SELECT i.id,i.name,i.email,i.message,i.is_read,i.created_at,l.name AS listing_name
         FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE i.seller_id=$1 ORDER BY i.created_at DESC LIMIT 100`, [s.id]);
      return res.json({ inquiries: r.rows });
    }
    if (req.method === 'PATCH') {
      await pool.query('UPDATE inquiries SET is_read=true WHERE id=$1 AND seller_id=$2', [Number(req.query.id) || 0, s.id]);
      return res.json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
