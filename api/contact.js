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

  const name = clean(body.name, 100);
  const email = clean(body.email, 254);
  const message = clean(body.message, 2000);

  if (!name || !EMAIL.test(email) || message.length < 10) {
    return res.status(400).json({ error: 'Fill in your name, a valid email and a message of 10+ characters.' });
  }

  try {
    await pool.query('INSERT INTO contacts (name, email, message) VALUES ($1, $2, $3)', [name, email, message]);
    return res.status(201).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
}
