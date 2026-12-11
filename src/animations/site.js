import { submitLead } from '@/helpers/lead';

// Page interactions, ported from the design file.
export function initSite() {
  const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  $$('[data-kbd]').forEach(k => k.textContent = isMac ? '⌘ K' : 'Ctrl K');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // entrance
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('loaded')));
  (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]) : Promise.resolve()).then(go);
  setTimeout(go, 1500);

  // menu: handled by nav.js

  // reveals
  const rv = $$('.rv');
  if ('IntersectionObserver' in window && !RM) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  // card tilt
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !RM) $$('[data-tilt]').forEach(c => {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 5 + 'deg'); c.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 4 + 'deg'); });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); });
  });

  // record stage: progress + word reveal
  const rec = $('.record-stage'), lead = $('[data-words]', rec), flow = $$('.flow li', rec);
  lead.innerHTML = lead.textContent.trim().split(/\s+/).map(w => '<span class="w">' + w + '</span>').join(' ');
  const ws = $$('.w', lead);
  window.__rec = 0;
  const gBtnEl = $('#guideBtn'), gOpen = () => !$('#guide').hidden;
  const nav = $('#nav'), darkSecs = [$('.band'), $('.foot')];
  function onScroll() {
    const r = rec.getBoundingClientRect(), span = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / span)); window.__rec = p;
    const k = RM ? ws.length : Math.round(Math.min(1, Math.max(0, p / .7)) * ws.length);
    ws.forEach((w, i) => w.classList.toggle('on', i < k));
    flow.forEach((li, i) => li.classList.toggle('on', RM || p > .2 + i * .14));
    const an = $('.anchor', rec).getBoundingClientRect(); rec.style.setProperty('--hy', (an.top + an.height / 2) + 'px'); // glow sits behind the mark
    rec.style.setProperty('--fp', RM ? 1 : Math.min(1, Math.max(0, (p - .2) / .56))); // progress rail under the lifecycle steps
    const y = nav.offsetHeight / 2;
    gBtnEl.classList.toggle('show', scrollY > innerHeight * .55 || gOpen());
    nav.classList.toggle('nav--dark', darkSecs.some(s => { const b = s.getBoundingClientRect(); return b.top <= y && b.bottom > y; }));
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------- ActyvateHR AI command bar (sample data) ----------
  const QS = [
    { q: 'Who is on leave next week in Sales?', a: `<h3>3 people out, coverage stays fine</h3><div class="people"><span><i>RK</i>Rohan K · Mon to Wed</span><span><i>SL</i>Sara L · Thu</span><span><i>NV</i>Neha V · all week</span></div><div class="hbars"><div><span>Mon</span><span class="bar"><i style="--v:.72"></i></span><span>72%</span></div><div><span>Wed</span><span class="bar"><i style="--v:.8"></i></span><span>80%</span></div><div><span>Fri</span><span class="bar"><i style="--v:.88"></i></span><span>88%</span></div></div><div class="acts"><span>Notify Sales lead</span><span>Open team calendar</span></div>` },
    { q: 'Which open roles are past 30 days?', a: `<h3>2 roles need attention</h3><div class="hbars"><div><span>Data analyst</span><span class="bar"><i style="--v:.92"></i></span><span>41d</span></div><div><span>Store manager</span><span class="bar"><i style="--v:.78"></i></span><span>34d</span></div><div><span>QA engineer</span><span class="bar"><i style="--v:.4"></i></span><span>18d</span></div></div><div class="draft">Suggestion: widen the Data analyst search to Pune and Hyderabad. 14 past applicants scored above 80 on the skills check.</div><div class="acts"><span>Reinvite past applicants</span><span>Edit posting</span></div>` },
    { q: 'Show reviews due this month', a: `<h3>11 reviews due, 4 already drafted</h3><div class="hbars"><div><span>Engineering</span><span class="bar"><i style="--v:.6"></i></span><span>3/5</span></div><div><span>Operations</span><span class="bar"><i style="--v:.25"></i></span><span>1/4</span></div><div><span>Finance</span><span class="bar"><i style="--v:.02"></i></span><span>0/2</span></div></div><div class="acts"><span>Remind managers</span><span>Pull goal notes</span></div>` },
    { q: 'Draft an offer for Arjun Mehta', a: `<h3>Offer draft ready for review</h3><div class="draft">Hi Arjun, we're delighted to offer you the role of Data Analyst at our Pune office, starting 3 November. Your compensation and benefits are attached for your review.</div><div class="acts"><span>Band B2 · within budget</span><span>Needs HR approval</span></div>` }
  ];
  const sugg = $('#sugg'), ans = $('#ans'), askIn = $('#askIn');
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const QI = ['<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>', '<path d="M6 2h12M6 22h12M7 2v4l5 6-5 6v4M17 2v4l-5 6 5 6v4"/>', '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'];
  QS.forEach((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', 'false'); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + QI[i] + '</svg><span>' + x.q + '</span>'; b.addEventListener('click', () => { auto = false; ask(i); }); sugg.appendChild(b); });
  let typing = 0, auto = true, qi = 0;
  function show(i, q) {
    ans.innerHTML = '<p class="q">&gt; ' + esc(q || QS[i].q) + '</p>' + QS[i].a;
    ans.classList.remove('fresh'); void ans.offsetWidth; ans.classList.add('fresh');
    $$('.bar i', ans).forEach(x => { const v = x.style.getPropertyValue('--v'); x.style.setProperty('--v', 0); requestAnimationFrame(() => requestAnimationFrame(() => x.style.setProperty('--v', v))); });
  }
  function ask(i) {
    qi = i; clearInterval(typing);
    [...sugg.children].forEach((b, k) => b.setAttribute('aria-selected', k === i));
    const t = QS[i].q;
    if (RM) { askIn.value = t; show(i); return; }
    let n = 0; askIn.value = '';
    typing = setInterval(() => { askIn.value = t.slice(0, ++n); if (n >= t.length) { clearInterval(typing); setTimeout(() => show(i), 200); } }, 26);
  }
  show(0); sugg.children[0].setAttribute('aria-selected', 'true'); askIn.value = QS[0].q;
  askIn.addEventListener('focus', () => auto = false);
  askIn.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const v = askIn.value.trim().toLowerCase(); if (!v) return;
    const hit = QS.findIndex(x => x.q.toLowerCase().split(/\s+/).filter(w => w.length > 3).some(w => v.includes(w.replace(/[?]/g, ''))));
    if (hit >= 0) { [...sugg.children].forEach((b, k) => b.setAttribute('aria-selected', k === hit)); show(hit, askIn.value); }
    else { ans.innerHTML = '<p class="q">' + esc(askIn.value) + '</p><h3>In the live product, ActyvateHR AI answers from your HR record.</h3><p>This preview knows four sample questions. Pick one above.</p>'; }
  });
  let cyc = 0;
  if ('IntersectionObserver' in window && !RM) new IntersectionObserver(es => es.forEach(e => { clearInterval(cyc); if (e.isIntersecting) cyc = setInterval(() => { if (auto) ask((qi + 1) % QS.length); }, 4800); }), { threshold: .4 }).observe($('.pal-stage'));
  const openAsk = () => { auto = false; $('#ask').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); setTimeout(() => { askIn.focus({ preventScroll: true }); askIn.select(); }, RM ? 0 : 700); };
  $$('[data-try]').forEach(b => b.addEventListener('click', openAsk));
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openAsk(); } });

  // ---------- Monday brief ----------
  const BR = [
    { t: 'Owner AI brief', d: 'Week of 12 Oct', k: [['412', 'headcount'], ['3.1%', 'monthly attrition'], ['96%', 'payroll ready']], l: [['Overtime in Plant 2 is 18% above plan. Two shifts need a fourth operator.', 'Cost'], ['Q4 hiring is on track: 9 of 12 roles filled within budget.', 'Screening'], ['One compliance filing is due Friday. HR has it drafted.', 'Risk']] },
    { t: 'HR manager AI brief', d: 'Week of 12 Oct', k: [['14', 'open roles'], ['11', 'reviews due'], ['6', 'leave approvals']], l: [['The Data analyst role is 41 days open. AI found 14 strong past applicants to reinvite.', 'Screening'], ['Four new joiners start Monday. Laptops and documents are confirmed.', 'Onboarding'], ['The Diwali holiday calendar for India teams is ready to publish.', 'Policy']] },
    { t: 'Department head AI brief', d: 'Operations · 38 people', k: [['92%', 'coverage'], ['3', 'out next week'], ['2', 'check-ins due']], l: [['Wednesday coverage dips to 80%. A swap with the night shift is suggested.', 'Coverage'], ["Priya's Q3 review is drafted by AI. Add your notes before the 20th.", 'Performance'], ['Approve two leave requests before Thursday.', 'Action']] }
  ];
  const paper = $('#paper'), roles = $$('.role');
  function brief(i, anim) {
    const b = BR[i];
    const fill = () => { paper.innerHTML = `<div class="paper__top"><div><h3>${b.t}</h3><small>${b.d}</small></div><span class="sample">Sample data</span></div><div class="kpis">${b.k.map(k => `<div><b class="num">${k[0]}</b>${k[1]}</div>`).join('')}</div><ul class="todo">${b.l.map(x => `<li><span class="ring-dot" aria-hidden="true"></span><span>${esc(x[0])}</span><em>${x[1]}</em></li>`).join('')}</ul>`; paper.classList.remove('flip'); };
    roles.forEach((r, k) => { r.setAttribute('aria-selected', k === i); r.tabIndex = k === i ? 0 : -1; });
    if (!anim || RM) { fill(); return; } paper.classList.add('flip'); setTimeout(fill, 320);
  }
  roles.forEach((r, i) => r.addEventListener('click', () => brief(i, true)));
  $('.roles').addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault();
    const c = roles.findIndex(r => r.getAttribute('aria-selected') === 'true'), n = (c + (/Down|Right/.test(e.key) ? 1 : -1) + 3) % 3; roles[n].focus(); brief(n, true);
  });
  brief(0, false);

  // Stories stack with CSS position:sticky alone (no scaling, so the tabs stay crisp)

  // ---------- Integrations: glass carousel of tool cards, beamed into ActyvateHR ----------
  (() => {
    const TOOLS = ['LinkedIn', 'Naukri', 'Indeed', 'DocuSign', 'eSSL', 'ZKTeco', 'Tally', 'QuickBooks', 'ADP', 'Zoom', 'WhatsApp', 'Slack', 'Microsoft Teams', 'Google Workspace', 'Google Meet', 'Zoho CRM'];
    const N = TOOLS.length, TAU = Math.PI * 2, STEP = TAU / N, AGO = TOOLS.map((_, i) => 3 + (i * 7) % 52);
    const SANS = getComputedStyle(document.body).fontFamily, MONO = '"Geist Mono", ui-monospace, monospace';
    const short = n => n.replace('Microsoft ', 'MS ').replace('Google ', 'G ');
    const orb = $('#orbit'), cv = $('#orbitCanvas'), cx2 = cv.getContext('2d'), items = $$('.int-list li');
    const RMq = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const logo = new Image(); logo.src = '/favicon.svg';
    let W = 0, H = 0, rot = 0, vis = true, last = performance.now(), lit = new Set(), keep = new Set(), glow = 0;
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = Math.max(1, Math.round(W * d)); cv.height = Math.max(1, Math.round(H * d)); cx2.setTransform(d, 0, 0, d, 0, 0); };
    fit(); if ('ResizeObserver' in window) new ResizeObserver(fit).observe(cv);
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(orb);
    function card(c, front, s0) {
      const x = cx2, s = (.58 + .42 * (c.z + 1) / 2) * s0, sx = Math.max(.12, Math.abs(Math.cos(c.a))), isLit = (lit.size ? lit : keep).has(c.n), isFront = c === front, t = performance.now() / 1000;
      const hl = isLit ? glow : 0;
      x.save(); x.translate(c.x, c.y); x.scale(sx * s, s); x.globalAlpha = Math.min(1, (c.z < 0 ? .4 : .55 + .45 * c.z) + hl * .45);
      if (hl > .01) [[16, .07], [10, .14], [5, .28]].forEach(([o, al]) => { x.fillStyle = `rgba(255,255,255,${al * hl})`; x.beginPath(); x.roundRect(-78 - o, -50 - o, 156 + 2 * o, 100 + 2 * o, 14 + o); x.fill(); });
      x.fillStyle = isFront ? 'rgba(255,255,255,.97)' : `rgba(255,255,255,${.07 + .1 * hl})`;
      x.beginPath(); x.roundRect(-78, -50, 156, 100, 14); x.fill();
      x.strokeStyle = isFront || hl > .01 ? `rgba(255,255,255,${isFront ? 1 : .2 + .8 * hl})` : 'rgba(255,255,255,.2)'; x.lineWidth = 1.2 + 1.3 * hl; x.stroke();
      const gl = x.createLinearGradient(-78, -50, 40, 50); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fill();
      const dark = isFront;
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillStyle = dark ? '#0F2440' : '#F2F6FB'; x.font = `600 16px ${SANS}`; x.fillText(short(c.n), -62, -14);
      x.font = `500 10px ${MONO}`; x.fillStyle = dark ? '#52627A' : 'rgba(242,246,251,.72)';
      x.fillText(isFront ? 'SYNCING NOW' : `SYNCED ${AGO[c.i]}S AGO`, -62, 8);
      const pf = isFront ? (RMq ? .7 : (t * .8) % 1) : .3 + ((c.i * .37) % .7);
      x.fillStyle = dark ? 'rgba(15,36,64,.12)' : 'rgba(242,246,251,.16)'; x.beginPath(); x.roundRect(-62, 24, 124, 5, 3); x.fill();
      x.fillStyle = dark ? '#0A8FE0' : 'rgba(169,221,251,.75)'; x.beginPath(); x.roundRect(-62, 24, 124 * pf, 5, 3); x.fill();
      x.restore(); x.globalAlpha = 1;
    }
    function draw(now) {
      requestAnimationFrame(draw);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!vis || W < 20) return;
      const t = now / 1000, x = cx2;
      if (!RMq) rot -= dt * .2;
      glow += ((lit.size ? 1 : 0) - glow) * (1 - Math.exp(-dt * 9));
      x.clearRect(0, 0, W, H);
      const s0 = Math.min(1.12, W / 470), cx = W / 2, cy = H * .6, Rx = W * .36, coreY = H * .2, coreR = Math.min(W, H) * .1;
      x.strokeStyle = 'rgba(169,221,251,.16)'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy + H * .16, Rx + 40 * s0, H * .075, 0, 0, TAU); x.stroke();
      x.setLineDash([2, 10]); x.lineDashOffset = RMq ? 0 : -t * 30; x.strokeStyle = 'rgba(169,221,251,.45)'; x.beginPath(); x.ellipse(cx, cy + H * .16, Rx + 10 * s0, H * .06, 0, 0, TAU); x.stroke(); x.setLineDash([]);
      const cards = TOOLS.map((n, i) => { const a = i * STEP + rot; return { n, i, a, z: Math.cos(a), x: cx + Math.sin(a) * Rx, y: cy + Math.cos(a) * H * .06 }; }).sort((p, q) => p.z - q.z);
      const front = cards[cards.length - 1], aim = front;
      cards.filter(c => c.z < 0).forEach(c => card(c, front, s0));
      // beam from ActyvateHR down to the card in focus
      const as = (.58 + .42 * (aim.z + 1) / 2) * s0, bw = 70 * as * Math.max(.3, Math.abs(Math.cos(aim.a)));
      const bm = x.createLinearGradient(0, coreY, 0, aim.y - 50 * as); bm.addColorStop(0, 'rgba(0,163,249,.05)'); bm.addColorStop(1, 'rgba(0,163,249,.42)');
      x.fillStyle = bm; x.beginPath(); x.moveTo(cx - 5, coreY + coreR * .6); x.lineTo(cx + 5, coreY + coreR * .6); x.lineTo(aim.x + bw, aim.y - 50 * as); x.lineTo(aim.x - bw, aim.y - 50 * as); x.closePath(); x.fill();
      // ActyvateHR core
      const g = x.createRadialGradient(cx, coreY, coreR * .6, cx, coreY, coreR * 2.6); g.addColorStop(0, 'rgba(0,163,249,.55)'); g.addColorStop(1, 'rgba(0,163,249,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, coreY, coreR * 2.6, 0, TAU); x.fill();
      x.fillStyle = '#15305A'; x.beginPath(); x.arc(cx, coreY, coreR, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(0,163,249,.55)'; x.lineWidth = 1.5; x.stroke();
      if (logo.complete && logo.naturalWidth) { const lw = coreR * 1.22, lh = lw * logo.naturalHeight / logo.naturalWidth; x.drawImage(logo, cx - lw / 2, coreY - lh / 2, lw, lh); }
      cards.filter(c => c.z >= 0).forEach(c => card(c, front, s0));
    }
    requestAnimationFrame(draw);
    // hovering a flow in the list makes its tools glow white; the carousel itself never stops or steers
    const show = li => { items.forEach(o => o.classList.toggle('on', o === li)); if (li) { lit = new Set(li.dataset.tools.split(',')); keep = lit; } else lit = new Set(); };
    items.forEach(li => { li.addEventListener('pointerenter', () => show(li)); li.addEventListener('pointerleave', () => show(null)); li.addEventListener('focusin', () => show(li)); li.addEventListener('focusout', () => show(null)); });

  })();
  const ia = $('#intAll'), ig = $('#intGrid');
  ia.addEventListener('click', () => { const o = ig.hidden; ig.hidden = !o; ia.setAttribute('aria-expanded', o); ia.textContent = o ? 'Hide the full list' : 'See all 16 integrations'; });

  // ---------- Booking (three steps) ----------
  // Open times come from the sales calendar via netlify/functions/demo-slots (apps-script/demo-scheduler.gs).
  // Booking goes to netlify/functions/demo-book, which creates the Google Meet event, invites the lead and
  // emails them the link; then the Netlify form "book-demo" stores the lead (see helpers/lead.ts).
  // If the scheduler is not set up or unreachable, the same hours are offered and sales confirms by hand.
  const MODS = ['Screening', 'Assessments', 'Attendance', 'Reviews', 'Payroll', 'ActyvateHR AI'];
  const st = { step: 1, mods: ['Screening', 'Attendance'], day: 0, slot: null, data: {}, slots: null, live: false, note: '' };
  const bm = $('#bookMount');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  // fallback: weekdays 10:00-22:00 IST in 30-minute slots, at least 4 hours ahead (matches the scheduler defaults)
  const IST = 330;
  const fallbackSlots = () => {
    const out = [], earliest = Date.now() + 4 * 3600e3;
    for (let i = 0, n = 0; n < 10 && i < 31; i++) {
      const d = new Date(Date.now() + i * 864e5 + IST * 60e3), dow = d.getUTCDay();
      if (dow === 0 || dow === 6) continue;
      let any = false;
      for (let m = 600; m + 30 <= 1320; m += 30) { const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, m) - IST * 60e3; if (t >= earliest) { out.push(new Date(t)); any = true; } }
      if (any) n++;
    }
    return out;
  };
  let loading = null;
  const loadSlots = () => loading ??= (async () => {
    try {
      const r = await fetch('/.netlify/functions/demo-slots'), j = await r.json();
      if (!r.ok || !Array.isArray(j.slots) || !j.slots.length) throw new Error('no slots');
      st.slots = j.slots.map(x => new Date(x)); st.live = true;
    } catch (_) { st.slots = fallbackSlots(); st.live = false; }
    loading = null;
    if (st.step === 1) s1();
  })();
  // grouped by the visitor's own calendar day
  const byDay = () => { const g = new Map(); (st.slots || []).forEach(t => { const k = t.toDateString(); if (!g.has(k)) g.set(k, []); g.get(k).push(t); }); return [...g.values()]; };
  const steps = () => `<div class="bk-steps">${['Modules and time', 'Your details', 'Confirmed'].map((t, i) => `<span class="${st.step === i + 1 ? 'on' : st.step > i + 1 ? 'done' : ''}"><span class="ring-dot" aria-hidden="true"></span>${t}</span>`).join('')}</div>`;
  const whenTxt = () => st.slot ? st.slot.toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : '';
  const hm = t => t.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  function s1(focusSel) {
    st.step = 1; const days = byDay(); if (st.day >= days.length) st.day = 0; const today = days[st.day] || [];
    const slotsHtml = st.slots === null
      ? '<p class="bk-msg" aria-live="polite">Loading open times…</p>'
      : today.length ? `<div class="slots">${today.map(t => `<button type="button" class="slot" data-t="${t.toISOString()}" aria-pressed="${!!st.slot && +st.slot === +t}">${hm(t)}</button>`).join('')}</div>`
      : '<p class="bk-msg">No open times in the next two weeks. Email us and we will find one.</p>';
    bm.innerHTML = `${steps()}<fieldset><legend>Which modules should we show you?</legend><div class="mods">${MODS.map(m => `<label><input type="checkbox" name="mods" value="${m}"${st.mods.includes(m) ? ' checked' : ''}>${m}</label>`).join('')}</div></fieldset>
      <div style="margin-bottom:22px"><span class="lbl">Pick a day</span><div class="days-row">${days.map((ts, i) => { const x = ts[0]; return `<button type="button" class="day" data-d="${i}" aria-pressed="${i === st.day}"><span>${x.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${x.getDate()}</b><span>${x.toLocaleDateString(undefined, { month: 'short' })}</span></button>`; }).join('')}</div></div>
      <div><span class="lbl">Pick a time <small style="font-weight:400;color:var(--ink-2)">in your time zone (${esc(tz)}), 30 minutes</small></span>${slotsHtml}</div>
      <div class="bk-row" style="margin-top:24px"><button class="btn btn--ink btn--lg" type="button" id="bkNext">Next: your details<span class="arr">${arrow}</span></button></div><p class="bk-msg" id="bkMsg" aria-live="polite">${esc(st.note)}</p>`;
    st.note = '';
    const sync = () => st.mods = $$('input[name=mods]:checked', bm).map(i => i.value);
    $$('input[name=mods]', bm).forEach(i => i.onchange = sync);
    $$('.day', bm).forEach(b => b.onclick = () => { sync(); st.day = +b.dataset.d; st.slot = null; s1('.day[data-d="' + st.day + '"]'); });
    $$('.slot', bm).forEach(b => b.onclick = () => { st.slot = new Date(b.dataset.t); $$('.slot', bm).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#bkMsg').textContent = ''; });
    $('#bkNext').onclick = () => { sync(); const m = $('#bkMsg'); if (!st.mods.length) { m.textContent = 'Choose at least one module to see.'; return; } if (!st.slot) { m.textContent = 'Pick a time that suits you.'; $('.slot', bm)?.focus(); return; } s2(); };
    if (focusSel) $(focusSel, bm)?.focus();
  }
  function s2() {
    st.step = 2; const v = st.data;
    bm.innerHTML = `${steps()}<form id="bkForm" novalidate>
      <div class="two"><div class="field"><label for="bkN">Full name</label><input id="bkN" autocomplete="name" value="${esc(v.n || '')}" required></div>
      <div class="field"><label for="bkE">Work email</label><input id="bkE" type="email" autocomplete="email" value="${esc(v.e || '')}" placeholder="you@company.com" required></div></div>
      <div class="field"><label for="bkC">Company</label><input id="bkC" autocomplete="organization" value="${esc(v.c || '')}" required></div>
      <div class="two"><div class="field"><label for="bkH">Company size</label><select id="bkH" required><option value="">Select headcount</option>${['Under 50', '50–200', '200–500', '500–1,000', '1,000+'].map(o => `<option${v.h === o ? ' selected' : ''}>${o}</option>`).join('')}</select></div>
      <div class="field"><label for="bkR">Where are your teams?</label><select id="bkR">${['India', 'United States', 'Canada', 'India and North America'].map(o => `<option${v.r === o ? ' selected' : ''}>${o}</option>`).join('')}</select></div></div>
      <p style="color:var(--ink-2);margin-bottom:6px">${esc(whenTxt())} · ${esc(st.mods.join(', '))}</p>
      <div class="bk-row"><button class="btn btn--ink btn--lg" type="submit">Book my demo<span class="arr">${arrow}</span></button><button class="btn btn--tone" type="button" id="bkBack">Back</button></div>
      <p class="bk-msg" id="bkMsg" aria-live="polite"></p></form>`;
    $('#bkBack').onclick = () => s1();
    $('#bkN').focus();
    $('#bkForm').onsubmit = async e => {
      e.preventDefault();
      const f = { n: $('#bkN').value.trim(), e: $('#bkE').value.trim(), c: $('#bkC').value.trim(), h: $('#bkH').value, r: $('#bkR').value }; st.data = f;
      const m = $('#bkMsg'), bad = (id, t) => { m.textContent = t; $(id).focus(); };
      if (!f.n) return bad('#bkN', 'Add your name so we know who to expect.');
      if (!$('#bkE').checkValidity() || !f.e) return bad('#bkE', 'Enter a work email, like you@company.com.');
      if (!f.c) return bad('#bkC', 'Add your company name.');
      if (!f.h) return bad('#bkH', 'Choose your company size so we can price the go-live plan.');
      const btn = $('#bkForm button[type=submit]'); btn.disabled = true;
      const lead = { name: f.n, email: f.e, company: f.c, company_size: f.h, region: f.r, modules: st.mods.join(', '), slot: st.slot.toISOString() };
      let booked = false, meet = '';
      if (st.live) {
        m.textContent = 'Booking your time…';
        let r = null;
        try { r = await fetch('/.netlify/functions/demo-book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...lead, tz }) }); } catch (_) {}
        if (r && r.status === 409) { // someone took it a moment ago: pick again from fresh times
          st.slot = null; st.slots = null; st.note = 'That time was just taken. Pick another one.'; s1(); loadSlots(); return;
        }
        if (r && r.ok) { booked = true; meet = (await r.json().catch(() => ({}))).meet || ''; }
      }
      try {
        await submitLead('book-demo', { ...lead, meet_link: meet, scheduled: booked ? 'yes' : 'no' },
          { company_size: f.h, region: f.r, modules_count: st.mods.length });
      } catch (_) { if (!booked) { btn.disabled = false; return bad('#bkN', 'We could not send that. Check your connection and try again.'); } }
      s3(booked, meet);
    };
  }
  function s3(booked, meet) {
    st.step = 3; const f = st.data;
    const lead = booked
      ? `<p>We've emailed the Google Meet link and a calendar invite to ${esc(f.e)}. Accept the invite to keep it in your calendar.</p>${meet ? `<p style="margin-top:14px"><a class="btn btn--ink" href="${esc(meet)}" target="_blank" rel="noopener">Google Meet link<span class="arr">${arrow}</span></a></p>` : ''}`
      : `<p>We will confirm the time and send the agenda to ${esc(f.e)} within one business day.</p>`;
    bm.innerHTML = `${steps()}<div class="bk-done"><div class="big"><span class="ring-dot" aria-hidden="true"></span></div><h3>You're booked, ${esc(f.n.split(' ')[0])}.</h3>${lead}
      <div class="bk-sum"><div><span>When</span><b>${esc(whenTxt())}</b></div><div><span>Modules</span><b>${esc(st.mods.join(', '))}</b></div><div><span>Company</span><b>${esc(f.c)} · ${esc(f.h)}</b></div></div>
      ${booked ? '' : '<div class="bk-row" style="margin-top:20px"><button class="btn btn--tone" type="button" id="bkAgain">Change the time</button></div>'}</div>`;
    $('#bkAgain', bm)?.addEventListener('click', () => s1());
    $('.bk-done h3', bm).setAttribute('tabindex', '-1'); $('.bk-done h3', bm).focus();
  }
  s1();
  // fetch open times only when the booking section comes near, so page load stays light
  new IntersectionObserver((es, io) => { if (es.some(x => x.isIntersecting)) { io.disconnect(); loadSlots(); } }, { rootMargin: '800px 0px' }).observe(bm);


  // ---------- Talk to ActyvateHR: a spoken tour (browser voice, EN / Hindi) ----------
  const SCRIPT = {
    en: [['Hi, I am the ActyvateHR guide. ActyvateHR keeps every employee on one AI-powered record.'], ['It screens candidates with AI call interviews,', 'screen'], ['scores role-based skill tests fairly,', 'assess'], ['runs attendance and leave by region,', 'attend'], ["drafts 360-degree reviews from the quarter's notes,", 'review'], ['and hands payroll clean, approved data.', 'pay'], ['Nothing is sent until a person on your team approves it.', 'ai'], ['Book a 30-minute demo to see your own team inside.']],
    hi: [['नमस्ते, मैं ActyvateHR गाइड हूँ। ActyvateHR हर कर्मचारी को एक ही AI-संचालित रिकॉर्ड पर रखता है।'], ['यह AI कॉल इंटरव्यू से उम्मीदवारों की स्क्रीनिंग करता है,', 'screen'], ['भूमिका के अनुसार स्किल टेस्ट को निष्पक्ष रूप से स्कोर करता है,', 'assess'], ['क्षेत्र के अनुसार अटेंडेंस और छुट्टियाँ संभालता है,', 'attend'], ['तिमाही के नोट्स से 360-डिग्री रिव्यू का ड्राफ़्ट बनाता है,', 'review'], ['और पेरोल को साफ़, मंज़ूर किया हुआ डेटा देता है।', 'pay'], ['आपकी टीम की मंज़ूरी के बिना कुछ भी नहीं भेजा जाता।', 'ai'], ['अपनी टीम को अंदर देखने के लिए 30 मिनट का डेमो बुक करें।']]
  };
  const g = $('#guide'), gBtn = $('#guideBtn'), say = $('#guideSay'), play = $('#guidePlay');
  const SS = 'speechSynthesis' in window ? speechSynthesis : null;
  let lang = 'en', run = 0;
  const intro = { en: 'Want a one-minute spoken tour of what ActyvateHR does for your team?', hi: 'क्या आप एक मिनट में सुनना चाहेंगे कि ActyvateHR आपकी टीम के लिए क्या करता है?' };
  const caption = t => { say.innerHTML = t.split(' ').map(w => '<span class="w">' + esc(w) + '</span>').join(' '); return $$('.w', say); };
  const light = (sp, i) => sp.forEach((s, k) => s.classList.toggle('on', k <= i));
  const setIntro = () => light(caption(intro[lang]), 999);
  setIntro();
  const openG = o => { g.hidden = !o; gBtn.setAttribute('aria-expanded', o); if (o) setTimeout(() => play.focus(), 50); else { stop(); gBtn.focus(); } };
  gBtn.addEventListener('click', () => openG(g.hidden));
  $$('[data-guide]').forEach(b => b.addEventListener('click', () => openG(true)));
  $('#guideX').addEventListener('click', () => openG(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!g.hidden) openG(false); } });
  $$('.lang button', g).forEach(b => b.addEventListener('click', () => { lang = b.dataset.l; $$('.lang button', g).forEach(x => x.setAttribute('aria-pressed', x === b)); stop(); setIntro(); }));
  function stop() { run++; if (SS) SS.cancel(); g.classList.remove('talking'); play.textContent = 'Play the tour'; $$('.guide__chips a').forEach(a => a.classList.remove('lit')); }
  const pickVoice = l => { if (!SS) return null; const vs = SS.getVoices(); return vs.find(v => v.lang.toLowerCase().startsWith(l === 'hi' ? 'hi' : 'en-in')) || vs.find(v => v.lang.toLowerCase().startsWith(l)) || null; };
  function speakLine(text, id) {
    return new Promise(res => {
      const sp = caption(text); let i = -1;
      const tick = () => { if (id !== run) { clearInterval(tm); return res(); } light(sp, ++i); if (i >= sp.length) { clearInterval(tm); } };
      let tm = 0;
      if (SS) {
        const u = new SpeechSynthesisUtterance(text); const v = pickVoice(lang); if (v) u.voice = v; u.lang = v ? v.lang : (lang === 'hi' ? 'hi-IN' : 'en-IN'); u.rate = 1;
        let got = false;
        u.onboundary = ev => { if (ev.name && ev.name !== 'word') return; got = true; let p = 0, k = 0; const words = text.split(' '); while (k < words.length && p + words[k].length < ev.charIndex) { p += words[k].length + 1; k++; } light(sp, k); };
        u.onstart = () => setTimeout(() => { if (!got) tm = setInterval(tick, 330); }, 400);
        u.onend = u.onerror = () => { clearInterval(tm); light(sp, 999); setTimeout(res, 120); };
        SS.speak(u);
        setTimeout(() => { if (!SS.speaking && id === run && i < 0 && !got) { SS.cancel(); tm = setInterval(() => { tick(); if (i >= sp.length) { clearInterval(tm); setTimeout(res, 300); } }, 330); } }, 1600);
      } else tm = setInterval(() => { tick(); if (i >= sp.length) { clearInterval(tm); setTimeout(res, 300); } }, 330);
    });
  }
  async function tour() {
    const id = ++run; g.classList.add('talking'); play.textContent = 'Stop';
    for (const [t, c] of SCRIPT[lang]) {
      if (id !== run) return;
      $$('.guide__chips a').forEach(a => a.classList.toggle('lit', a.dataset.c === c));
      await speakLine(t, id);
    }
    if (id === run) { g.classList.remove('talking'); play.textContent = 'Play again'; $$('.guide__chips a').forEach(a => a.classList.remove('lit')); }
  }
  play.addEventListener('click', () => { if (g.classList.contains('talking')) stop(); else tour(); });
  $$('.guide__chips a').forEach(a => a.addEventListener('click', () => openG(false)));

}
