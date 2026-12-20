const $ = (s) => document.querySelector(s);
const h = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? (e.textContent = v) : e.setAttribute(a, v); e.append(...k.flat()); return e; };
async function api(u, o) {
  const r = await fetch(u, o ? { method: o.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body || {}) } : undefined);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong.');
  return d;
}
const say = (t) => { const m = $('.msg'); if (m) m.textContent = t; };
const slug = (x) => x.id + '-' + String(x.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const icon = (name, lg) => {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  const t = (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase();
  const c = [...String(name || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 4;
  return h('span', { class: 'app-icon' + (lg ? ' lg' : '') + ' ic-' + c, 'aria-hidden': 'true', text: t });
};
const rows = (l) => l.map((x) => h('a', { class: 'row item', href: '/software/' + slug(x) },
  h('div', { class: 'app-head' }, icon(x.name), h('div', {}, h('h3', { text: x.name }), h('p', { text: x.tagline + ' · ' + x.company }))),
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
      $('#name').replaceChildren(icon(l.name, true), document.createTextNode(' ' + l.name));
      $('#name').classList.add('app-head'); $('#tagline').textContent = l.tagline; $('#cat').textContent = l.category;
      $('#price').textContent = l.price; $('#company').textContent = l.company; $('#desc').textContent = l.description;
      if (l.website_url) { const a = $('#site'); a.href = l.website_url; a.hidden = false; }
      const f = $('#contact'), lid = String(l.id);
      f.listing_id.value = lid; $('#contact-box').hidden = false;
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); say('Sending…');
        try { await api('/api/inquiries', { method: 'POST', body: Object.fromEntries(new FormData(f)) }); f.reset(); f.listing_id.value = lid; say('Message sent. The seller will reply by email.'); }
        catch (x) { say(x.message); }
      });
    } catch (e) { $('#name').textContent = 'Listing not found'; $('#tagline').textContent = e.message; }
  },
  async ssr() {
    const f = $('#contact'), lid = document.body.dataset.id;
    f.listing_id.value = lid;
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); say('Sending…');
      try { await api('/api/inquiries', { method: 'POST', body: Object.fromEntries(new FormData(f)) }); f.reset(); f.listing_id.value = lid; say('Message sent. The seller will reply by email.'); }
      catch (x) { say(x.message); }
    });
  },
  async admin(me) {
    if (!me) { location.href = '/login'; return; }
    const loadUsers = async () => {
      const d = await api('/api/admin?users=1');
      $('#users').replaceChildren(...(d.users.length ? d.users.map((u) => {
        const joined = 'Joined ' + new Date(u.created_at).toLocaleDateString();
        const last = 'Last login ' + (u.last_login_at ? new Date(u.last_login_at).toLocaleDateString() : 'never');
        const count = u.listing_count + ' listings';
        const right = u.is_admin
          ? h('strong', { text: 'Admin' })
          : (() => {
              const b = h('button', { class: 'btn small', type: 'button', text: 'Remove' });
              b.onclick = async () => {
                if (!confirm('Remove ' + u.company + ' and all of their listings and messages? This cannot be undone.')) return;
                try { await api('/api/admin?user=' + u.id, { method: 'DELETE' }); load(); }
                catch (e) { say(e.message); }
              };
              return b;
            })();
        return h('div', { class: 'row item' },
          h('div', {}, h('h3', { text: u.company }), h('p', { text: u.email }), h('p', { class: 'note', text: joined + ' · ' + last + ' · ' + count })),
          h('div', { class: 'meta' }, right));
      }) : [h('p', { text: 'No users yet.' })]));
    };
    const load = async () => {
      try {
        const d = await api('/api/admin');
        $('#queue').replaceChildren(...(d.listings.length ? d.listings.map((x) => {
          const act = (st, label) => { const b = h('button', { class: 'btn small', type: 'button', text: label }); b.onclick = async () => { await api('/api/admin?id=' + x.id + '&status=' + st, { method: 'PATCH' }); load(); }; return b; };
          return h('div', { class: 'row item' }, h('div', {}, h('h3', { text: x.name }), h('p', { text: x.tagline }), h('p', { class: 'note', text: x.company + ' · ' + x.category + ' · ' + x.price }), h('p', { text: x.description })),
            h('div', { class: 'meta' }, act('approved', 'Approve'), act('rejected', 'Reject')));
        }) : [h('p', { text: 'Nothing waiting for review.' })]));
        await loadUsers();
      } catch (e) { say(e.message); }
    };
    load();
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
    const f = $('#add'), title = $('#add-h'), btn = $('#save-btn'), cancel = $('#cancel-edit');
    let editId = null;
    const syncPrice = () => {
      const free = f.price_period.value === 'Free';
      f.price_amount.disabled = free;
      f.price_currency.disabled = free;
      f.price_amount.required = !free;
      if (free) f.price_amount.value = '';
    };
    const formatPrice = () => {
      if (f.price_period.value === 'Free' || Number(f.price_amount.value) === 0) return 'Free';
      return f.price_currency.value + f.price_amount.value.trim() + f.price_period.value;
    };
    const fillPrice = (val) => {
      const s = String(val || '').trim();
      if (/^free$/i.test(s)) { f.price_period.value = 'Free'; syncPrice(); return; }
      const m = s.match(/^([₹$€£])\s*([0-9]+(?:\.[0-9]+)?)\s*(\/mo|\/yr|\s*one-time)?$/i);
      if (m) {
        f.price_currency.value = m[1];
        f.price_amount.value = m[2];
        const per = (m[3] || '/mo').toLowerCase();
        f.price_period.value = per.includes('one-time') ? ' one-time' : per;
      } else {
        f.price_currency.value = '₹';
        f.price_amount.value = s.replace(/[^0-9.]/g, '') || '';
        f.price_period.value = /yr|year/i.test(s) ? '/yr' : /one/i.test(s) ? ' one-time' : '/mo';
      }
      syncPrice();
    };
    f.price_period.addEventListener('change', syncPrice);
    const resetMode = () => {
      editId = null;
      f.reset();
      syncPrice();
      if (title) title.textContent = 'Add software';
      if (btn) btn.textContent = 'Publish listing';
      if (cancel) cancel.hidden = true;
    };
    if (cancel) cancel.addEventListener('click', () => { resetMode(); say(''); });
    const load = async () => {
      const d = await api('/api/listings?mine=1');
      const list = d.listings;
      if ($('#stat-total')) {
        $('#stat-total').textContent = list.length;
        $('#stat-live').textContent = list.filter((x) => x.status === 'approved').length;
        $('#stat-pending').textContent = list.filter((x) => x.status === 'pending').length;
      }
      $('#mine').replaceChildren(...(list.length ? list.map((x) => {
        const ed = h('button', { class: 'btn ghost small', type: 'button', text: 'Edit' });
        ed.onclick = () => {
          editId = x.id;
          f.name.value = x.name; f.tagline.value = x.tagline || ''; f.category.value = x.category;
          fillPrice(x.price); f.website_url.value = x.website_url || ''; f.description.value = x.description || '';
          if (title) title.textContent = 'Edit software';
          if (btn) btn.textContent = 'Save changes';
          if (cancel) cancel.hidden = false;
          say('');
          $('#add-panel')?.scrollIntoView({ behavior: 'smooth' });
        };
        const b = h('button', { class: 'btn ghost small', type: 'button', text: 'Remove' });
        b.onclick = async () => { if (confirm('Remove this listing?')) { await api('/api/listings?id=' + x.id, { method: 'DELETE' }); if (editId === x.id) resetMode(); load(); } };
        const view = x.status === 'approved' ? [h('a', { class: 'btn small', href: '/software/' + slug(x), text: 'View' })] : [];
        return h('div', { class: 'row item' },
          h('div', { class: 'app-head' }, icon(x.name),
            h('div', {},
              h('a', { href: '/software/' + slug(x), text: x.name }),
              h('span', { class: 'badge badge-' + x.status, text: x.status }),
              h('p', { class: 'note', text: x.category + ' · ' + x.price }))),
          h('div', { class: 'row-actions' }, ...view, ed, b));
      }) : [h('p', { class: 'note', text: 'No listings yet. Add your first one using the form.' })]));
    };
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); say('Saving…');
      const body = Object.fromEntries(new FormData(f));
      body.price = formatPrice();
      delete body.price_currency; delete body.price_amount; delete body.price_period;
      try {
        if (editId) {
          await api('/api/listings?id=' + editId, { method: 'PATCH', body });
          resetMode();
          say('Listing updated.');
        } else {
          await api('/api/listings', { method: 'POST', body });
          resetMode();
          say('Submitted for review. It goes live once approved.');
        }
        load();
      } catch (x) { say(x.message); }
    });
    load();
    const inbox = async () => {
      const d = await api('/api/inquiries'), n = d.inquiries.filter((x) => !x.is_read).length;
      $('#inbox-count').textContent = n ? ' (' + n + ' new)' : '';
      if ($('#stat-unread')) $('#stat-unread').textContent = n;
      $('#inbox').replaceChildren(...(d.inquiries.length ? d.inquiries.map((x) => {
        const reply = h('a', { class: 'btn small', href: 'mailto:' + encodeURIComponent(x.email).replace('%40', '@') + '?subject=' + encodeURIComponent('Re: ' + x.listing_name), text: 'Reply by email' });
        const kids = [reply];
        if (!x.is_read) { const b = h('button', { class: 'btn ghost small', type: 'button', text: 'Mark as read' }); b.onclick = async () => { await api('/api/inquiries?id=' + x.id, { method: 'PATCH' }); inbox(); }; kids.push(b); }
        return h('div', { class: 'row item' + (x.is_read ? '' : ' unread') },
          h('div', {}, h('h3', { text: x.name + ' about ' + x.listing_name }), h('p', { text: x.message }), h('p', { class: 'note', text: x.email + ' · ' + new Date(x.created_at).toLocaleString() })),
          h('div', { class: 'meta' }, ...kids));
      }) : [h('p', { class: 'note', text: 'No messages yet. Buyers can message you from your listing pages.' })]));
    };
    inbox().catch((e) => say(e.message));
  }
};
nav().then((me) => pages[document.body.dataset.page]?.(me));
