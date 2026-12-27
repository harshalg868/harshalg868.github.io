// Sample data for testing the stats page layout. Not real visits.
(() => {
  const q = new URLSearchParams(location.search), mode = q.get('m') || 'ok';
  if (mode !== 'locked') localStorage.setItem('gc-stats-key', 'samplekeysamplekeysamplekey1234');
  else localStorage.removeItem('gc-stats-key');
  const day = (i, n) => { const d = new Date(Date.now() - (n - 1 - i) * 864e5); return d.toISOString().slice(0, 10); };
  const vals = [3,5,2,8,12,7,4,9,15,11,6,3,0,2,7,10,14,22,18,9,5,6,8,13,19,25,17,12,10,16];
  window.GC_FETCH = async (url) => {
    await new Promise((r) => setTimeout(r, 120));
    if (mode === 'net') throw new TypeError('Failed to fetch');
    if (mode === '401') return { ok: false, status: 401, json: async () => ({}) };
    const u = new URL(url), p = u.pathname.replace('/api/v0', ''), start = new Date(u.searchParams.get('start'));
    const n = Math.round((Date.now() - start) / 864e5) || 7, empty = mode === 'empty';
    const stats = Array.from({ length: n }, (_, i) => ({ day: day(i, n), daily: empty ? 0 : vals[(i * 7) % vals.length] }));
    const body = {
      '/stats/total': { total: stats.reduce((a, s) => a + s.daily, 0), stats },
      '/stats/hits': { hits: empty ? [] : [{ path: '/', title: 'Harshal Gawande, electrical engineer', count: 41 }, { path: '/bldc.html', title: 'Sensorless BLDC motor controller', count: 33 }, { path: '/dcm.html', title: 'DC motor driver', count: 14 }, { path: '/rtf.html', title: 'Robo-Tech Forum', count: 9 }, { path: '/lf.html', title: 'PID line follower', count: 6 }, { path: '/<img src=x onerror=alert(1)>', title: '', count: 1 }] },
      '/stats/toprefs': { stats: empty ? [] : [{ name: '', count: 38 }, { name: 'linkedin.com', count: 27 }, { name: 'github.com', count: 11 }, { name: 'google.com', count: 6 }] },
      '/stats/locations': { stats: empty ? [] : [{ name: 'India', count: 71 }, { name: 'United States', count: 6 }, { name: 'Germany', count: 2 }] },
      '/stats/systems': { stats: empty ? [] : [{ name: 'Android', count: 52 }, { name: 'Windows', count: 21 }, { name: 'iOS', count: 6 }] },
    }[p];
    return { ok: true, status: 200, json: async () => body };
  };
})();
