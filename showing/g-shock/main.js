(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  /* animated marks: swap <use> for a real path so stroke-draw (pathLength) works */
  const d = $('#markPath').getAttribute('d');
  $$('use.draw, use.lm-path, use.c-form').forEach(u => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d); p.setAttribute('fill-rule', 'evenodd');
    p.setAttribute('pathLength', '1'); p.setAttribute('class', u.getAttribute('class'));
    u.replaceWith(p);
  });

  /* construction grid (8 x 8) */
  const grid = $('#cGrid');
  for (let i = 0, k = 0; i <= 8; i++) {
    const x = (607 / 8) * i, y = (602 / 8) * i;
    [[x, -30, x, 632], [-30, y, 637, y]].forEach(([x1, y1, x2, y2]) => {
      const l = document.createElementNS(NS, 'line');
      Object.entries({ x1, y1, x2, y2 }).forEach(([a, v]) => l.setAttribute(a, v));
      l.style.setProperty('--i', k++);
      grid.appendChild(l);
    });
  }

  /* intro (once per session) */
  const intro = $('#intro');
  let seen = false;
  try { seen = sessionStorage.getItem('btlf-intro') === '1'; sessionStorage.setItem('btlf-intro', '1'); } catch (e) {}
  if (reduce || seen) { intro.remove(); document.body.classList.add('ready'); }
  else setTimeout(() => { intro.classList.add('done'); document.body.classList.add('ready'); setTimeout(() => intro.remove(), 1200); }, 2100);

  /* mobile menu */
  const menuBtn = $('#menuBtn'), mnav = $('#mnav');
  const setMenu = open => { mnav.classList.toggle('open', open); menuBtn.classList.toggle('open', open); menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); };
  menuBtn.addEventListener('click', () => setMenu(!mnav.classList.contains('open')));
  $$('#mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .grid9').forEach(el => io.observe(el));
  $$('.grid9 img').forEach((img, i) => img.style.transitionDelay = (i * 70) + 'ms');

  /* count up */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
    const tick = t => {
      const p = Math.min(1, (t - t0) / 1300);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    if (!reduce) requestAnimationFrame(tick);
    cio.unobserve(el);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* motion stages: play once on view, replay on button */
  const steps = $$('#consSteps li');
  const stepAt = [0, 1.0, 1.8, 2.9, 4.1];
  let timers = [];
  const players = {
    logoStage: el => { el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); },
    consStage: el => {
      timers.forEach(clearTimeout); timers = [];
      el.classList.remove('play', 'done'); steps.forEach(s => s.classList.remove('on'));
      void el.offsetWidth; el.classList.add('play');
      stepAt.forEach((t, i) => timers.push(setTimeout(() => steps[i].classList.add('on'), t * 1000)));
      timers.push(setTimeout(() => el.classList.add('done'), 6200));
    },
    lockStage: el => { el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); }
  };
  Object.entries(players).forEach(([id, fn]) => {
    const el = document.getElementById(id);
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { fn(el); o.disconnect(); } }), { threshold: .2 }).observe(el);
  });
  $$('[data-replay]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.replay; players[id](document.getElementById(id)); }));

  /* color chips: copy hex */
  const toast = $('#toast');
  $$('.chip').forEach(c => c.addEventListener('click', async () => {
    const hex = c.dataset.hex;
    try { await navigator.clipboard.writeText(hex); toast.textContent = hex + ' copied'; }
    catch (e) { toast.textContent = hex; }
    toast.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => toast.classList.remove('show'), 1400);
  }));

  /* scroll-driven effects */
  const nav = $('#nav'), prog = $('#progress');
  const heroImg = $('.hero-media img');
  const parallax = $$('.sp-img img, .camp-img img');
  const hs = $('#hscroll'), track = $('#hsTrack');
  const sections = $$('main section[id]');
  const links = $$('.nav-links a');
  let hsDist = 0;
  const wide = () => innerWidth > 640;
  const sizeHS = () => {
    if (!wide()) { hs.style.height = ''; track.style.transform = ''; return; }
    hsDist = Math.max(0, track.scrollWidth - innerWidth);
    hs.style.height = (hsDist + innerHeight) + 'px';
  };

  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    nav.classList.toggle('solid', y > 40);
    if (!reduce) {
      if (y < innerHeight * 1.2) heroImg.style.transform = `translateY(${y * -0.12}px) scale(${1 + y * 0.00012})`;
      parallax.forEach(img => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) {
          const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
          img.style.transform = `translateY(${-7 + p * 9}%)`;
        }
      });
    }
    if (wide()) {
      const r = hs.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, hs.offsetHeight - innerHeight)));
      track.style.transform = `translateX(${-p * hsDist}px)`;
    }
    let cur = '';
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; });
    if (['lockup', 'color'].includes(cur)) cur = 'identity';
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
  };

  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
  addEventListener('resize', () => { sizeHS(); onScroll(); });
  addEventListener('load', () => { sizeHS(); onScroll(); });
  sizeHS(); onScroll();
})();

/* web mockup: scroll the full page shot on hover / tap */
(() => {
  const view = document.getElementById('webView');
  if (!view) return;
  const shot = view.querySelector('img');
  const go = on => {
    const d = shot.offsetHeight - view.offsetHeight;
    shot.style.transform = on && d > 0 ? `translateY(${-d}px)` : 'none';
  };
  view.addEventListener('mouseenter', () => go(true));
  view.addEventListener('mouseleave', () => go(false));
  view.addEventListener('click', () => go(!shot.style.transform || shot.style.transform === 'none'));
})();
