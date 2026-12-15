// Demo booking widget (three steps), mounted into #bookMount by components/sections/BookDemo.astro.
// Used on the home page (bottom section) and on /book-demo/.
import { submitLead } from '@/helpers/lead';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

export function initBooking(bm) {
  // Open times come from the sales calendar via netlify/functions/demo-slots (apps-script/demo-scheduler.gs).
  // Booking goes to netlify/functions/demo-book, which creates the Google Meet event, invites the lead and
  // emails them the link; then the Netlify form "book-demo" stores the lead (see helpers/lead.ts).
  // If the scheduler is not set up or unreachable, the same hours are offered and sales confirms by hand.
  const MODS = ['AI Candidate Screening', 'AI Candidate Assessment', 'Attendance and leave', 'Performance Management System', 'ActyvateHR AI'];
  const st = { step: 1, mods: ['AI Candidate Screening', 'Attendance and leave'], day: 0, slot: null, data: {}, slots: null, live: false, note: '' };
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
}
