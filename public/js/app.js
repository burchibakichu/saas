const $ = (s) => document.querySelector(s);
const h = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? (e.textContent = v) : e.setAttribute(a, v); e.append(...k.flat()); return e; };
async function api(u, o) {
  const r = await fetch(u, o ? { method: o.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body || {}) } : undefined);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong.');
  return d;
}
const say = (t) => { const m = $('.msg'); if (m) m.textContent = t; };
const rows = (l) => l.map((x) => h('a', { class: 'row item', href: '/listing?id=' + x.id },
  h('div', {}, h('h3', { text: x.name }), h('p', { text: x.tagline + ' · ' + x.company })),
  h('div', { class: 'meta' }, h('span', { text: x.category }), h('strong', { text: x.price }))));

async function nav() {
  let me = null;
  try { me = (await api('/api/auth')).seller; } catch {}
  $('#nav-auth').replaceChildren(...(me
    ? [h('a', { href: '/dashboard', text: 'Dashboard' }), h('a', { href: '#', id: 'out', text: 'Log out' })]
    : [h('a', { href: '/login', text: 'Log in' }), h('a', { href: '/join', class: 'btn', text: 'List your software' })]));
  const out = $('#out');
  if (out) out.addEventListener('click', async (e) => { e.preventDefault(); await api('/api/auth?action=logout', { method: 'POST' }); location.href = '/'; });
  return me;
}

const pages = {
  async home() {
    try {
      const d = await api('/api/listings');
      $('#latest').replaceChildren(...(d.listings.length ? rows(d.listings.slice(0, 6)) : [h('p', { text: 'No software listed yet. Be the first to list yours.' })]));
    } catch (e) { say(e.message); }
  },
  async browse() {
    const f = $('#filters'), p = new URLSearchParams(location.search);
    f.q.value = p.get('q') || ''; f.category.value = p.get('category') || '';
    const run = async () => {
      try {
        const d = await api('/api/listings?' + new URLSearchParams({ q: f.q.value, category: f.category.value }));
        $('#count').textContent = d.listings.length + (d.listings.length === 1 ? ' result' : ' results');
        $('#results').replaceChildren(...rows(d.listings));
      } catch (e) { say(e.message); }
    };
    f.addEventListener('submit', (e) => { e.preventDefault(); run(); });
    run();
  },
  async listing() {
    try {
      const { listing: l } = await api('/api/listings?id=' + encodeURIComponent(new URLSearchParams(location.search).get('id') || ''));
      document.title = l.name + ' | Softshelf';
      $('#name').textContent = l.name; $('#tagline').textContent = l.tagline; $('#cat').textContent = l.category;
      $('#price').textContent = l.price; $('#company').textContent = l.company; $('#desc').textContent = l.description;
      if (l.website_url) { const a = $('#site'); a.href = l.website_url; a.hidden = false; }
    } catch (e) { $('#name').textContent = 'Listing not found'; $('#tagline').textContent = e.message; }
  },
  async auth() {
    const a = $('#auth');
    a.addEventListener('submit', async (e) => {
      e.preventDefault(); say('Please wait…');
      try { await api('/api/auth?action=' + a.dataset.action, { method: 'POST', body: Object.fromEntries(new FormData(a)) }); location.href = '/dashboard'; }
      catch (x) { say(x.message); }
    });
  },
  async dashboard(me) {
    if (!me) { location.href = '/login'; return; }
    $('#who').textContent = me.company;
    const load = async () => {
      const d = await api('/api/listings?mine=1');
      $('#mine').replaceChildren(...(d.listings.length ? d.listings.map((x) => {
        const b = h('button', { class: 'btn small', type: 'button', text: 'Remove' });
        b.onclick = async () => { if (confirm('Remove this listing?')) { await api('/api/listings?id=' + x.id, { method: 'DELETE' }); load(); } };
        return h('div', { class: 'row item' }, h('div', {}, h('a', { href: '/listing?id=' + x.id, text: x.name }), h('p', { text: x.category + ' · ' + x.price + ' · ' + x.status })), b);
      }) : [h('p', { text: 'No listings yet. Add your first one below.' })]));
    };
    const f = $('#add');
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); say('Saving…');
      try { await api('/api/listings', { method: 'POST', body: Object.fromEntries(new FormData(f)) }); f.reset(); say('Listing published.'); load(); }
      catch (x) { say(x.message); }
    });
    load();
  }
};
nav().then((me) => pages[document.body.dataset.page]?.(me));
