# Lead forms

Three forms send leads. All go through `src/helpers/lead.ts` to **Netlify Forms**.

| Form name | Where | Fields |
|---|---|---|
| `book-demo` | Home page booking (3 steps) | name, email, company, company_size, region, modules, slot, meet_link, scheduled |
| `contact` | /contact/ | name, email, phone, company, services, message |
| `quote` | /pricing/ "Email me this quote" | email, employees, monthly_total, billing |

Every submission also carries: `page`, `landing_page`, `first_referrer`, and `utm_*`, `gclid`, `fbclid`, `li_fat_id` when the visitor arrived from a campaign.

Each lead goes to three places:

1. **Netlify** stores it (Site > Forms). Spam is filtered by the honeypot field and Netlify's Akismet check.
2. **Email**: Netlify emails it to the inbox you choose.
3. **Google Sheet**: `netlify/functions/submission-created.mjs` appends a row. Each form gets its own tab.

When a form is sent, GTM receives `generate_lead` with `form_name`. Personal data (name, email, phone) is never sent to analytics or ad tags.

## One-time setup

### 1. Turn on form detection
In Netlify, open **Forms** and click **Enable form detection**, then redeploy. The hidden form copies are in `src/components/tracking/NetlifyForms.astro`, on the home page only. After the deploy, all three form names appear under Forms.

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
  // text starting with = + - @ would run as a formula (and breaks phone numbers like +91...), so store it as plain text
  const safe = (v) => (/^\s*[=+\-@]/.test(String(v)) ? "'" + v : v);
  const row = headers.map((h) => (h === 'received_at' ? body.createdAt || new Date().toISOString() : safe(fields[h] ?? '')));
  sheet.appendRow(row);
  return ContentService.createTextOutput('ok');
}
```

If the sheet variables are missing, leads are still stored and emailed; only the sheet row is skipped. The function log in Netlify (**Logs > Functions**) says so.

### 4. Demo scheduler (Google Calendar + Meet)
The home page booking shows real open times from the **sales** Google account's calendar and books the demo on it:
a 30-minute Google Meet event, calendar invites to the lead, `SALES_INBOX` and `MANAGER_EMAIL` (Google emails the invite, which puts it in the
lead's calendar), and a confirmation email with the Meet link. Then the lead is stored as usual (`book-demo`,
with `meet_link` and `scheduled: yes`).

How it fits together:
- `apps-script/demo-scheduler.gs`: Apps Script web app in the sales account. Hours: weekdays 10:00 to 22:00 IST, 30-minute slots,
  10 weekdays ahead, at least 4 hours' notice. Change the constants at the top of the script.
- `netlify/functions/demo-slots.mjs` and `demo-book.mjs`: the site calls these; they call the script with the secret.
- Booking log: every booking attempt (booked or conflict) is added to the sheet **ActyvateHR demo bookings** in the sales
  account's Drive. The script creates it on the first booking. To use an existing sheet, put its ID in `LOG_SHEET_ID`
  (the part of its URL between `/d/` and `/edit`); rows then go to a **Bookings** tab in that sheet, created if missing.
- On submit the slot is checked again. If it was just taken, the visitor is asked to pick another time.
- If the scheduler is not set up or does not answer, the widget offers the same hours and the lead is stored with
  `scheduled: no`, so sales confirms by hand.

Setup, signed in to the **sales** Google account:
1. Go to script.google.com and click **New project**. Name it `ActyvateHR demo scheduler`.
2. Replace the code with `apps-script/demo-scheduler.gs`. Set `SECRET` to a new long random string, `SALES_INBOX` to the sales inbox and `MANAGER_EMAIL` to the manager.
3. In the editor, click **Services +**, choose **Google Calendar API**, and click **Add**.
4. Click **Deploy > New deployment > Web app**. Execute as **Me**, Who has access **Anyone**. Deploy, authorize, and copy the `/exec` URL.
5. In Netlify, add `SCHEDULER_URL` (the URL) and `SCHEDULER_SECRET` (the same string), scope Functions, then redeploy.
6. Book a test demo on the live site with your own email. Check the invite, the Meet link, the sales calendar and the sheet row.

After editing the script, use **Deploy > Manage deployments > Edit > Version: New version** so the URL stays the same. The web app cannot show Google's permission prompt, so after adding a new Google service (the booking log
needs Sheets), pick `logSheet` in the editor's function list, click **Run** and **Allow** once. Until then bookings
work but are not logged.

## Adding a field or a form
1. Add the field name to the right form in `NetlifyForms.astro`. Netlify drops fields it hasn't seen.
2. Send it in the `submitLead(...)` call.
3. Redeploy. The sheet adds a column for it automatically.

## Local development
`astro dev` has no Netlify endpoint, so `submitLead` logs `[lead:dev] not sent` in the browser console and shows the success message. To test real sends, run `netlify dev` (Netlify CLI) or use a deploy preview.
