{
  const root = document.documentElement, nav = document.getElementById('nav');
  let ticking = false;
  const upd = () => { ticking = false; nav.classList.toggle('paper', scrollY > innerHeight * (window.NAV_AT || 0.72)); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
  // highlight the menu link for the section on screen
  const links = [...nav.querySelectorAll('a.l')].map((a) => { const h = a.getAttribute('href') || ''; const id = h.startsWith('#') ? h.slice(1) : ''; return { a, el: id && document.getElementById(id) }; }).filter((x) => x.el);
  const spy = () => { let cur = null; links.forEach((x) => { if (x.el.getBoundingClientRect().top < innerHeight * 0.4) cur = x; }); links.forEach((x) => x.a.classList.toggle('on', x === cur)); };
  addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true }); spy();
  const rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach((el, i) => { el.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(el); });
  } else rv.forEach((el) => el.classList.add('in'));
  setTimeout(() => { if (!root.classList.contains('scene-ready')) root.classList.add('noscene'); }, 6000);
}
