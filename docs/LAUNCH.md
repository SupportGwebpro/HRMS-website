# Launch checklist

Code-side work is done. Items marked **(you)** need an account, a decision or real content.

## Hosting (Netlify)
- [ ] **(you)** In Netlify, create the site from the GitHub repo. Build settings come from `netlify.toml` (`npm run build`, publish `dist`, Node 22).
- [ ] **(you)** Add the custom domain and turn on HTTPS. Netlify adds the certificate automatically.
- [ ] **(you)** Set these environment variables (see `.env.example`): `SITE_URL`, `SHEETS_WEBHOOK_URL`, `SHEETS_WEBHOOK_SECRET`, and optionally `PUBLIC_GSC_VERIFICATION` and `PUBLIC_BING_VERIFICATION`. Redeploy after setting them. (`PUBLIC_GTM_ID` is already set in `netlify.toml`.)
- [x] Security headers and long-term caching: `public/_headers`
- [x] 404 page: `src/pages/404.astro`
- [x] Deploy previews are kept out of search: `noindex` plus `Disallow: /` in robots.txt whenever Netlify's `CONTEXT` is not `production`

## Forms: docs/FORMS.md
- [ ] **(you)** Turn on form detection, add email notifications, and connect the Google Sheet
- [ ] Send one test lead from each form on the live site

## Analytics and ads: docs/ANALYTICS.md
- [ ] **(you)** Create the GTM container, GA4 property, Google Ads conversion, LinkedIn Insight and Meta Pixel, and add them in GTM
- [ ] Check with GTM Preview: tags fire after Accept and stay blocked after Reject
- [x] Consent Mode v2 with a cookie banner, and "Cookie settings" in the footer

## SEO
- [ ] **(you)** Write the final meta titles and descriptions in `src/settings/page-meta.ts`. Every page has an entry. `npm run build` lists any that are too short, too long or duplicated.
- [ ] **(you)** Add real social profile URLs to `sameAs`, plus the sales email and phone, in `src/settings/site.ts`
- [ ] **(you)** Submit `/sitemap-index.xml` in Google Search Console and Bing Webmaster Tools
- [x] Canonical URLs, Open Graph and Twitter cards, share image `public/og-default.png` (1200×630)
- [x] Structured data: Organization, WebSite and SoftwareApplication on the home page; Breadcrumb on inner pages; FAQ and Article where they apply
- [x] Sitemap, RSS, `robots.txt`, one `<h1>` per page, a post-build SEO check (`npm run check:seo`)

## AEO / GEO (AI answer engines)
- [x] `robots.txt` allows search engines and AI crawlers (GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot, Google-Extended, Bingbot and others)
- [x] `/llms.txt`: a map of every page with its description, built from `page-meta.ts`
- [x] FAQ structured data on pages with FAQs. Answers are short and factual, which suits AI answers.
- [ ] **(you)** Replace the sample stats, stories and customer names with real ones. AI engines quote facts, so invented figures are a legal and trust risk.
- [ ] **(you)** Get listed on G2, Capterra and the HR software directories you sell into. AI answers draw heavily on third-party reviews.

## Legal
- [ ] **(you)** Have the privacy notice, cookie policy and terms (`src/content/data/legal.json`) reviewed. They must name GA4, Google Ads, LinkedIn and Meta, and Netlify for form storage, and cover India DPDP, Canada PIPEDA and Quebec Law 25, and US state laws.
