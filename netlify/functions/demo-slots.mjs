// GET /.netlify/functions/demo-slots
// Open demo times from the sales calendar, via the demo scheduler Apps Script (apps-script/demo-scheduler.gs).
// Called by the booking widget (src/animations/booking.js). The script URL and secret stay server-side.
//
// Environment variables (scope: Functions): SCHEDULER_URL (Apps Script web app, ends in /exec), SCHEDULER_SECRET.
// Without them it answers 503 and the widget falls back to manual confirmation.

export const handler = async () => {
  const url = process.env.SCHEDULER_URL, secret = process.env.SCHEDULER_SECRET;
  if (!url || !secret) return reply(503, { error: 'not_configured' });
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action: 'slots' }),
      redirect: 'follow',
    });
    const data = await res.json();
    if (!res.ok || !Array.isArray(data.slots)) throw new Error(data.error || `status ${res.status}`);
    // the CDN may reuse this for a minute; booking re-checks the calendar anyway
    return reply(200, { slots: data.slots, minutes: data.minutes || 30 }, { 'Netlify-CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' });
  } catch (e) {
    console.error('demo-slots:', e.message);
    return reply(502, { error: 'scheduler_unavailable' });
  }
};

const reply = (statusCode, body, extra = {}) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  body: JSON.stringify(body),
});
