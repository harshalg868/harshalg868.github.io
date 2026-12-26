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
