// Private visitor dashboard. Reads GoatCounter's API (https://www.goatcounter.com/api) with a key that the
// owner pastes once. The key is kept only in this browser's localStorage and sent only to API below.
// Everything the API returns is shown with textContent, never as HTML.
(() => {
  const API = 'https://harshal.goatcounter.com/api/v0', STORE = 'gc-stats-key', $ = (id) => document.getElementById(id);
  const gate = $('gate'), dash = $('dash'), msg = $('msg'), lock = $('lock');
  let days = 7, busy = 0;
  const getKey = () => { try { return localStorage.getItem(STORE) || ''; } catch { return ''; } };
  const setKey = (k) => { try { k ? localStorage.setItem(STORE, k) : localStorage.removeItem(STORE); } catch {} };
  const say = (t, bad) => { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); $('retry').hidden = !bad; };
  const show = (open) => { gate.hidden = open; dash.hidden = !open; lock.hidden = !open; if (!open) $('key').focus(); };
  const iso = (d) => d.toISOString().slice(0, 13) + ':00:00Z'; // rounded to the hour, as the API asks
  const fmt = (n) => Number(n || 0).toLocaleString('en-IN');
  // Dates on this phone's own clock, as YYYY-MM-DD, the form GoatCounter uses for its "day" field.
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // The last n local days ending today, oldest first.
  const lastDays = (n) => { const out = [], d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (n - 1)); for (let i = 0; i < n; i++) { out.push(ymd(d)); d.setDate(d.getDate() + 1); } return out; };

  class ApiError extends Error { constructor(code, path, text) { super('api ' + code); this.code = code; this.path = path; this.text = text || ''; } }
  // The server's own short error text, so a screenshot of the page shows what went wrong.
  const errText = async (r) => { try { const t = await r.text(); let m = t; try { const j = JSON.parse(t); m = j.error || (j.errors && JSON.stringify(j.errors)) || t; } catch {} return String(m).replace(/\s+/g, ' ').slice(0, 140); } catch { return ''; } };
  async function get(path, q) {
    const url = new URL(API + path);
    for (const [k, v] of Object.entries(q || {})) url.searchParams.set(k, v);
    const r = await (window.GC_FETCH || fetch)(url.href, { headers: { Authorization: 'Bearer ' + getKey() }, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!r.ok) throw new ApiError(r.status, path, await errText(r));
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

  // Day rows for the range. If /stats/total fails, add up /stats/hits, then try /stats/total without a start date.
  async function totals(start, notes) {
    const soft = (e) => e instanceof ApiError && e.code !== 401 && e.code !== 403 && e.code !== 429;
    const note = (e, what) => notes.push(what + ': ' + e.code + (e.text ? ' "' + e.text + '"' : ''));
    try { return await get('/stats/total', { start }); } catch (e) { if (!soft(e)) throw e; note(e, 'totals'); }
    await pause(260);
    try { // add up the per-page numbers day by day
      const h = await get('/stats/hits', { start, limit: 100 }), byDay = new Map();
      for (const p of h.hits || []) for (const d of p.stats || []) byDay.set(d.day, (byDay.get(d.day) || 0) + (d.daily || 0));
      return { stats: [...byDay].map(([day, daily]) => ({ day, daily })) };
    } catch (e) { if (!soft(e)) throw e; note(e, 'pages'); }
    await pause(260);
    try { return await get('/stats/total'); } catch (e) { if (!soft(e)) throw e; note(e, 'totals, no date'); }
    return null;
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
    svg.setAttribute('aria-label', `Visits per day, ${d(stats[0])} to ${d(stats[stats.length - 1])}, highest ${fmt(max)}`);
  }

  async function load() {
    const me = ++busy, range = lastDays(days), from = new Date(range[0] + 'T00:00:00');
    const start = iso(from); // local midnight at the start of the range, rounded down to the hour in UTC
    say('Loading…');
    try {
      const notes = [];
      let tot = await totals(start, notes);
      if (me !== busy) return;
      if (!tot) { // the totals call failed: tell why, and whether GoatCounter accepted the key at all
        let keyOk = false; await pause(260);
        try { await get('/me'); keyOk = true; } catch (e) { if (e instanceof ApiError && (e.code === 401 || e.code === 403)) throw e; }
        if (me !== busy) return;
        say((keyOk ? 'GoatCounter accepted your key, but could not give the visitor numbers. ' : 'GoatCounter could not give the visitor numbers. ') + 'Details: ' + notes.join(' · '), true);
        return;
      }
      // Exactly the chosen number of local days ending today, missing days as 0, found by date and not by position.
      const byDay = new Map(); for (const r of tot.stats || []) byDay.set(String(r.day).slice(0, 10), (byDay.get(String(r.day).slice(0, 10)) || 0) + (r.daily || 0));
      const stats = range.map((day) => ({ day, daily: byDay.get(day) || 0 })), total = stats.reduce((a, r) => a + r.daily, 0);
      $('n-total').textContent = fmt(total);
      $('n-today').textContent = fmt(stats[stats.length - 1].daily);
      const avg = total / days; $('n-avg').textContent = avg >= 10 || avg === 0 ? fmt(Math.round(avg)) : avg.toFixed(1);
      chart(stats);
      const q = { start, limit: 6 }, lists = [
        ['/stats/hits', 'l-pages', (d) => d.hits, (h) => h.title || h.path || '/'],
        ['/stats/toprefs', 'l-refs', (d) => d.stats, (r) => r.name || 'Direct or unknown'],
        ['/stats/locations', 'l-loc', (d) => d.stats, (r) => r.name || 'Unknown'],
        ['/stats/systems', 'l-sys', (d) => d.stats, (r) => r.name || 'Unknown'],
      ];
      let failed = 0;
      for (const [path, id, rows, label] of lists) { // one list failing leaves the totals and the other lists in place
        await pause(260); if (me !== busy) return;
        try { list(id, rows(await get(path, q)) || [], label, 'No visits yet'); }
        catch (e) { if (e instanceof ApiError && (e.code === 401 || e.code === 403)) throw e; failed++; list(id, [], label, 'Could not load this list'); }
      }
      if (me !== busy) return;
      say(failed ? 'Some lists could not load. Tap Refresh to try again.' : total ? '' : 'No visits counted yet in this range. Visits from Brave, or from a browser with an ad blocker, are not counted.', !!failed);
      $('upd').textContent = 'Updated ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + ' · a visit is one person on one page; opening it again within 8 hours is not counted again';
    } catch (e) {
      if (me !== busy) return;
      if (e instanceof ApiError && (e.code === 401 || e.code === 403)) { setKey(''); show(false); gateSay("That key didn't work. Check that it can read statistics, then paste it again."); return; }
      say(e instanceof ApiError ? (e.code === 429 ? 'GoatCounter asked to slow down. Try again in a moment.' : `GoatCounter answered with an error (${e.code}${e.path ? ' on ' + e.path : ''})${e.text ? ': ' + e.text : ''}. Tap Try again.`)
        : "Can't reach GoatCounter. In Brave, Shields can block it: tap the lion icon in the address bar, turn Shields off for this site, then tap Try again. Otherwise check your internet connection.", true);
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
  $('refresh').addEventListener('click', () => load());
  $('retry').addEventListener('click', () => load());
  // reload the figures when the page comes back into view or is restored by the Back button, and every 2 minutes while open
  let last = 0; const fresh = () => { if (getKey() && !document.hidden && Date.now() - last > 15000) { last = Date.now(); load(); } };
  document.addEventListener('visibilitychange', fresh);
  addEventListener('pageshow', (e) => { if (e.persisted) fresh(); });
  setInterval(fresh, 120000);
  if (getKey()) { show(true); last = Date.now(); load(); } else show(false);
})();
