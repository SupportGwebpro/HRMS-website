// POST /.netlify/functions/demo-book
// Books a demo on the sales calendar via the demo scheduler Apps Script (apps-script/demo-scheduler.gs):
// a Google Meet event, calendar invites to the lead and the sales inbox, and a confirmation email.
// Called by the booking widget (src/animations/booking.js) before it sends the Netlify form "book-demo".
//
// Responses: 200 {ok, meet, start} | 409 {conflict} slot no longer free | 400 bad input | 503 not configured | 502 error.
// Environment variables (scope: Functions): SCHEDULER_URL, SCHEDULER_SECRET.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FIELDS = ['name', 'email', 'company', 'company_size', 'region', 'modules', 'slot', 'tz'];

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'method' });
  const url = process.env.SCHEDULER_URL, secret = process.env.SCHEDULER_SECRET;
  if (!url || !secret) return reply(503, { error: 'not_configured' });

  let input;
  try { input = JSON.parse(event.body || '{}'); } catch { return reply(400, { error: 'bad_json' }); }
  if (input['bot-field']) return reply(200, { ok: true, meet: '' }); // honeypot: pretend success, book nothing
  const lead = Object.fromEntries(FIELDS.map(k => [k, String(input[k] ?? '').slice(0, 300)]));
  if (!lead.name || !EMAIL_RE.test(lead.email) || isNaN(Date.parse(lead.slot))) return reply(400, { error: 'invalid' });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action: 'book', lead }),
      redirect: 'follow',
    });
    const data = await res.json();
    if (data.conflict) return reply(409, { conflict: true });
    if (!data.ok) throw new Error(data.error || `status ${res.status}`);
    return reply(200, { ok: true, meet: data.meet || '', start: data.start });
  } catch (e) {
    console.error('demo-book:', e.message);
    return reply(502, { error: 'scheduler_unavailable' });
  }
};

const reply = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});
