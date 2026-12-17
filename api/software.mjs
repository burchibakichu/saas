import { pool } from '../lib/db.mjs';
import { slugOf } from '../lib/slug.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const mono = (n) => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase(); };
const icClass = (n) => 'ic-' + ([...String(n || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 4);
const HEAD = '<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@500;600;700&family=Hanken+Grotesk:wght@400;500;600&display=swap"><link rel="stylesheet" href="/css/styles.css"><link rel="stylesheet" href="/css/market.css">';
const TOP = '<a class="skip" href="#main">Skip to content</a><header><a class="logo" href="/">Softshelf</a><nav aria-label="Main"><a href="/browse">Browse</a><span id="nav-auth"></span></nav></header>';
const FOOT = '<footer><div><a class="logo" href="/">Softshelf</a><p>The marketplace for business software.</p></div><nav aria-label="Explore"><strong>Explore</strong><ul><li><a href="/browse">Browse software</a></li><li><a href="/join">List your software</a></li><li><a href="/login">Seller log in</a></li></ul></nav></footer><script src="/js/app.js" defer></script>';

const page = ({ title, desc, canonical, robots, id, ld, body }) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="canonical" href="${esc(canonical)}"><meta name="robots" content="${robots}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(canonical)}"><meta name="theme-color" content="#14231f">${HEAD}${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head><body data-page="ssr" data-id="${id || ''}">${TOP}${body}${FOOT}</body></html>`;

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    const origin = 'https://' + req.headers.host;
    const id = parseInt(String(req.query.slug || '').split('-')[0], 10) || 0;
    const r = await pool.query(
      `SELECT l.id,l.name,l.tagline,l.description,l.category,l.price,l.website_url,s.company
       FROM listings l JOIN sellers s ON s.id=l.seller_id WHERE l.id=$1 AND l.status='approved'`, [id]);
    const l = r.rows[0];
    if (!l) {
      return res.status(404).send(page({ title: 'Software not found | Softshelf', desc: 'This listing does not exist.', canonical: origin + '/browse', robots: 'noindex',
        body: '<main id="main"><section class="stop hero"><h1>That listing isn’t here</h1><p class="sub">It may have been removed or is still waiting for review.</p><a class="btn" href="/browse">Browse all software</a></section></main>' }));
    }
    const canonical = `${origin}/software/${slugOf(l)}`;
    const body = `<main id="main"><section class="stop hero"><p class="kicker">${esc(l.category)}</p><div class="app-head"><span class="app-icon lg ${icClass(l.name)}" aria-hidden="true">${esc(mono(l.name))}</span><h1>${esc(l.name)}</h1></div><p class="sub">${esc(l.tagline)}</p>
<p><strong>${esc(l.price)}</strong> &middot; by ${esc(l.company)}</p><div class="desc">${esc(l.description)}</div>
<p>${l.website_url ? `<a class="btn" href="${esc(l.website_url)}" rel="nofollow noopener" target="_blank">Visit website</a> ` : ''}<a class="btn" href="/browse">Back to all software</a></p></section>
<section class="stop"><h2>Message the seller</h2><form class="stack" id="contact"><input type="hidden" name="listing_id">
<div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
<label>Your name<input name="name" required maxlength="100" autocomplete="name"></label>
<label>Your email<input type="email" name="email" required autocomplete="email"></label>
<label>Message<textarea name="message" rows="5" required minlength="10" maxlength="2000"></textarea></label>
<button class="btn" type="submit">Send message</button></form><p class="msg" role="status"></p></section></main>`;
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).send(page({
      title: cut(`${l.name}: ${l.category} Software | Softshelf`, 60),
      desc: cut(`${l.tagline}. ${l.description}`.replace(/\s+/g, ' '), 155),
      canonical, robots: 'index, follow, max-image-preview:large', id: l.id, body,
      ld: { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: l.name, description: l.tagline, applicationCategory: 'BusinessApplication', url: canonical, publisher: { '@type': 'Organization', name: l.company } }
    }));
  } catch (e) {
    console.error(e);
    return res.status(500).send('<!DOCTYPE html><title>Error</title><p>Something went wrong. Please try again.</p>');
  }
}
