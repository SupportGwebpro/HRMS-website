// Netlify runs this after every verified (non-spam) form submission, because of the file name.
// It forwards the submission to a Google Apps Script web app that appends a row to the leads sheet
// (one tab per form). The script code and setup steps are in docs/FORMS.md.
//
// Environment variables (Netlify > Site configuration > Environment variables, scope: Functions):
//   SHEETS_WEBHOOK_URL     the Apps Script web app URL (ends in /exec)
//   SHEETS_WEBHOOK_SECRET  any long random string; the same value goes in the Apps Script
// If either is missing, the lead is still stored in Netlify and emailed; only the sheet row is skipped.

export const handler = async (event) => {
  const url = process.env.SHEETS_WEBHOOK_URL;
  const secret = process.env.SHEETS_WEBHOOK_SECRET;
  if (!url || !secret) {
    console.warn('submission-created: SHEETS_WEBHOOK_URL or SHEETS_WEBHOOK_SECRET not set; sheet row skipped');
    return { statusCode: 200, body: 'skipped' };
  }

  const { payload } = JSON.parse(event.body || '{}');
  const { form_name: form, created_at: createdAt, data = {} } = payload || {};
  // drop Netlify's own fields (ip, user agent, its referrer) and the honeypot
  const { ip: _ip, user_agent: _ua, referrer: _ref, 'bot-field': _bot, ...fields } = data;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, form, createdAt, fields }),
    redirect: 'follow',
  });
  if (!res.ok) {
    console.error('submission-created: sheet webhook returned', res.status);
    return { statusCode: 502, body: 'sheet webhook failed' };
  }
  return { statusCode: 200, body: 'ok' };
};
