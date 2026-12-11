# Analytics, tag manager and ad pixels

The code holds a single ID: the **Google Tag Manager** container (`PUBLIC_GTM_ID`). GA4, Google Ads, the LinkedIn Insight Tag and the Meta Pixel are all configured inside GTM, so marketing can add or change tags without a code deploy.

## What the site already does
- **Consent Mode v2** (`src/components/tracking/TrackingHead.astro`): analytics and ad storage start as `denied` for every visitor, before GTM loads.
- **Cookie banner** (`ConsentBanner.astro`): Accept all, Reject all, or choose Analytics and Marketing separately. The choice is saved, applied on every later visit, and can be changed from "Cookie settings" in the footer.
- **dataLayer events** you can use as GTM triggers:

| Event | When | Variables |
|---|---|---|
| `consent_update` | Visitor makes or changes a cookie choice | `consent_analytics`, `consent_marketing` (true/false) |
| `generate_lead` | A lead form was sent successfully | `form_name` (`book-demo`, `contact`, `quote`, `newsletter`), plus `company_size`, `region`, `modules_count`, `services_count`, `employees`, `currency` where relevant |

No name, email or phone ever goes into the dataLayer.

## GTM container setup (about 30 minutes)

1. **Create the container.** At tagmanager.google.com, create a Web container. The container is `GTM-TGJLSBSV`, set as `PUBLIC_GTM_ID` for production builds in `netlify.toml` (deploy previews load no GTM). To change it, edit that line and redeploy.
2. **Turn on consent overview.** Go to Admin > Container Settings and tick "Enable consent overview". Each tag below lists the consent it needs.
3. **Variables.** Create Data Layer Variables `form_name`, `company_size` and `region`.
4. **Triggers.**
   - `CE - generate_lead`: Custom Event, event name `generate_lead`.
   - `CE - generate_lead - demo`: the same, plus the condition `form_name` equals `book-demo`.
5. **Tags.**

| Tag | Type | Trigger | Consent required |
|---|---|---|---|
| GA4 config | Google Tag, your `G-` measurement ID | Initialization - All Pages | `analytics_storage` |
| GA4 lead | GA4 Event `generate_lead`, parameters `form_name`, `company_size`, `region` | CE - generate_lead | `analytics_storage` |
| Google Ads conversion linker | Conversion Linker | All Pages | `ad_storage` |
| Google Ads remarketing | Google Ads Remarketing (your `AW-` ID) | All Pages | `ad_storage`, `ad_personalization` |
| Google Ads demo conversion | Google Ads Conversion Tracking (ID + label from Ads > Goals) | CE - generate_lead - demo | `ad_storage`, `ad_user_data` |
| LinkedIn Insight | LinkedIn Insight (template from the Community Gallery), Partner ID | All Pages | `ad_storage` |
| LinkedIn demo conversion | the same template, Conversion ID | CE - generate_lead - demo | `ad_storage` |
| Meta Pixel base | Facebook Pixel (Community template by facebookarchive), Pixel ID | All Pages | `ad_storage` |
| Meta lead | the same template, standard event `Lead` | CE - generate_lead | `ad_storage` |

   Google tags respond to Consent Mode on their own. For LinkedIn and Meta, set **Additional consent checks: Require `ad_storage`** in each tag's Consent Settings, so they fire only after the visitor accepts Marketing.
6. **Mark key events.** In GA4 Admin > Events, mark `generate_lead` as a key event. Then link GA4 to Google Ads.
7. **Test.** Use GTM Preview on the live site. Accept cookies, send a test demo booking, and check that each tag fires once. Then reject cookies and check that the ad tags stay blocked.

## Search consoles
- **Google Search Console:** add the domain property. If you verify with the HTML tag method, put the `content` value in `PUBLIC_GSC_VERIFICATION`. Then submit `https://YOUR-DOMAIN/sitemap-index.xml`.
- **Bing Webmaster Tools:** import from Search Console, or set `PUBLIC_BING_VERIFICATION`. Bing also feeds Copilot and ChatGPT search.
