// Site-wide motion, ported to vanilla JS from 21st.dev components.
// The home page also uses the same components as React islands (src/components/islands/);
// elements inside an <astro-island> are left to those.
// Loaded on every page by SiteLayout.astro; styles in styles/motion.css.
//   - Text Blur Reveal   https://21st.dev/@wensity/components/text-blur-reveal
//   - Spotlight Card     https://21st.dev/@infiniterraetincelle/components/spotlight-card
//   - Number Ticker      https://21st.dev/@dillionverma/components/number-ticker
//   - Shimmer Button     https://21st.dev/@dillionverma/components/shimmer-button
//   - Infinite Marquee is CSS only (home proof band).
// Every element keeps its final text in the static HTML; this only enhances it.
// Reduced motion: nothing here runs, so the page stays exactly as served.
export function initMotion() {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (RM || !('IntersectionObserver' in window)) return;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Text Blur Reveal: words blur in from above, staggered (whole reveal <= .75s) ----------
  // Inner pages are tagged here so the page templates need no markup changes.
  $$('.page-hero h1').forEach(h => { if (!h.dataset.blur) h.dataset.blur = 'load'; });
  $$('.sec-title, .cta-band h2, .ct__say').forEach(h => { if (!h.dataset.blur) h.dataset.blur = ''; });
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
  blur.forEach(el => {
    if (el.dataset.blur !== 'load') return bio.observe(el);
    if (el.closest('.hero')) return; // home hero waits for `.loaded` from site.js
    const go = () => el.classList.add('in');
    requestAnimationFrame(() => requestAnimationFrame(go));
    setTimeout(go, 150); // also fires in a background tab, where frames are paused
  });

  // ---------- Spotlight Card: soft brand-blue glow that trails the pointer on a spring ----------
  // (.pcard and .plan keep their own tilt + sheen from nav.js; cards inside a React island
  //  get the same glow from components/islands/SpotlightGroup.tsx)
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.card[data-tilt], .cmp, .row-link').filter(c => !c.closest('astro-island')).forEach(c => {
      c.classList.add('spot');
      let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, a = 0, on = 0, raf = 0, last = 0;
      const place = e => { const r = c.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; };
      // position on a spring (stiffness 240, damping 32, mass .5) and a .28s-ish fade, as in the 21st component
      const step = now => {
        const dt = Math.min(.032, (now - last) / 1000 || .016); last = now;
        const ax = (240 * (tx - x) - 32 * vx) / .5, ay = (240 * (ty - y) - 32 * vy) / .5;
        vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
        a += (on - a) * (1 - Math.exp(-dt * 12));
        c.style.setProperty('--sx', x.toFixed(1) + 'px'); c.style.setProperty('--sy', y.toFixed(1) + 'px'); c.style.setProperty('--spot-a', a.toFixed(3));
        raf = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(vx) + Math.abs(vy) > .5 || Math.abs(on - a) > .005 ? requestAnimationFrame(step) : 0;
      };
      const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
      c.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; place(e); x = tx; y = ty; vx = vy = 0; on = 1; kick(); });
      c.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; place(e); kick(); });
      c.addEventListener('pointerleave', () => { on = 0; kick(); });
    });
  }

  // ---------- Shimmer Button: rotating edge light on the primary large CTAs ----------
  $$('.btn--ink.btn--lg, .btn--rose.btn--lg').forEach(b => {
    b.classList.add('btn--shimmer');
    if (!b.querySelector('.shim')) { const s = document.createElement('span'); s.className = 'shim'; s.setAttribute('aria-hidden', 'true'); b.prepend(s); }
  });

  // ---------- Number Ticker: stats count up from zero when they scroll in ----------
  // Only plain "prefix number suffix" values (−62%, 3 wks); "12 → 1" or "1,150" stay as written.
  // Values already on screen at load are left alone, so nothing visible ever jumps to zero.
  const NUM = /^([^\d]*?)(\d+(?:\.\d+)?)([^\d]*)$/;
  const tio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    tio.unobserve(e.target);
    const el = e.target, { pre, num, post } = el.dataset, to = +num, dec = (num.split('.')[1] || '').length;
    const t0 = performance.now(), dur = 1200, ease = t => 1 - Math.pow(2, -10 * t);
    const run = now => {
      const t = Math.min(1, (now - t0) / dur);
      el.textContent = t < 1 ? pre + (to * ease(t)).toFixed(dec) + post : pre + num + post;
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }), { threshold: .6 });
  $$('[data-ticker] .num, .stats .num').filter(el => !el.closest('astro-island')).forEach(el => {
    const m = el.textContent.trim().match(NUM);
    if (!m || el.children.length || el.getBoundingClientRect().top < innerHeight) return;
    Object.assign(el.dataset, { pre: m[1], num: m[2], post: m[3] });
    el.textContent = m[1] + (0).toFixed((m[2].split('.')[1] || '').length) + m[3];
    tio.observe(el);
  });
}
