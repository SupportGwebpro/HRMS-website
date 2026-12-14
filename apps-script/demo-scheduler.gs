// ActyvateHR demo scheduler (Google Apps Script web app).
//
// Runs as the SALES Google account. That account's primary calendar is the source of truth:
// open times are read from it, and each booking creates an event on it with a Google Meet link,
// invites the lead, SALES_INBOX and MANAGER_EMAIL, and emails the lead a confirmation with the link.
// Every booking attempt is logged to the sheet "ActyvateHR demo bookings" in this account's Drive
// (created on the first booking; set LOG_SHEET_ID to use an existing sheet instead).
//
// Called only by the site's Netlify functions (netlify/functions/demo-slots.mjs and demo-book.mjs),
// never by browsers. Setup steps: docs/FORMS.md, section "Demo scheduler".
//
// Needs the advanced service "Google Calendar API" (Services + in the Apps Script editor).

const SECRET = 'paste-the-scheduler-secret-here'; // same value as SCHEDULER_SECRET in Netlify
const SALES_INBOX = '';                           // e.g. 'sales@actyvatehr.com'; invited, and the reply-to address; '' to skip
const MANAGER_EMAIL = '';                         // e.g. 'manager@actyvatehr.com'; invited to every demo; '' to skip
const TZ = 'Asia/Kolkata';                        // host time zone for the hours below
const DAY_START = 10;                             // first slot starts 10:00
const DAY_END = 22;                               // last slot ends 22:00
const SLOT_MIN = 30;                              // meeting length and slot step, minutes
const DAYS_AHEAD = 10;                            // weekdays offered
const MIN_NOTICE_H = 4;                           // no slots sooner than this many hours from now
const LOG_SHEET_ID = '';                          // optional: ID of an existing sheet; bookings go to its "Bookings" tab

function doPost(e) {
  let body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { return json({ error: 'bad_json' }); }
  if (body.secret !== SECRET) return json({ error: 'forbidden' });
  if (body.action === 'slots') return json({ tz: TZ, minutes: SLOT_MIN, slots: openSlots().map(d => d.toISOString()) });
  if (body.action === 'book') return json(book(body.lead || {}));
  return json({ error: 'unknown_action' });
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

const pad = n => String(n).padStart(2, '0');

// Every slot inside the working hours of the next DAYS_AHEAD weekdays (host time zone), after the notice period.
function allSlots() {
  const out = [], earliest = Date.now() + MIN_NOTICE_H * 3600e3;
  let days = 0;
  for (let i = 0; days < DAYS_AHEAD && i < 31; i++) {
    const t = new Date(Date.now() + i * 864e5);
    if (Number(Utilities.formatDate(t, TZ, 'u')) > 5) continue; // 6 = Saturday, 7 = Sunday
    const ymd = Utilities.formatDate(t, TZ, 'yyyy-MM-dd'), off = Utilities.formatDate(t, TZ, 'XXX');
    let any = false;
    for (let m = DAY_START * 60; m + SLOT_MIN <= DAY_END * 60; m += SLOT_MIN) {
      const s = new Date(`${ymd}T${pad(Math.floor(m / 60))}:${pad(m % 60)}:00${off}`);
      if (s.getTime() >= earliest) { out.push(s); any = true; }
    }
    if (any) days++;
  }
  return out;
}

// Busy ranges on the primary calendar (free/busy respects "free" events and declined invites).
function busy(from, to) {
  const r = Calendar.Freebusy.query({ timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: 'primary' }] });
  return ((r.calendars && r.calendars.primary && r.calendars.primary.busy) || []).map(b => [new Date(b.start).getTime(), new Date(b.end).getTime()]);
}

const overlaps = (s, ranges) => { const a = s.getTime(), b = a + SLOT_MIN * 60e3; return ranges.some(([x, y]) => a < y && b > x); };

function openSlots() {
  const all = allSlots();
  if (!all.length) return [];
  const ranges = busy(all[0], new Date(all[all.length - 1].getTime() + SLOT_MIN * 60e3));
  return all.filter(s => !overlaps(s, ranges));
}

