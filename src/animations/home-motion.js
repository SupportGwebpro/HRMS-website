// Home page motion, ported to vanilla JS from 21st.dev components (no React shipped):
//   - Text Blur Reveal   https://21st.dev/@wensity/components/text-blur-reveal
//   - Spotlight Card     https://21st.dev/@infiniterraetincelle/components/spotlight-card
//   - Number Ticker      https://21st.dev/@dillionverma/components/number-ticker
//   - Infinite Marquee and Shimmer Button are CSS only (see styles/home-motion.css).
// Every element keeps its final text in the static HTML; this only enhances it.
// Call before initSite(), so headline words are split before the page gets `.loaded`.
export function initHomeMotion() {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (RM || !('IntersectionObserver' in window)) return;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Text Blur Reveal: words blur in from above, staggered ----------
  const split = el => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 1) return walk(n);
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.append(part);
        const w = document.createElement('span');
        w.className = 'bw'; w.style.setProperty('--i', i++); w.textContent = part;
        frag.append(w);
      });
      n.replaceWith(frag);
    });
    walk(el);
  };
  const blur = $$('[data-blur]');
  blur.forEach(split);
  const bio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); bio.unobserve(e.target); } }), { threshold: .2 });
  blur.filter(el => el.dataset.blur !== 'load').forEach(el => bio.observe(el));

  // ---------- Spotlight Card: soft brand-blue glow that trails the pointer on a spring ----------
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.pain__list li, .story-cards .story, .card[data-tilt]').forEach(c => {
      c.classList.add('spot');
      let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, raf = 0, last = 0;
      const place = e => { const r = c.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; };
      // spring (stiffness 240, damping 32, mass .5), same feel as the 21st component
      const step = now => {
        const dt = Math.min(.032, (now - last) / 1000 || .016); last = now;
        const ax = (240 * (tx - x) - 32 * vx) / .5, ay = (240 * (ty - y) - 32 * vy) / .5;
        vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
        c.style.setProperty('--mx', x.toFixed(1) + 'px'); c.style.setProperty('--my', y.toFixed(1) + 'px');
        raf = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(vx) + Math.abs(vy) > .5 ? requestAnimationFrame(step) : 0;
      };
      const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
      c.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; place(e); x = tx; y = ty; vx = vy = 0; kick(); c.classList.add('spot--on'); });
      c.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; place(e); kick(); });
      c.addEventListener('pointerleave', () => c.classList.remove('spot--on'));
    });
  }

  // ---------- Number Ticker: story stats count up from zero when they scroll in ----------
  // Only plain "prefix number suffix" values (−62%, 3 wks); "12 → 1" stays as written.
  // Values already on screen at load are left alone, so nothing visible ever jumps to zero.
  const NUM = /^([^\d]*?)(\d+(?:\.\d+)?)([^\d]*)$/;
  const tio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    tio.unobserve(e.target);
    const el = e.target, { pre, num, post } = el.dataset, to = +num, dec = (num.split('.')[1] || '').length;
    const t0 = performance.now(), dur = 1400, ease = t => 1 - Math.pow(2, -10 * t);
    const run = now => {
      const t = Math.min(1, (now - t0) / dur);
      el.textContent = t < 1 ? pre + (to * ease(t)).toFixed(dec) + post : pre + num + post;
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }), { threshold: .6 });
  $$('[data-ticker] .num').forEach(el => {
    const m = el.textContent.trim().match(NUM);
    if (!m || el.getBoundingClientRect().top < innerHeight) return;
    Object.assign(el.dataset, { pre: m[1], num: m[2], post: m[3] });
    el.textContent = m[1] + (0).toFixed((m[2].split('.')[1] || '').length) + m[3];
    tio.observe(el);
  });
}
