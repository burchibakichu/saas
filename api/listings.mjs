import { pool } from '../lib/db.mjs';
import { read } from '../lib/auth.mjs';
const CATS = ['Productivity', 'Finance', 'Marketing', 'Developer tools', 'HR & hiring', 'Design', 'Sales & CRM', 'Other'];
const str = (v, n) => String(v ?? '').trim().slice(0, n);

function parseListing(b = {}) {
  const d = {
    name: str(b.name, 80),
    tagline: str(b.tagline, 140),
    description: str(b.description, 3000),
    category: str(b.category, 40),
    price: str(b.price, 40),
    url: str(b.website_url, 300)
  };
  if (d.name.length < 2 || d.tagline.length < 5 || d.description.length < 20 || !d.price || !CATS.includes(d.category)) {
    return { error: 'Fill every field. The description needs at least 20 characters.' };
  }
  if (d.url && !/^https?:\/\//i.test(d.url)) {
    return { error: 'Website must start with http:// or https://' };
  }
  return { data: d };
}

export default async function handler(req, res) {
  try {
    const s = read(req);
    if (req.method === 'GET') {
      const { id, mine, q, category } = req.query;
      if (mine) {
        if (!s) return res.status(401).json({ error: 'Log in first.' });
        const r = await pool.query(
          'SELECT id,name,tagline,description,category,price,website_url,status FROM listings WHERE seller_id=$1 ORDER BY created_at DESC',
          [s.id]
        );
        return res.json({ listings: r.rows });
      }
      if (id) {
        const r = await pool.query(
          `SELECT l.id,l.name,l.tagline,l.description,l.category,l.price,l.website_url,s.company
           FROM listings l JOIN sellers s ON s.id=l.seller_id WHERE l.id=$1 AND l.status='approved'`, [Number(id) || 0]);
        if (!r.rows[0]) return res.status(404).json({ error: 'Listing not found.' });
        return res.json({ listing: r.rows[0] });
      }
      const p = []; let where = `WHERE l.status='approved'`;
      if (q) { p.push(`%${str(q, 60)}%`); where += ` AND (l.name ILIKE $${p.length} OR l.tagline ILIKE $${p.length} OR l.description ILIKE $${p.length})`; }
      if (category) { p.push(str(category, 40)); where += ` AND l.category=$${p.length}`; }
      const r = await pool.query(
        `SELECT l.id,l.name,l.tagline,l.category,l.price,s.company
         FROM listings l JOIN sellers s ON s.id=l.seller_id ${where} ORDER BY l.created_at DESC LIMIT 60`, p);
      res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
      return res.json({ listings: r.rows });
    }

    if (!s) return res.status(401).json({ error: 'Log in first.' });

    if (req.method === 'POST') {
      const { data: d, error } = parseListing(req.body);
      if (error) return res.status(400).json({ error });
      const r = await pool.query(
        'INSERT INTO listings (seller_id,name,tagline,description,category,price,website_url) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
        [s.id, d.name, d.tagline, d.description, d.category, d.price, d.url || null]);
      return res.status(201).json({ id: r.rows[0].id });
    }
    if (req.method === 'PATCH') {
      const id = Number(req.query.id) || 0;
      const { data: d, error } = parseListing(req.body);
      if (error) return res.status(400).json({ error });
      const r = await pool.query(
        'UPDATE listings SET name=$1,tagline=$2,description=$3,category=$4,price=$5,website_url=$6 WHERE id=$7 AND seller_id=$8',
        [d.name, d.tagline, d.description, d.category, d.price, d.url || null, id, s.id]);
      if (!r.rowCount) return res.status(404).json({ error: 'Listing not found.' });
      return res.json({ ok: true });
    }
    if (req.method === 'DELETE') {
      await pool.query('DELETE FROM listings WHERE id=$1 AND seller_id=$2', [Number(req.query.id) || 0, s.id]);
      return res.json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
