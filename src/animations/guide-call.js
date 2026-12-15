// The guide "calls" the visitor once per visit: a lightly blurred full-screen window with Accept, Decline and a countdown, then the spoken tour. Visitors can stop it by typing a question at any point; it carries on from the same line afterwards.
// Answers, recordings and language come from guide.js through `guide`.
import { createVoiceOrb } from './voice-orb.js';

const WAIT = 8; // seconds after the site opens
const RINGS = 15; // seconds it rings before giving up
const SEEN = 'ahr-guide-call';

export function initCall(guide) {
  const c = document.getElementById('call');
  if (!c || !c.showModal) return;
  const $ = s => c.querySelector(s), T = guide.text;
  const you = $('#callYou'), says = $('#callSays'), more = $('#callMore'), status = $('#callStatus'), go = $('#callGo'), input = $('#callIn');
  const orb = createVoiceOrb($('#callOrb'));
  let clock = 0, count = 0, tone = null, at = 0; // at: the tour line it has reached
  const script = () => [T('hello'), ...guide.tour().slice(1), T('done')], touring = () => at < script().length;

  const state = s => {
    c.dataset.state = s; orb.speak(s === 'speaking');
    go.hidden = !(touring() && s === 'idle');
    if (s !== 'ring') status.textContent = T(s);
  };
  const seen = () => { try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode: it may ring again */ } };

  // a soft two-note ring, once. Browsers only allow sound after the visitor has clicked something.
  function chime() {
    if (!navigator.userActivation?.hasBeenActive) return;
    try {
      tone = new AudioContext();
      [0, .18, 1.1, 1.28].forEach((at, i) => {
        const o = tone.createOscillator(), v = tone.createGain(), t = tone.currentTime + at;
        o.frequency.value = i % 2 ? 784 : 587; o.connect(v).connect(tone.destination);
        v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.07, t + .03); v.gain.exponentialRampToValueAtTime(.0001, t + .7);
        o.start(t); o.stop(t + .75);
      });
    } catch { tone = null; }
  }
  const hush = () => { if (tone) { tone.close(); tone = null; } };

  // the guide has finished: the visitor can type, or carry on with the tour
  const wait = () => { state('idle'); if (matchMedia('(hover:hover)').matches) input.focus({ preventScroll: true }); };

  // says a line with captions; true when it was said to the end
  async function talk(text) {
    state('speaking');
    const light = guide.caption(says, text), box = says.parentElement, lit = says.children;
    box.scrollTop = 0;
    const follow = i => { // a long answer on a small screen scrolls along with the voice
      light(i);
      const w = lit[Math.min(i, lit.length - 1)];
      if (w && box.scrollHeight > box.clientHeight) box.scrollTop = i >= lit.length ? box.scrollHeight : Math.max(0, w.offsetTop - box.offsetTop - box.clientHeight / 2);
    };
    return await guide.say(text, follow) && c.open;
  }

  const link = (url, label) => { more.href = url; more.firstElementChild.textContent = label; more.hidden = false; };

  async function tour() {
    guide.stop();
    const lines = script();
    you.textContent = '';
    for (; at < lines.length; at++) {
      if (at === lines.length - 2) link('/book-demo', T('demo')); else if (at < lines.length - 2) more.hidden = true;
      if (!await talk(lines[at])) return; // stopped by a question, a new language or the end of the call
    }
    wait();
  }

  async function answer(text) {
    text = text.trim(); if (!text) return;
    guide.stop(); at = Math.max(at, 1); // the greeting is said once, even when interrupted
    you.textContent = text; input.value = ''; says.textContent = ''; more.hidden = true;
    state('thinking');
    const r = await guide.lookup(text);
    if (!c.open || you.textContent !== text) return;
    link(r.url, r.label);
    if (await talk(r.answer)) wait();
  }

  function ring() {
    if (c.open) return;
    seen(); state('ring'); c.showModal(); orb.open(true); chime();
    let left = RINGS;
    const show = () => { $('#callLeft').textContent = left; $('#callArc').style.strokeDashoffset = 1 - left / RINGS; };
    show(); clearInterval(count);
    count = setInterval(() => { if (document.hidden) return; left--; show(); if (left <= 0) c.close(); }, 1000);
  }

  function accept() {
    seen(); hush(); clearInterval(count); guide.stop(); guide.unmute();
    if (!c.open) c.showModal();
    const from = Date.now(), time = $('#callTime');
    const tick = () => { const s = Math.floor((Date.now() - from) / 1000); time.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    tick(); clearInterval(clock); clock = setInterval(tick, 1000);
    you.textContent = ''; more.hidden = true; orb.open(true);
    guide.load().catch(() => {});
    at = 0; tour();
    $('#callEnd').focus({ preventScroll: true });
  }

  $('#callYes').addEventListener('click', accept);
  c.querySelectorAll('[data-end]').forEach(b => b.addEventListener('click', () => c.close()));
  c.addEventListener('close', () => { hush(); guide.stop(); clearInterval(clock); clearInterval(count); orb.open(false); }); // also Escape
  go.addEventListener('click', tour);
  $('#callForm').addEventListener('submit', e => { e.preventDefault(); answer(input.value); });
  more.addEventListener('click', () => { if (more.pathname === location.pathname) c.close(); });
  c.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => {
    if (c.dataset.state === 'speaking' && touring() && !you.textContent) tour(); else if (c.dataset.state !== 'ring') state(c.dataset.state);
  }));
  document.querySelectorAll('[data-call]').forEach(b => b.addEventListener('click', () => { guide.close(); accept(); }));

  // rings once per visit, when the visitor is not in the middle of something
  let been = false;
  try { been = !!sessionStorage.getItem(SEEN); } catch { /* storage blocked */ }
  if (been) return;
  const timer = setInterval(() => {
    if (c.open || guide.used()) return clearInterval(timer);
    if (document.hidden || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.querySelector('header [aria-expanded="true"]')) return;
    if (performance.now() >= WAIT * 1000) { clearInterval(timer); ring(); }
  }, 250);
}
