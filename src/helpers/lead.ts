// Sends a lead form to Netlify Forms and tells GTM about it.
// Netlify stores each submission, emails it (Forms > Notifications in the Netlify UI) and fires
// netlify/functions/submission-created.mjs, which appends a row to the Google Sheet.
// Every form name used here must also exist as a hidden form in components/tracking/NetlifyForms.astro,
// or Netlify drops the submission. Setup: docs/FORMS.md
//
// The GTM event carries no personal data (no name, email or phone), only the form name and safe
// context, so analytics and ad tags never receive PII.

export type LeadForm = 'book-demo' | 'contact' | 'quote' | 'newsletter';

const ATTR_KEY = 'ahr-attribution';

/** First-touch campaign parameters for this visit, saved by TrackingHead.astro. */
function attribution(): Record<string, string> {
  try { return JSON.parse(sessionStorage.getItem(ATTR_KEY) || '{}'); } catch { return {}; }
}

export async function submitLead(
  form: LeadForm,
  fields: Record<string, string>,
  context: Record<string, string | number> = {},
): Promise<void> {
  const body = new URLSearchParams({
    'form-name': form,
    ...fields,
    ...attribution(),
    page: location.pathname,
    'bot-field': '',
  });

  if (import.meta.env.DEV) {
    // astro dev has no Netlify form endpoint: log instead of failing
    console.info('[lead:dev] not sent', form, Object.fromEntries(body));
  } else {
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) throw new Error(`Form ${form} failed: ${res.status}`);
  }

  const w = window as unknown as { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push({ event: 'generate_lead', form_name: form, ...context });
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
