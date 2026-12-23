(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const root = document.documentElement;

  /* ---------- fail safe: never leave the page hidden ---------- */
  if (!hasGsap) {
    root.classList.remove('js');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (matchMedia('(hover:hover)').matches) root.classList.add('hov');
  const small = () => innerWidth < 900;

  /* ---------- text splitting (keeps inline tags) ---------- */
  function split(el) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.style.setProperty('--i', i++); s.textContent = part;
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  }

  /* ---------- i18n ---------- */
  const i18n = $$('[data-en]');
  i18n.forEach((el) => { el.dataset.fr = el.innerHTML; });
  const titles = {
    fr: 'Adam Naoui · Développeur créatif',
    en: 'Adam Naoui · Creative developer',
  };
  function applyLang(lang, first) {
    root.lang = lang;
    document.title = titles[lang];
    i18n.forEach((el) => {
      el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.fr;
      if (el.hasAttribute('data-split')) {
        if (!first) el.classList.add('no-anim');
        split(el);
        if (!first) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('no-anim')));
      }
    });
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }
  let lang = (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  try { lang = localStorage.getItem('lang') || lang; } catch (e) {}
  $$('[data-split]:not([data-en])').forEach(split);
  applyLang(lang, true);

  const curtain = $('.curtain');
  $$('.lang button').forEach((btn) => btn.addEventListener('click', () => {
    if (btn.dataset.l === lang) return;
    lang = btn.dataset.l;
    if (reduce) { applyLang(lang); ScrollTrigger.refresh(); return; }
    gsap.timeline()
      .set(curtain, { transformOrigin: 'bottom' })
      .to(curtain, { scaleY: 1, duration: 0.55, ease: 'power4.inOut' })
      .add(() => { applyLang(lang); ScrollTrigger.refresh(); })
      .set(curtain, { transformOrigin: 'top' })
      .to(curtain, { scaleY: 0, duration: 0.6, ease: 'power4.inOut' }, '+=0.05');
  }));

  const nav = $('.nav');

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = $(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    if (root.classList.contains('menu-open')) toggleMenu(false);
    if (lenis) lenis.scrollTo(t, { duration: 1.4, easing: (x) => 1 - Math.pow(1 - x, 4) });
    else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- mobile menu ---------- */
  const burger = $('.burger'), menu = $('#menu');
  function toggleMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) nav.classList.remove('is-hidden');
  }
  burger.addEventListener('click', () => toggleMenu(!root.classList.contains('menu-open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleMenu(false); });
  matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) toggleMenu(false); });

  /* ---------- hero chars ---------- */
  $$('.hero__title .chars').forEach((el) => {
    el.innerHTML = [...el.textContent].map((c) => `<span class="c">${c}</span>`).join('');
  });

  /* ---------- loader + intro ---------- */
  const loader = $('.loader');
  function intro() {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to('.hero__title .c', { y: 0, duration: 1.5, stagger: 0.055 })
      .add(() => $('.hero__lead').classList.add('is-in'), 0.5)
      .from('.hero__top > *, .hero__meta > *', { y: 24, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.6)
      .add(() => nav.classList.remove('is-hidden'), 0.5)
      .from('.hero__bg', { opacity: 0, duration: 2.4, ease: 'power2.out' }, 0);
  }
  if (reduce) {
    loader.remove();
    gsap.set('.hero__title .c', { y: 0 });
    $('.hero__lead').classList.add('is-in');
  } else {
    if (lenis) lenis.stop();
    nav.classList.add('is-hidden');
    const c = { v: 0 };
    const count = $('#count');
    gsap.timeline()
      .to(c, { v: 100, duration: 1.7, ease: 'power2.inOut', onUpdate: () => { count.textContent = Math.round(c.v); } })
      .to('.loader__bar i', { scaleX: 1, duration: 1.7, ease: 'power2.inOut' }, 0)
      .to('.loader__count, .loader__name', { yPercent: -40, opacity: 0, duration: 0.6, ease: 'power3.in' }, '+=0.15')
      .to(loader, { yPercent: -100, duration: 1, ease: 'power4.inOut' }, '-=0.25')
      .add(() => { intro(); if (lenis) lenis.start(); }, '-=0.55')
      .add(() => loader.remove());
  }

  /* ---------- hero background: drifting colour fields ---------- */
  (function bg() {
    const cv = $('.hero__bg'); if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = (cv.width = 220), H = (cv.height = 140);
    const blobs = [
      { c: '200,245,96', r: 70, sx: 0.23, sy: 0.31, px: 0.2, py: 0.3 },
      { c: '60,90,255', r: 90, sx: 0.17, sy: 0.21, px: 0.8, py: 0.35 },
      { c: '255,90,60', r: 60, sx: 0.29, sy: 0.19, px: 0.6, py: 0.8 },
      { c: '120,60,220', r: 80, sx: 0.13, sy: 0.27, px: 0.3, py: 0.75 },
    ];
    let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, on = true;
    addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth; ty = e.clientY / innerHeight; }, { passive: true });
    new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(cv);
    function draw(t) {
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0a0a0b'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      blobs.forEach((b, i) => {
        const x = (b.px + Math.sin(t * b.sx + i * 2) * 0.22 + (mx - 0.5) * 0.18) * W;
        const y = (b.py + Math.cos(t * b.sy + i) * 0.22 + (my - 0.5) * 0.18) * H;
        const g = ctx.createRadialGradient(x, y, 0, x, y, b.r);
        g.addColorStop(0, `rgba(${b.c},.5)`); g.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
    }
    draw(0);
    let f = 0;
    if (!reduce) gsap.ticker.add((t) => { if (on && (!small() || (f++ & 1))) draw(t); });
  })();

  /* ---------- scroll reveals (class driven, survives language swap) ---------- */
  $$('[data-reveal], [data-split]:not(.hero__lead)').forEach((el) => {
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => el.classList.add('is-in') });
  });

  /* counters */
  $$('[data-count]').forEach((el) => {
    const end = +el.dataset.count, o = { v: 0 };
    if (reduce) return;
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }),
    });
  });

  /* progress bar + nav hide */
  gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
  ScrollTrigger.create({
    start: 120, end: 'max',
    onUpdate: (s) => nav.classList.toggle('is-hidden', innerWidth > 1100 && s.direction === 1 && s.scroll() > 400),
  });
  $$('.nav__links a').forEach((a) => {
    const t = $(a.getAttribute('href')); if (!t) return;
    ScrollTrigger.create({ trigger: t, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-on', s.isActive) });
  });

  if (!reduce) {
    /* hero parallax out */
    gsap.to('.hero__title', { yPercent: 18, scale: 0.94, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* marquee: constant drift, speed and direction follow scroll */
    const track = $('.marquee__track');
    const half = () => track.scrollWidth / 2;
    let x = 0, vel = 0;
    gsap.ticker.add((t, dt) => {
      const v = lenis ? lenis.velocity : 0;
      vel += (v - vel) * 0.1;
      x -= (1.1 + Math.abs(vel) * 0.35) * (vel < -0.5 ? -1 : 1) * (dt / 16.7);
      const h = half();
      if (x <= -h) x += h; if (x > 0) x -= h;
      track.style.transform = `translate3d(${x}px,0,0) skewX(${gsap.utils.clamp(-8, 8, vel * -0.25)}deg)`;
    });

    /* photo parallax */
    if (!small()) gsap.fromTo('.about__photo', { y: 60 }, { y: -60, ease: 'none', scrollTrigger: { trigger: '.about__grid', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* games: pinned horizontal scroll on desktop */
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const pin = $('.games__pin'), tr = $('.games__track'), head = $('.games__head');
      const dist = () => head.offsetWidth + tr.scrollWidth - innerWidth;
      const tween = gsap.to([head, tr], {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.games', pin: pin, start: 'top top', end: () => '+=' + dist(), scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      $$('.game__img img').forEach((img) => {
        gsap.fromTo(img, { xPercent: -5, scale: 1.14 }, { xPercent: 5, scale: 1.14, ease: 'none', scrollTrigger: { trigger: img, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      });
    });

    /* site screenshots: inner parallax */
    if (!small()) $$('.site').forEach((s, i) => {
      gsap.fromTo(s, { y: i % 2 ? 70 : 30 }, { y: i % 2 ? -70 : -30, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* timeline lines */
    $$('.tl').forEach((tl) => {
      gsap.to($('.tl__line i', tl), { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 75%', scrub: 0.5 } });
    });

    /* contact rises */
    gsap.from('.contact__mail, .contact__links', { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.contact', start: 'top 55%' } });
  }

  /* ---------- education tabs ---------- */
  const tabs = $$('.edu__tab'), panels = $$('.edu__panel');
  function showPanel(id, animate) {
    tabs.forEach((t) => { const on = t.dataset.tab === id; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); });
    const next = panels.find((p) => p.dataset.panel === id);
    const cur = panels.find((p) => p.classList.contains('is-on'));
    if (next === cur) return;
    const enter = () => {
      panels.forEach((p) => p.classList.toggle('is-on', p === next));
      if (animate) {
        gsap.fromTo(next, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', clearProps: 'transform' });
        gsap.fromTo($$('[data-a]', next), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out', delay: 0.05, clearProps: 'transform' });
        gsap.fromTo($$('.lg--xl', next), { scale: 0.6, rotate: -14 }, { scale: 1, rotate: 0, duration: 1, ease: 'elastic.out(1,0.6)' });
        gsap.fromTo($$('.edu__group li', next), { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.025, ease: 'power3.out', delay: 0.2, clearProps: 'transform' });
      }
      ScrollTrigger.refresh();
    };
    if (animate && cur) gsap.to(cur, { opacity: 0, y: -16, duration: 0.22, ease: 'power2.in', onComplete: enter });
    else enter();
  }
  const tabBar = $('.edu__tabs');
  tabs.forEach((t) => t.addEventListener('click', () => {
    showPanel(t.dataset.tab, !reduce);
    if (tabBar.scrollWidth > tabBar.clientWidth) tabBar.scrollTo({ left: t.offsetLeft - tabBar.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
  }));
  /* glow that follows the pointer on panels and finance cards */
  $$('.edu__panel, .fin').forEach((el) => el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true }));

  /* ---------- lab filters ---------- */
  const rows = $$('.row');
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('is-on')) return;
    $$('.filters button').forEach((x) => x.classList.toggle('is-on', x === b));
    const f = b.dataset.filter;
    const swap = () => {
      rows.forEach((r) => r.classList.toggle('is-out', f !== 'all' && r.dataset.cat !== f));
      ScrollTrigger.refresh();
    };
    if (reduce) return swap();
    gsap.to(rows, {
      opacity: 0, y: 14, duration: 0.25, stagger: 0.015, ease: 'power2.in',
      onComplete: () => {
        swap();
        gsap.fromTo(rows.filter((r) => !r.classList.contains('is-out')), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, ease: 'expo.out', clearProps: 'transform' });
      },
    });
  }));

  /* ---------- cursor + magnetic ---------- */
  if (fine && !reduce) {
    const cur = $('.cursor'), label = $('.cursor__label');
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
    addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const l = e.target.closest('[data-cursor]');
      const a = e.target.closest('a, button, .skill li');
      cur.classList.toggle('is-label', !!l);
      cur.classList.toggle('is-link', !l && !!a);
      if (l) label.textContent = l.dataset.cursor;
    });
    $$('.magnetic').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1,0.5)' });
      const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1,0.5)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.3); my((e.clientY - r.top - r.height / 2) * 0.3);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
    /* tilt on game covers */
    $$('.game__img').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(el, { rotateY: px * 10, rotateX: -py * 10, transformPerspective: 800, duration: 0.5, ease: 'power3' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 0.9, ease: 'elastic.out(1,0.6)' }));
    });
  }

  /* ---------- copy email ---------- */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    const span = $('span', copy), prev = span.innerHTML;
    try { await navigator.clipboard.writeText('adam.naoui.pro@gmail.com'); span.textContent = root.lang === 'en' ? 'Copied ✓' : 'Copié ✓'; }
    catch (e) { location.href = 'mailto:adam.naoui.pro@gmail.com'; }
    setTimeout(() => { span.innerHTML = prev; }, 1800);
  });

  addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