function book(l) {
  const email = String(l.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'email' };
  const start = new Date(l.slot);
  if (isNaN(start) || !allSlots().some(s => s.getTime() === start.getTime())) { logBooking(l, 'conflict: not an open slot'); return { conflict: true }; }
  const end = new Date(start.getTime() + SLOT_MIN * 60e3);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // two visitors booking at once cannot both get the same slot
  try {
    if (overlaps(start, busy(start, end))) { logBooking(l, 'conflict: slot taken'); return { conflict: true }; }
    const name = clip(l.name, 80), company = clip(l.company, 120);
    // lead, sales and manager; the organizer (this account) is on the event already. Duplicates are skipped.
    const attendees = [{ email, displayName: name || undefined }];
    [SALES_INBOX, MANAGER_EMAIL].forEach(g => { if (g && !attendees.some(a => a.email.toLowerCase() === g.toLowerCase())) attendees.push({ email: g }); });
    const ev = Calendar.Events.insert({
      summary: `ActyvateHR demo · ${company || name || email}`,
      description: [
        'ActyvateHR product demo (30 minutes, Google Meet).',
        '',
        `Name: ${name}`, `Email: ${email}`, `Company: ${company}`,
        `Company size: ${clip(l.company_size, 40)}`, `Teams in: ${clip(l.region, 60)}`,
        `Modules to show: ${clip(l.modules, 200)}`,
      ].join('\n'),
      start: { dateTime: start.toISOString(), timeZone: TZ },
      end: { dateTime: end.toISOString(), timeZone: TZ },
      attendees,
      guestsCanModify: false,
      reminders: { useDefault: true },
      conferenceData: { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
    }, 'primary', { conferenceDataVersion: 1, sendUpdates: 'all' }); // sendUpdates: Google emails the invite, which adds it to the lead's calendar
    const meet = ev.hangoutLink || ((ev.conferenceData && ev.conferenceData.entryPoints) || []).map(p => p.uri).find(u => /meet\.google/.test(u)) || '';
    confirm(email, name, start, meet, validTz(l.tz));
    logBooking(l, 'booked', meet, ev.id);
    return { ok: true, meet, start: start.toISOString(), event: ev.id };
  } finally {
    lock.releaseLock();
  }
}

// Branded confirmation, in addition to Google's calendar invite.
function confirm(to, name, start, meet, tz) {
  const when = Utilities.formatDate(start, tz, "EEEE, d MMMM yyyy 'at' h:mm a") + ` (${tz})`;
  const first = esc((name || '').split(' ')[0] || 'there');
  MailApp.sendEmail({
    to,
    name: 'ActyvateHR',
    replyTo: SALES_INBOX || undefined,
    subject: `Your ActyvateHR demo: ${Utilities.formatDate(start, tz, 'EEE d MMM, h:mm a')}`,
    htmlBody:
      `<p>Hi ${first},</p>` +
      `<p>Your 30-minute ActyvateHR demo is booked for <b>${esc(when)}</b>.</p>` +
      (meet ? `<p><a href="${esc(meet)}" style="display:inline-block;padding:12px 20px;background:#12325B;color:#fff;border-radius:999px;text-decoration:none">Join with Google Meet</a></p><p>Or copy this link: ${esc(meet)}</p>` : '') +
      `<p>A calendar invite is on its way too. Accept it to keep the meeting in your calendar. To change the time, reply to this email.</p>` +
      `<p>The ActyvateHR team</p>`,
    body: `Hi ${name || 'there'},\n\nYour 30-minute ActyvateHR demo is booked for ${when}.\n${meet ? 'Join with Google Meet: ' + meet + '\n' : ''}\nA calendar invite is on its way too. To change the time, reply to this email.\n\nThe ActyvateHR team`,
  });
}

function validTz(tz) {
  try { if (tz) { Utilities.formatDate(new Date(), tz, 'Z'); return tz; } } catch (_) {}
  return TZ;
}
const clip = (v, n) => String(v || '').replace(/[\r\n]+/g, ' ').trim().slice(0, n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Booking log ----------
const LOG_HEAD = ['logged_at', 'status', 'slot_ist', 'name', 'email', 'company', 'company_size', 'region', 'modules', 'lead_tz', 'meet_link', 'event_id'];

function logSheet() {
  const props = PropertiesService.getScriptProperties();
  const id = LOG_SHEET_ID || props.getProperty('LOG_SHEET_ID');
  if (id) {
    // existing sheet: write to its "Bookings" tab, created if missing, so other tabs stay untouched
    const ss = SpreadsheetApp.openById(id);
    return ss.getSheetByName('Bookings') || ss.insertSheet('Bookings');
  }
  const ss = SpreadsheetApp.create('ActyvateHR demo bookings');
  props.setProperty('LOG_SHEET_ID', ss.getId());
  const sh = ss.getSheets()[0];
  sh.setName('Bookings');
  sh.appendRow(LOG_HEAD);
  sh.setFrozenRows(1);
  return sh;
}

// Never lets a logging problem stop a booking.
function logBooking(l, status, meet, eventId) {
  try {
    const sh = logSheet();
    if (sh.getLastRow() === 0) sh.appendRow(LOG_HEAD);
    const slot = new Date(l.slot);
    sh.appendRow([
      new Date(), status,
      isNaN(slot) ? String(l.slot || '') : Utilities.formatDate(slot, TZ, 'yyyy-MM-dd HH:mm'),
      clip(l.name, 80), clip(l.email, 120), clip(l.company, 120), clip(l.company_size, 40),
      clip(l.region, 60), clip(l.modules, 200), clip(l.tz, 60), meet || '', eventId || '',
    ]);
  } catch (e) {
    console.error('booking log failed: ' + e);
  }
}
