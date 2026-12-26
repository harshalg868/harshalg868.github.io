// The full-screen flyover behind the "Fly over" button, shared by bldc.html and dcm.html.
// Markup: <div class="flyover" id="fly"> holds <div class="fly-scroll"> with one .step per screen, data-i 0 to 10.
// Any link to #fly opens it. The close button, Esc and the phone's Back button close it, back at the same place on the page.
// A link inside it to a part of the page (for example #bemf) closes it first, then goes there.
// The page's scene reads FLY.p(): 0 is the title shot, 1 to 9 the cards, 10 the end. It reads 0 while the flyover is shut.
// FLY.open says whether it is open, and a "fly" event on document fires on each change (event.detail.open).
(() => {
  const root = document.documentElement, box = document.getElementById('fly');
  if (!box) return;
  const sc = box.querySelector('.fly-scroll');
  const steps = [...box.querySelectorAll('.step')], dots = [...box.querySelectorAll('.prog i')], prog = box.querySelector('.prog');
  const FLY = window.FLY = { open: false, scroller: sc, p: () => (FLY.open && sc.clientHeight ? sc.scrollTop / sc.clientHeight : 0) };
  let opener = null, goTo = null, pageY = 0, queued = false;

  // show the card for the screen in view, and light its dot
  const upd = () => {
    queued = false; const p = FLY.p();
    steps.forEach((s) => { const c = s.querySelector('.card'); if (c) c.classList.toggle('on', Math.abs(p - +s.dataset.i) < 0.55); });
    dots.forEach((d, i) => d.classList.toggle('on', Math.round(p) === i + 1));
    if (prog) prog.classList.toggle('off', p < 0.5 || p > 9.6);
  };
  sc.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(upd); } }, { passive: true });

  // everything else on the page is set inert while the flyover is open, so Tab and screen readers stay inside it
  const rest = () => [...document.body.children].filter((el) => el !== box && el.tagName !== 'SCRIPT');
  const tell = () => document.dispatchEvent(new CustomEvent('fly', { detail: { open: FLY.open } }));
  function show() {
    if (FLY.open) return;
    opener = document.activeElement; pageY = scrollY;
    FLY.open = true; root.classList.add('fly-open');
    rest().forEach((el) => { el.inert = true; });
    sc.scrollTop = 0; upd();
    sc.focus({ preventScroll: true });
    tell();
  }
  function hide() {
    if (!FLY.open) return;
    FLY.open = false; root.classList.remove('fly-open');
    rest().forEach((el) => { el.inert = false; });
    const target = goTo && document.getElementById(goTo);
    if (target) { target.scrollIntoView(); history.replaceState(history.state, '', '#' + goTo); if (!target.hasAttribute('tabindex')) target.tabIndex = -1; target.focus({ preventScroll: true }); }
    else { scrollTo(0, pageY); if (opener && opener.focus) opener.focus({ preventScroll: true }); }
    goTo = null;
    tell();
  }
  // opening adds a history step, so Back closes the flyover instead of leaving the page
  FLY.show = () => { if (FLY.open) return; show(); history.pushState({ fly: 1 }, '', '#fly'); };
  FLY.close = () => { if (history.state && history.state.fly) history.back(); else hide(); };
  addEventListener('popstate', () => { const s = history.state && history.state.fly; if (s && !FLY.open) show(); else if (!s && FLY.open) hide(); });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) {
      const id = a.getAttribute('href').slice(1);
      if (id === 'fly') { e.preventDefault(); FLY.show(); return; }
      if (FLY.open && box.contains(a) && id) { e.preventDefault(); goTo = id; FLY.close(); return; }
    }
    if (FLY.open && e.target.closest('[data-fly-close]')) FLY.close();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && FLY.open) { e.preventDefault(); FLY.close(); } });

  // a link straight to page.html#fly opens it, and Back then returns to the page
  if (location.hash === '#fly') { history.replaceState(null, '', location.pathname + location.search); FLY.show(); }
  upd();
})();
