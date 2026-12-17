import { pool } from '../lib/db.mjs';
import { slugOf } from '../lib/slug.mjs';

export default async function handler(req, res) {
  try {
    const origin = 'https://' + req.headers.host;
    const r = await pool.query(`SELECT id,name,created_at FROM listings WHERE status='approved' ORDER BY created_at DESC LIMIT 5000`);
    const day = (d) => new Date(d).toISOString().slice(0, 10);
    const urls = [`<url><loc>${origin}/</loc><priority>1.0</priority></url>`, `<url><loc>${origin}/browse</loc><priority>0.8</priority></url>`]
      .concat(r.rows.map((l) => `<url><loc>${origin}/software/${slugOf(l)}</loc><lastmod>${day(l.created_at)}</lastmod><priority>0.6</priority></url>`));
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  } catch (e) {
    console.error(e);
    res.status(500).send('Error');
  }
}
