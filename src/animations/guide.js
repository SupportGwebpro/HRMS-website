// "Talk to ActyvateHR": the floating button, the typed questions and the spoken tour.
// Answers come from /guide.json (built from the site's own content) and are matched in the browser; nothing typed is sent anywhere.
// The voice is recorded: one file per line in public/audio/guide, made by scripts/record-guide-voice.mjs. Run it again after changing any spoken text.
import { createSearch } from '@/helpers/guide-search.js';
import { clipName } from '@/helpers/guide-voice.js';
import { TOUR as SCRIPT, TEXT } from '@/content/data/guide-tour.js';
import { createVoiceOrb } from './voice-orb.js';
import { initCall } from './guide-call.js';

export function initGuide() {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const g = $('#guide'), btn = $('#guideBtn');
  if (!g || !btn) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const say = $('#guideSay'), steps = $('#guideSteps'), input = $('#guideIn'), mute = $('#guideMute'), view = $('#guideView');
  const orb = createVoiceOrb($('#guideOrb'));
  let lang = 'en', run = 0, muted = false, clip = null, find = null, findHi = null, all = [], used = false;
  const T = k => TEXT[lang][k];

  // views: home (suggestions), tour (captions), answer
  const show = v => { g.dataset.view = v; view.scrollTop = 0; };
  const talking = on => { g.classList.toggle('talking', on); orb.speak(on); };
  const hush = () => { if (clip) { clip.pause(); clip = null; } };
  const stop = () => { run++; hush(); talking(false); };
  const home = () => { stop(); show('home'); };

  const load = () => all.length ? Promise.resolve() : fetch('/guide.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { all = d; find = createSearch(d); findHi = createSearch(d, true); });

  const open = (o, refocus = true) => {
    used = used || o;
    g.hidden = !o; orb.open(o); btn.setAttribute('aria-expanded', o);
    if (!o) { stop(); if (refocus) btn.focus(); return; }
    load().catch(() => {}); // asked again when a question is sent
    // a keyboard popping up over the panel is unhelpful on touch screens
    setTimeout(() => (matchMedia('(hover:hover)').matches ? input : $('#guideName')).focus({ preventScroll: true }), 50);
  };

  // the cookie banner shares this corner: the button waits above it, and the open panel replaces it until closed (design.css)
  $$('[data-consent-open]').forEach(b => b.addEventListener('click', () => { if (!g.hidden) open(false, false); }));
  const cc = $('#cc');
  if (cc) new ResizeObserver(() => document.body.style.setProperty('--cc', (cc.offsetHeight ? cc.offsetHeight + 12 : 0) + 'px')).observe(cc);

  // the robot on the button looks toward the cursor
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    let ev, queued = false;
    const look = v => Math.max(-1, Math.min(1, v / 260));
    addEventListener('pointermove', e => {
      ev = e;
      if (queued || !btn.classList.contains('show')) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--ex', look(ev.clientX - r.left - 30) * 5 + 'px');
        btn.style.setProperty('--ey', look(ev.clientY - r.top - r.height / 2) * 4 + 'px');
      });
    }, { passive: true });
  }

  // ---------- voice ----------
  // plays the recording of one line; onWord(i) follows along. Muted, or without a recording, it keeps reading pace instead.
  function speak(text, id, onWord = () => {}) {
    return new Promise(done => {
      const words = text.split(' '), ends = [];
      words.reduce((n, w) => { ends.push(n += w.length + 1 + (/[.!?।,]$/.test(w) ? 5 : 0)); return n; }, 0);
      const total = ends[ends.length - 1], start = performance.now(), pace = total * 62;
      const audio = muted ? null : new Audio('/audio/guide/' + clipName(text) + '.mp3');
      let failed = !audio, over = false;
      if (audio) {
        hush(); clip = audio;
        audio.onended = () => { over = true; };
        audio.onerror = () => { failed = true; };
        audio.play().catch(() => { failed = true; });
      }
      const tm = setInterval(() => {
        if (id !== run) { clearInterval(tm); return done(); }
        const silent = failed || (audio && clip !== audio); // muted part way: the captions carry on
        const at = over ? 1 : silent ? (performance.now() - start) / pace : audio.duration ? audio.currentTime / audio.duration : 0;
        const i = ends.findIndex(e => e > at * total);
        onWord(i < 0 ? words.length : i);
        if (at >= 1) { clearInterval(tm); setTimeout(done, 280); }
      }, 80);
    });
  }

  // writes a line into el; the returned function lights the words up as they are spoken
  function caption(el, text) {
    el.innerHTML = text.split(' ').map(w => '<span class="w">' + esc(w) + '</span>').join(' ');
    const ws = $$('.w', el);
    return i => ws.forEach((w, k) => w.classList.toggle('on', k <= i));
  }

  // ---------- tour ----------
  steps.innerHTML = SCRIPT.en.map(() => '<i></i>').join('');
  async function tour() {
    stop(); const id = run; show('tour'); talking(true); 
    for (const [n, text] of SCRIPT[lang].entries()) {
      if (id !== run) return;
      [...steps.children].forEach((s, k) => s.classList.toggle('on', k <= n));
      await speak(text, id, caption(say, text));
    }
    if (id === run) home();
  }

  // ---------- questions ----------
  const q = $('#guideQ'), a = $('#guideA'), more = $('#guideMore'), rel = $('#guideRel');
  const local = e => lang === 'hi' && e.hi ? { ...e, ...e.hi } : e; // the entry in the visitor's language
  const pill = t => '<button type="button" data-ask>' + esc(t) + '</button>';
  // finds the answer to a question, in the visitor's language
  async function lookup(text) {
    if (/[\u0904-\u0939]/.test(text)) setLang('hi'); // asked in Hindi, answered in Hindi
    let hits;
    try { await load(); const same = all.find(e => e.q === text || e.hi?.q === text), found = (lang === 'hi' ? findHi : find)(text); hits = same ? [same, ...found.filter(e => e !== same)] : found; } catch { hits = null; }
    const best = hits && hits[0] && local(hits[0]);
    return {
      answer: best ? best.a : T(hits ? 'none' : 'offline'),
      url: best ? best.url : '/contact', label: best ? best.label : T('contact'),
      heading: T(best ? 'related' : 'try'), next: (best ? hits.slice(1, 3) : all.slice(0, 3)).map(e => local(e).q)
    };
  }

  async function ask(text) {
    text = text.trim(); if (!text) return input.focus();
    stop(); const id = run;
    q.textContent = text; input.value = ''; show('answer');
    const { answer, url, label, heading, next } = await lookup(text);
    if (id !== run) return;
    a.textContent = answer;
    more.href = url; $('span', more).textContent = label;
    $('#guideRelT').textContent = heading;
    rel.hidden = !next.length; $('div', rel).innerHTML = next.map(pill).join('');
    if (muted) return;
    talking(true); await speak(answer, id); if (id === run) talking(false);
  }

  btn.addEventListener('click', () => open(g.hidden));
  $$('[data-guide]').forEach(b => b.addEventListener('click', () => open(true)));
  $('#guideX').addEventListener('click', () => open(false));
  $('#guideBack').addEventListener('click', () => { home(); input.focus({ preventScroll: true }); });
  $('#guidePlay').addEventListener('click', tour);
  $('#guideStop').addEventListener('click', home);
  $('#guideForm').addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
  g.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) ask(b.textContent); });
  more.addEventListener('click', () => { if (more.pathname === location.pathname) open(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !g.hidden) open(false); });
  addEventListener('pagehide', stop);
  // the Hindi for every fixed text sits beside it in the HTML: data-hi, data-hi-label (aria-label), data-hi-hint (placeholder)
  const fixed = [['hi', e => e.textContent, (e, t) => (e.textContent = t)], ['hiLabel', e => e.getAttribute('aria-label'), (e, t) => e.setAttribute('aria-label', t)], ['hiHint', e => e.placeholder, (e, t) => (e.placeholder = t)]]
    .flatMap(([key, get, set]) => $$('[data-' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + ']').map(e => ({ en: get(e), hi: e.dataset[key], set: t => set(e, t) })));
  function setLang(l) {
    if (l === lang) return;
    lang = g.lang = l; const call = $('#call'); if (call) call.lang = l;
    fixed.forEach(f => f.set(f[l]));
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
  }
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.l)));
  const setMute = m => { muted = m; mute.setAttribute('aria-pressed', m); };
  mute.addEventListener('click', () => {
    setMute(!muted);
    if (muted) hush(); // the tour carries on as captions
    if (muted && g.dataset.view === 'answer') talking(false);
  });

  initCall({
    load, lookup, stop, caption, text: T, tour: () => SCRIPT[lang], lang: () => lang, used: () => used,
    close: () => { if (!g.hidden) open(false, false); },
    unmute: () => setMute(false),
    // true when the line was said to the end, false when something interrupted it
    say: async (text, onWord) => { const id = run; await speak(text, id, onWord); return id === run; }
  });
}
