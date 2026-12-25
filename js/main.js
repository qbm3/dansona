(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = window.gsap && window.ScrollTrigger;
  const motion = hasGsap && !calm;
  let lenis = null;

  /* ---------- Things that work with or without animation ---------- */

  // Live Lagos clock
  const clock = $('#clock');
  const lagos = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tick = () => { clock.textContent = lagos.format(new Date()); };
  tick();
  setInterval(tick, 1000);

  // Nav slims down once the page moves
  const nav = $('.nav');
  const slim = () => nav.classList.toggle('is-slim', scrollY > 60);
  addEventListener('scroll', slim, { passive: true });
  slim();

  // Mobile menu
  const toggle = $('.nav__toggle');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (lenis) lenis[open ? 'stop' : 'start']();
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  matchMedia('(min-width:1001px)').addEventListener('change', e => e.matches && setMenu(false));

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    setMenu(false);
    if (!lenis) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: target === 0 ? 0 : -58, duration: 1.4 });
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
  }));

  // Underline the section being read
  const links = new Map($$('.nav__links a:not(.nav__menu-contact)').map(a => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    links.get(target.id).classList.toggle('is-here', isIntersecting);
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((a, id) => spy.observe(document.getElementById(id)));

  // Buttons whose pages don't exist yet
  $$('[data-soon]').forEach(b => {
    const label = b.textContent;
    let timer;
    b.setAttribute('aria-live', 'polite');
    b.addEventListener('click', () => {
      b.style.minWidth = b.offsetWidth + 'px';
      b.textContent = b.dataset.soon;
      clearTimeout(timer);
      timer = setTimeout(() => { b.textContent = label; b.style.minWidth = ''; }, 1800);
    });
  });

  // Industries: one open at a time
  const inds = $$('.ind');
  inds.forEach(ind => $('.ind__btn', ind).addEventListener('click', () => {
    const open = !ind.classList.contains('is-open');
    inds.forEach(i => {
      const on = i === ind && open;
      i.classList.toggle('is-open', on);
      $('.ind__btn', i).setAttribute('aria-expanded', on);
    });
    if (hasGsap) setTimeout(() => ScrollTrigger.refresh(), 760);
  }));

  // Investments: pager, drag, swipe and arrow keys
  const deck = $('.deck'), track = $('.deck__track'), pages = $$('.page'), dots = $$('.pager button');
  let page = 0, held = null;
  const place = (x, time) => {
    if (motion) gsap.to(track, { x, duration: time, ease: 'power3.out', overwrite: true });
    else track.style.transform = `translateX(${x}px)`;
  };
  const go = (n, time = .9) => {
    page = Math.max(0, Math.min(pages.length - 1, n));
    place(-page * deck.offsetWidth, time);
    dots.forEach((d, i) => i === page ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
    pages.forEach((p, i) => p.setAttribute('aria-hidden', i !== page));
  };
  go(0, 0);
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  deck.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') go(page + 1);
    if (e.key === 'ArrowLeft') go(page - 1);
  });
  deck.addEventListener('pointerdown', e => {
    if (e.button) return;
    held = { x: e.clientX, t: performance.now() };
    deck.setPointerCapture(e.pointerId);
    deck.classList.add('is-held');
  });
  deck.addEventListener('pointermove', e => {
    if (!held) return;
    let dx = e.clientX - held.x;
    if ((page === 0 && dx > 0) || (page === pages.length - 1 && dx < 0)) dx *= .25;
    place(-page * deck.offsetWidth + dx, .15);
  });
  const drop = e => {
    if (!held) return;
    const dx = e.type === 'pointercancel' ? 0 : e.clientX - held.x;
    const speed = Math.abs(dx) / (performance.now() - held.t);
    held = null;
    deck.classList.remove('is-held');
    go(page + (Math.abs(dx) > deck.offsetWidth * .2 || (speed > .4 && Math.abs(dx) > 30) ? -Math.sign(dx) : 0), .7);
  };
  deck.addEventListener('pointerup', drop);
  deck.addEventListener('pointercancel', drop);
  addEventListener('resize', () => go(page, 0));

  // The orange fill in each card starts where the pointer enters
  $$('.card').forEach(c => ['pointerenter', 'pointerleave'].forEach(type => c.addEventListener(type, e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--x', e.clientX - r.left + 'px');
    c.style.setProperty('--y', e.clientY - r.top + 'px');
  })));

  // Vision / Impact / Growth: the tint climbs over the photo in the hovered column
  const cols = $$('.vision__cols li'), tints = $$('.vision__tint');
  tints.forEach((t, i) => { t.style.left = i * 33.333 + '%'; });
  cols.forEach((c, i) => {
    c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tints[i].style.height = '100%'; });
    c.addEventListener('pointerleave', () => { tints[i].style.height = ''; });
  });

  if (!motion) return;

  /* ---------- Motion ---------- */
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis && matchMedia('(pointer:fine)').matches) {
    lenis = new Lenis({ lerp: .11 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Wrap each word so it can rise out of a mask; the full text stays readable to screen readers
  const words = (el, masked = true) => {
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    el.setAttribute('aria-label', text);
    if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'text');
    el.innerHTML = text.split(' ').map(w => masked
      ? `<span class="w" aria-hidden="true"><span>${w}</span></span>`
      : `<span aria-hidden="true">${w}</span>`).join(' ');
    return $$(masked ? '.w>span' : 'span', el);
  };
  const enter = (trigger, start = 'top 82%') => ({ trigger, start, once: true });

  // Hero
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.hero__img', { scale: 1.14, duration: 2.4, transformOrigin: '70% 40%' }, 0)
    .from($$('.hero .line').flatMap(l => words(l)), { yPercent: 110, duration: 1.4, stagger: .06 }, .2)
    .from('.hero p', { y: 24, autoAlpha: 0, duration: 1.2 }, .7);
  gsap.to('.hero__img img', { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // Statement lights up word by word
  gsap.fromTo(words($('[data-scrub]'), false), { opacity: .16 }, {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '.belief__say', start: 'top 78%', end: 'bottom 48%', scrub: .4 }
  });
  gsap.from('.rule', { scaleX: 0, duration: 1.6, ease: 'expo.inOut', scrollTrigger: enter('.rule', 'top 90%') });
  gsap.from('.pillars li', { y: 40, autoAlpha: 0, duration: 1.1, stagger: .14, ease: 'power3.out', scrollTrigger: enter('.pillars') });

  // Vision panel
  gsap.fromTo('.vision img', { xPercent: -50, yPercent: -63.4, x: 0, y: 0 }, { yPercent: -57.4, ease: 'none', scrollTrigger: { trigger: '.vision', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from(tints, { scaleY: 0, transformOrigin: '50% 100%', duration: 1.2, stagger: .12, ease: 'expo.out', scrollTrigger: enter('.vision', 'top 45%') });
  gsap.from(cols, { y: 50, autoAlpha: 0, duration: 1.2, stagger: .12, ease: 'expo.out', scrollTrigger: enter('.vision', 'top 45%') });

  // Great minds
  gsap.from(words($('.minds h2')), { yPercent: 110, duration: 1, stagger: .04, ease: 'expo.out', scrollTrigger: enter('.minds__text') });
  gsap.from('.minds__text p', { y: 20, autoAlpha: 0, duration: 1, delay: .35, ease: 'power3.out', scrollTrigger: enter('.minds__text') });
  $$('.mind').forEach((m, i) => {
    gsap.from(m, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.3, delay: (i % 2) * .12, ease: 'expo.out', scrollTrigger: enter(m, 'top 88%') });
    gsap.fromTo($('img', m), { yPercent: 9 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'center 55%', scrub: true } });
    // The portrait leans toward the pointer
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    const img = $('img', m), x = gsap.quickTo(img, 'x', { duration: .8, ease: 'power3' });
    gsap.set(img, { transformOrigin: '50% 100%' });
    m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); x(((e.clientX - r.left) / r.width - .5) * 22); });
    m.addEventListener('pointerenter', () => gsap.to(img, { scale: 1.05, duration: .9, ease: 'power3.out' }));
    m.addEventListener('pointerleave', () => { x(0); gsap.to(img, { scale: 1, duration: .9, ease: 'power3.out' }); });
  });

  // Full-width photo
  gsap.fromTo('.band img', { y: 0, yPercent: -16 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } });

  // Why Africa
  gsap.from(words($('.why__title')), { yPercent: 110, duration: 1.2, stagger: .045, ease: 'expo.out', scrollTrigger: enter('.why__title') });
  gsap.from($$('.card', pages[0]), { yPercent: 18, autoAlpha: 0, duration: 1.1, stagger: .12, ease: 'power3.out', scrollTrigger: enter('.deck') });

  // Newsroom: line draws, photo opens, text follows
  $$('.story').forEach(s => {
    const tl = gsap.timeline({ scrollTrigger: enter(s, 'top 80%'), defaults: { ease: 'expo.out' } });
    tl.fromTo(s, { '--draw': 0 }, { '--draw': 1, duration: 1.5, ease: 'expo.inOut' }, 0)
      .from($('.story__pic', s), { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.4 }, .2)
      .from($('.story__pic img', s), { scale: 1.2, duration: 1.8 }, .2)
      .from($('.story__text', s).children, { y: 28, autoAlpha: 0, duration: 1.1, stagger: .08, clearProps: 'transform' }, .35);
  });

  // Meet us: the giant names slide past each other as you scroll
  const meet = $('.meet');
  const slide = { trigger: meet, start: 'top bottom', end: 'bottom top', scrub: .6 };
  const em = n => () => n * parseFloat(getComputedStyle($('.meet__giant')).fontSize);
  gsap.fromTo('.meet__giant--top', { x: em(-.1) }, { x: em(-2.33), ease: 'none', scrollTrigger: { ...slide, invalidateOnRefresh: true } });
  gsap.fromTo('.meet__giant--bottom', { x: em(-2.33) }, { x: em(-.1), ease: 'none', scrollTrigger: { ...slide, invalidateOnRefresh: true } });
  gsap.from(words($('.meet h2')), { yPercent: 110, duration: 1.2, stagger: .05, ease: 'expo.out', scrollTrigger: enter('.meet', 'top 60%') });
  gsap.from('.meet .btn', { y: 24, autoAlpha: 0, duration: 1, delay: .4, ease: 'power3.out', clearProps: 'all', scrollTrigger: enter('.meet', 'top 60%') });

  // ...and photos trail behind the pointer
  const trail = $('.meet__trail');
  const shots = Array.from({ length: 10 }, (_, i) => {
    const img = new Image();
    img.loading = 'lazy'; img.alt = ''; img.src = `assets/img/trail-${i % 5 + 1}.webp`;
    trail.append(img);
    return img;
  });
  let last = null, shot = 0, layer = 1;
  const drag = e => {
    const r = meet.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!last) { last = { x, y }; return; }
    const dx = x - last.x, dy = y - last.y;
    if (Math.hypot(dx, dy) < shots[0].offsetWidth * .55) return;
    const img = shots[shot++ % shots.length], w = img.offsetWidth, h = img.offsetHeight;
    gsap.killTweensOf(img);
    gsap.set(img, { zIndex: layer++, rotation: 0 });
    gsap.timeline()
      .fromTo(img, { x: last.x - w / 2, y: last.y - h / 2, scale: .4, opacity: 0 },
        { x: x - w / 2, y: y - h / 2, scale: 1, opacity: 1, rotation: gsap.utils.clamp(-8, 8, dx * .06), duration: .8, ease: 'expo.out' })
      .to(img, { scale: .6, opacity: 0, y: `+=${h * .35}`, duration: .6, ease: 'power2.in' }, .65);
    last = { x, y };
  };
  meet.addEventListener('pointermove', drag);
  meet.addEventListener('pointerleave', () => { last = null; });

  // Footer: the name rises letter by letter
  const word = $('.foot__word');
  word.innerHTML = [...word.textContent].map(c => `<span class="ch">${c}</span>`).join('');
  word.classList.add('is-split');
  gsap.from('.foot__word .ch', { yPercent: 60, opacity: 0, duration: 1.4, stagger: .07, ease: 'expo.out', scrollTrigger: enter(word, 'top 95%') });
  gsap.fromTo('.foot__bg', { yPercent: -5 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // Magnetic buttons
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) $$('.btn--pill, .nav__contact').forEach(b => {
    const x = gsap.quickTo(b, 'x', { duration: .6, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .6, ease: 'power3' });
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .3);
    });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
