// Private visitor dashboard. Reads GoatCounter's API (https://www.goatcounter.com/api) with a key that the
// owner pastes once. The key is kept only in this browser's localStorage and sent only to API below.
// Everything the API returns is shown with textContent, never as HTML.
(() => {
  const API = 'https://harshal.goatcounter.com/api/v0', STORE = 'gc-stats-key', $ = (id) => document.getElementById(id);
  const gate = $('gate'), dash = $('dash'), msg = $('msg'), lock = $('lock');
  let days = 7, busy = 0;
  const getKey = () => { try { return localStorage.getItem(STORE) || ''; } catch { return ''; } };
  const setKey = (k) => { try { k ? localStorage.setItem(STORE, k) : localStorage.removeItem(STORE); } catch {} };
  const say = (t, bad) => { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); };
  const show = (open) => { gate.hidden = open; dash.hidden = !open; lock.hidden = !open; if (!open) $('key').focus(); };
  const iso = (d) => d.toISOString().slice(0, 13) + ':00:00Z'; // rounded to the hour, as the API asks
  const fmt = (n) => Number(n || 0).toLocaleString('en-IN');

  class ApiError extends Error { constructor(code) { super('api ' + code); this.code = code; } }
  async function get(path, q) {
    const url = new URL(API + path);
    for (const [k, v] of Object.entries(q || {})) url.searchParams.set(k, v);
    const r = await (window.GC_FETCH || fetch)(url.href, { headers: { Authorization: 'Bearer ' + getKey(), 'Content-Type': 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new ApiError(r.status);
    return r.json();
  }
  const pause = (ms) => new Promise((res) => setTimeout(res, ms)); // GoatCounter allows 4 requests a second

  function list(id, rows, label, empty) {
    const ol = $(id); ol.textContent = '';
    if (!rows.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = empty; ol.append(li); return; }
    const max = Math.max(...rows.map((r) => r.count), 1);
    for (const r of rows) {
      const li = document.createElement('li'), bar = document.createElement('i'), name = document.createElement('span'), n = document.createElement('b');
      bar.style.width = Math.max(4, (r.count / max) * 100) + '%';
      name.textContent = label(r); n.textContent = fmt(r.count);
      li.append(bar, name, n); ol.append(li);
    }
  }

  function chart(stats) {
    const svg = $('chart'), W = 600, H = 160, n = Math.max(stats.length, 1), bw = W / n, gap = n > 40 ? 1 : bw * 0.3;
    const max = Math.max(...stats.map((s) => s.daily || 0), 1), NS = 'http://www.w3.org/2000/svg';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.textContent = '';
    const base = document.createElementNS(NS, 'line'); base.setAttribute('x1', 0); base.setAttribute('x2', W); base.setAttribute('y1', H); base.setAttribute('y2', H); svg.append(base);
    stats.forEach((s, i) => {
      const v = s.daily || 0, h = v ? Math.max(3, (v / max) * (H - 6)) : 2, r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', i * bw + gap / 2); r.setAttribute('width', Math.max(1, bw - gap)); r.setAttribute('y', H - h); r.setAttribute('height', h); r.setAttribute('rx', 2);
      if (!v) r.setAttribute('class', 'z');
      const t = document.createElementNS(NS, 'title'); t.textContent = `${s.day}: ${fmt(v)}`; r.append(t); svg.append(r);
    });
    const d = (s) => s ? new Date(s.day + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
    $('ax-a').textContent = d(stats[0]); $('ax-b').textContent = d(stats[stats.length - 1]);
    svg.setAttribute('aria-label', `Visitors per day, ${d(stats[0])} to ${d(stats[stats.length - 1])}, highest ${fmt(max)}`);
  }

  async function load() {
    const me = ++busy, start = iso(new Date(Date.now() - (days - 1) * 864e5 - new Date().getHours() * 36e5));
    say('Loading…');
    try {
      const tot = await get('/stats/total', { start });
      if (me !== busy) return;
      const stats = tot.stats || [], total = tot.total || 0;
      $('n-total').textContent = fmt(total);
      $('n-today').textContent = fmt(stats.length ? stats[stats.length - 1].daily : 0);
      $('n-avg').textContent = fmt(Math.round(total / Math.max(days, 1)));
      chart(stats);
      const q = { start, limit: 6 };
      await pause(260); const hits = await get('/stats/hits', q);
      await pause(260); const refs = await get('/stats/toprefs', q);
      await pause(260); const loc = await get('/stats/locations', q);
      await pause(260); const sys = await get('/stats/systems', q);
      if (me !== busy) return;
      list('l-pages', hits.hits || [], (h) => h.title || h.path || '/', 'No visits yet');
      list('l-refs', refs.stats || [], (r) => r.name || 'Direct or unknown', 'No visits yet');
      list('l-loc', loc.stats || [], (r) => r.name || 'Unknown', 'No visits yet');
      list('l-sys', sys.stats || [], (r) => r.name || 'Unknown', 'No visits yet');
      say(total ? '' : 'No visits yet in this range. Open your site once and check back in a minute.');
      $('upd').textContent = 'Updated ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + ' · counts are visitors, not page reloads';
    } catch (e) {
      if (me !== busy) return;
      if (e instanceof ApiError && (e.code === 401 || e.code === 403)) { setKey(''); show(false); gateSay("That key didn't work. Check that it can read statistics, then paste it again."); return; }
      say(e instanceof ApiError ? (e.code === 429 ? 'GoatCounter asked to slow down. Try again in a moment.' : `GoatCounter answered with an error (${e.code}). Try again later.`)
        : "Can't reach GoatCounter. Check your internet connection, or an ad blocker may be stopping it.", true);
    }
  }
  function gateSay(t) { let p = gate.querySelector('.st-err'); if (!p) { p = document.createElement('p'); p.className = 'st-help st-err'; p.setAttribute('role', 'alert'); gate.append(p); } p.textContent = t; }

  $('unlock').addEventListener('submit', (e) => {
    e.preventDefault(); const k = $('key').value.trim();
    if (!/^[A-Za-z0-9]{20,}$/.test(k)) { gateSay('That doesn’t look like a GoatCounter key. Copy the whole key and paste it again.'); return; }
    setKey(k); $('key').value = ''; const p = gate.querySelector('.st-err'); if (p) p.remove(); show(true); load();
  });
  lock.addEventListener('click', () => { setKey(''); busy++; show(false); });
  dash.querySelectorAll('.st-range button').forEach((b) => b.addEventListener('click', () => {
    days = +b.dataset.days; dash.querySelectorAll('.st-range button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); load();
  }));
  if (getKey()) { show(true); load(); } else show(false);
})();
