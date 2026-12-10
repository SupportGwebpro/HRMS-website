# ActyvateHR Website — Plan

Marketing site for **ActyvateHR**, the complete AI HRMS. Goals: explain the product, rank in search, convert visitors into booked demos. The site is not the HRMS app and will not become one.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Astro 7** (static output) | Ships plain HTML per page, near-zero JS by default. Crawlers see full content without running JS. Best Core Web Vitals of the mainstream options. |
| Styling | **Tailwind CSS 4** | Fast to translate the design into tokens and components. Purges unused CSS. |
| Animation | **Motion** (`motion` package) for scroll/entrance/micro-interactions; CSS transitions for simple hovers. Add **GSAP + ScrollTrigger** only if the design needs pinned or scrubbed timelines. | Motion is small and tree-shakable. Animations load as Astro islands, so they never block content or SEO. |
| Content | Astro Content Collections (Markdown/MDX) for blog, features, comparisons, customer stories. Optional headless CMS later (Sanity, Storyblok, or Decap) if non-developers must edit. | Typed content, one page per entry, easy to scale for SEO. |
| Demo booking | Embedded scheduler (Cal.com or HubSpot Meetings) plus a lightweight form posting to the CRM. | No backend to run. Leads land in the CRM directly. |
| Forms backend | Hosting provider's serverless function (or Formspree) with spam protection (Cloudflare Turnstile). | Keeps the site static. |
| Analytics | Plausible or GA4 + Google Search Console + Bing Webmaster Tools. Consent banner if GA4 is used in GDPR regions. | Track demo conversions and search performance. |
| Hosting | **To decide before launch.** Vercel, Cloudflare Pages, or Netlify all deploy Astro from GitHub with preview links. | Repo is private; the deployed site is public. |
| CI | GitHub Actions: build, type-check (`astro check`), Lighthouse CI budget, link checker. | Stops SEO/perf regressions before merge. |

## SEO and crawlability (built in)

Already in the scaffold:
- Static HTML for every page — fully crawlable without JavaScript.
- `src/components/seo/Seo.astro`: title, meta description, canonical, robots, Open Graph, Twitter card.
- JSON-LD `Organization` and `SoftwareApplication` on the home page.
- `sitemap-index.xml` (auto via `@astrojs/sitemap`) and `robots.txt` pointing to it.
- `SITE_URL` env var drives canonical and sitemap URLs.

To add as pages are built:
- One `<h1>` per page, logical `h2`/`h3` outline, descriptive internal links.
- Per-page unique titles (≤ 60 chars) and descriptions (≤ 155 chars).
- OG image per key page (1200×630); default at `public/og-default.png`.
- Images via `astro:assets` (`<Image>`): WebP/AVIF, width/height set, lazy below the fold, alt text.
- Self-hosted fonts with `font-display: swap`, preload the primary weight.
- Respect `prefers-reduced-motion`; never hide content behind animation (content must be in HTML at load).
- JSON-LD per page type: `FAQPage` on FAQ sections, `BreadcrumbList` on inner pages, `Article` on blog posts, `Product`/`Offer` on pricing if prices are public.
- 404 page, redirects for any old URLs, no orphan pages.
- Performance budget: LCP < 2.5 s, CLS < 0.1, INP < 200 ms on mobile.
- Submit sitemap to Google Search Console and Bing after launch.

## Site map (draft — confirm against the new design)

- `/` — Home: hero, value props, module overview, AI highlights, social proof, CTA.
- `/features/` + one page per module: recruiting & CV screening, assessments, onboarding, attendance & leave, performance (360° reviews), payroll, employee self-service, analytics, AI assistant.
- `/solutions/` — by company size or industry (optional, strong for SEO).
- `/pricing/`
- `/book-a-demo/` — scheduler + form.
- `/security/` — compliance, data handling (buyers search for this).
- `/integrations/`
- `/blog/` — HR guides targeting search intent (content engine for organic traffic).
- `/compare/` — ActyvateHR vs competitors (high-intent keywords).
- `/about/`, `/contact/`, `/privacy/`, `/terms/`.

## Build phases

1. **Foundation** (done): Astro + Tailwind + Motion + SEO baseline + sitemap/robots.
2. **Design system**: extract colors, type scale, spacing, radii and components from the new design into Tailwind tokens and Astro components (Header, Footer, Button, Section, Card, CTA).
3. **Home page**: build from the new design, with animations as islands.
4. **Demo booking**: `/book-a-demo/` with scheduler embed, form, CRM hookup, thank-you page, conversion event.
5. **Feature and inner pages**: templates driven by content collections.
6. **SEO pass**: per-page meta, JSON-LD, OG images, internal linking, Lighthouse CI.
7. **Hosting and launch**: pick host, connect domain, set `SITE_URL`, HTTPS, Search Console, analytics.
8. **Content**: blog and comparison pages on a schedule.

## Skills used per phase

The full skill-per-phase table lives in [CLAUDE.md](../CLAUDE.md): design-to-code, visual polish, animation, SEO, structured data, keywords/content, AI visibility, audits, accessibility, copy and browser testing.

## Open decisions

- Production domain (sets `SITE_URL`).
- Hosting provider.
- Scheduler/CRM (Cal.com, HubSpot, other).
- Analytics (Plausible vs GA4).
- Whether marketing staff need a CMS.

## Before launch: replace placeholder content

The home page copy was ported from the iHR design. These are samples, not ActyvateHR facts, and must be replaced or confirmed:

- Customer stories and names (`src/components/sections/Stories.astro`)
- Stats and claims (proof band, platform cards, FAQ)
- Booking and newsletter forms run in preview mode until `BOOKING_ENDPOINT` in `src/animations/site.js` is set
- `/bubble/` is an alternative hero (3D mark instead of rings), noindex. Pick one and delete the other before launch.
