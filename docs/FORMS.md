# Lead forms

Four forms send leads. All go through `src/helpers/lead.ts` to **Netlify Forms**.

| Form name | Where | Fields |
|---|---|---|
| `book-demo` | Home page booking (3 steps) | name, email, company, company_size, region, modules, slot |
| `contact` | /contact/ | name, email, phone, company, services, message |
| `quote` | /pricing/ "Email me this quote" | email, employees, monthly_total, billing |
| `newsletter` | Footer, every page | email |

Every submission also carries: `page`, `landing_page`, `first_referrer`, and `utm_*`, `gclid`, `fbclid`, `li_fat_id` when the visitor arrived from a campaign.

Each lead goes to three places:

1. **Netlify** stores it (Site > Forms). Spam is filtered by the honeypot field and Netlify's Akismet check.
2. **Email**: Netlify emails it to the inbox you choose.
3. **Google Sheet**: `netlify/functions/submission-created.mjs` appends a row. Each form gets its own tab.

When a form is sent, GTM receives `generate_lead` with `form_name`. Personal data (name, email, phone) is never sent to analytics or ad tags.

## One-time setup

### 1. Turn on form detection
In Netlify, open **Forms** and click **Enable form detection**, then redeploy. The hidden form copies are in `src/components/tracking/NetlifyForms.astro`, on the home page only. After the deploy, all four form names appear under Forms.

### 2. Email notifications
Go to Netlify > **Site configuration > Notifications > Emails and webhooks > Form submission notifications > Add notification > Email notification**. Add one for each form, or one for "Any form", using your sales inbox.

### 3. Google Sheet
1. Create a Google Sheet, for example "ActyvateHR leads".
2. Open **Extensions > Apps Script** and replace the code with the script below. Set `SECRET` to a long random string.
3. Click **Deploy > New deployment**, choose type **Web app**, set Execute as **Me** and Who has access **Anyone**, then **Deploy**. Copy the web app URL; it ends in `/exec`.
4. In Netlify, open **Site configuration > Environment variables** and add these two variables (scope: Functions):
   - `SHEETS_WEBHOOK_URL` = the web app URL
   - `SHEETS_WEBHOOK_SECRET` = the same random string as `SECRET`
5. Redeploy, send a test lead, and check the sheet.

```js
// Apps Script: appends each ActyvateHR lead to a tab named after its form.
const SECRET = 'paste-the-same-long-random-string-here';

function doPost(e) {
  const body = JSON.parse(e.postData.contents || '{}');
  if (body.secret !== SECRET) return ContentService.createTextOutput('forbidden');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(body.form) || ss.insertSheet(body.form);
  const fields = body.fields || {};
  let headers = sheet.getLastRow() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : [];
  if (!headers.length) { headers = ['received_at']; }
  Object.keys(fields).forEach((k) => { if (!headers.includes(k)) headers.push(k); });
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  const row = headers.map((h) => (h === 'received_at' ? body.createdAt || new Date().toISOString() : fields[h] ?? ''));
  sheet.appendRow(row);
  return ContentService.createTextOutput('ok');
}
```

If the sheet variables are missing, leads are still stored and emailed; only the sheet row is skipped. The function log in Netlify (**Logs > Functions**) says so.

## Adding a field or a form
1. Add the field name to the right form in `NetlifyForms.astro`. Netlify drops fields it hasn't seen.
2. Send it in the `submitLead(...)` call.
3. Redeploy. The sheet adds a column for it automatically.

## Local development
`astro dev` has no Netlify endpoint, so `submitLead` logs `[lead:dev] not sent` in the browser console and shows the success message. To test real sends, run `netlify dev` (Netlify CLI) or use a deploy preview.
