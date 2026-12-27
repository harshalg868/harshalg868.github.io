localStorage.setItem('gc-stats-key', 'previewonlynotarealkey000000');
window.GC_FETCH = async (url) => {
  const p = new URL(url).pathname.replace('/api/v0', '');
  if (p === '/stats/total' || p === '/stats/hits') return { ok: false, status: 404, text: async () => '{"error":"Not Found"}' };
  return { ok: true, status: 200, json: async () => ({ user: {}, token: {} }) };
};
