// Header menus (every page): desktop mega menu, mobile drawer, plus the footer newsletter form.
export function initNav() {
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // mobile drawer
  const burger = $('#burger');
  const setMenu = o => {
    root.classList.toggle('menu-open', o);
    burger?.setAttribute('aria-expanded', String(o));
    burger?.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
  };
  burger?.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('resize', () => { if (innerWidth > 1100) setMenu(false); });

  // desktop mega menu: click to open, hover opens on fine pointers, Escape or outside click closes
  const btns = $$('.mm__btn');
  const panel = b => document.getElementById(b.getAttribute('aria-controls'));
  const close = except => btns.forEach(b => { if (b !== except) { b.setAttribute('aria-expanded', 'false'); panel(b).hidden = true; } });
  const open = b => { close(b); b.setAttribute('aria-expanded', 'true'); panel(b).hidden = false; };
  const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let t = 0;
  btns.forEach(b => {
    const item = b.closest('.mm__item');
    // on hover devices the pointer already opened it, so a click keeps it open; Escape closes
    b.addEventListener('click', () => (b.getAttribute('aria-expanded') === 'true' && !hover ? close() : open(b)));
    if (hover) {
      item.addEventListener('pointerenter', () => { clearTimeout(t); open(b); });
      item.addEventListener('pointerleave', () => { t = setTimeout(() => close(), 160); });
    }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.mm__item')) close(); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const openBtn = btns.find(b => b.getAttribute('aria-expanded') === 'true');
    close(); setMenu(false); openBtn?.focus();
  });
  $$('.mega a').forEach(a => a.addEventListener('click', () => close()));

  // footer newsletter (preview: nothing is sent until an email service is connected)
  const news = $('#news');
  news?.addEventListener('submit', e => {
    e.preventDefault();
    const em = $('#newsE');
    $('#newsMsg').textContent = em.value && em.checkValidity() ? 'Thanks. Check your inbox to confirm.' : 'Enter a valid work email, like you@company.com.';
  });

  // stagger items inside grids so a row reveals left to right
  $$('.grid,.pricing,.stats,.steps-v').forEach(g => [...g.children].forEach((el, i) => el.style.setProperty('--d', `${Math.min(i, 6) * 0.07}s`)));

  // cards tilt in 3D under a fine pointer, with a light sheen that follows it (styles: .tilt in site.css)
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $$('a.pcard,.plan').forEach(card => {
      let off;
      card.addEventListener('pointermove', e => {
        clearTimeout(off);
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--rx', `${((0.5 - y) * 6).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${((x - 0.5) * 8).toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        card.classList.add('tilt');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        off = setTimeout(() => card.classList.remove('tilt'), 320);
      });
    });
  }

  // reveal-on-scroll for .rv elements (the home page also reveals its own)
  const rv = $$('.rv:not(.in)');
  if (rv.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  // footer: staggered reveal once it scrolls into view
  const foot = $('.foot');
  if (foot) {
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const fio = new IntersectionObserver(([x]) => { if (x.isIntersecting) { foot.classList.add('in'); fio.disconnect(); } }, { threshold: 0.08 });
      fio.observe(foot);
    } else foot.classList.add('in');
  }

  // call-to-action band: the glow follows the pointer
  $$('.cta-band').forEach(b => {
    if (!matchMedia('(hover:hover)').matches) return;
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      b.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
    });
    b.addEventListener('pointerleave', () => (b.style.removeProperty('--mx'), b.style.removeProperty('--my')));
  });
}
