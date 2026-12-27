// Shared by every page. Loaded at the end of <body>, before the page's own script in js/pages/.
// REDUCE: the visitor asked for less motion, so animations stand still.
// live(el, draw): runs draw(time, dt) every frame, but only while el is on screen.
// Videos marked data-auto play while on screen and pause when scrolled away.
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
function live(el, draw) {
  let on = false, last = 0, T = 0;
  const loop = (ts) => {
    if (!on) return;
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (!REDUCE) T += dt;
    draw(T, dt);
    if (!REDUCE) requestAnimationFrame(loop);
  };
  new IntersectionObserver((es) => { const was = on; on = es[0].isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(loop); } }).observe(el);
}
if (!REDUCE) document.querySelectorAll('video[data-auto]').forEach((v) => new IntersectionObserver((es) => {
  if (es[0].isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
}, { threshold: 0.4 }).observe(v));

// narrow screens: the blog's chapter list opens from a "Chapters" button, which shows while the blog is on screen
{
  const blog = document.querySelector('.blog'), side = blog && blog.querySelector('.side');
  if (side) {
    if (!side.id) side.id = 'chapters';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toc-btn'; b.setAttribute('aria-controls', side.id); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>Chapters';
    document.body.appendChild(b);
    const set = (o) => { blog.classList.toggle('toc-open', o); b.setAttribute('aria-expanded', String(o)); };
    b.addEventListener('click', () => set(!blog.classList.contains('toc-open')));
    side.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('click', (e) => { if (blog.classList.contains('toc-open') && !side.contains(e.target) && !b.contains(e.target)) set(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    new IntersectionObserver((es) => { const on = es[0].isIntersecting; b.classList.toggle('show', on); if (!on) set(false); }).observe(blog);
  }
}

// Visitor counter (GoatCounter): counts page views for the dashboard at https://harshal.goatcounter.com.
// It runs only on the live site, so local copies and previews are not counted. It loads async, so it never
// slows the page, and if an ad blocker stops it nothing else breaks. To change the account, edit COUNTER.
// To remove the counter, delete this block.
{
  const COUNTER = 'https://harshal.goatcounter.com/count', LIVE_HOST = 'harshalg868.github.io';
  if (location.hostname === LIVE_HOST) {
    const s = document.createElement('script');
    s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = COUNTER;
    document.head.appendChild(s);
  }
}
