import { pool, EMAIL, clean, parseBody } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  let body;
  try {
    body = parseBody(req);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON.' });
  }

  const email = clean(body.email, 254).toLowerCase();
  if (!EMAIL.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  try {
    await pool.query('INSERT INTO leads (email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [email]);
    return res.status(201).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
