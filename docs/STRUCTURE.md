# Project structure

Where everything lives, and where new code goes.

```
hrms-website/
├── docs/                      Project docs
│   ├── PLAN.md                Stack, SEO checklist, site map, build phases
│   └── STRUCTURE.md           This file
├── public/                    Copied as-is to the site root (no processing)
│   ├── images/                Images that need a fixed URL (social share images)
│   ├── audio/guide/           Recorded lines for the ActyvateHR guide (made by scripts/record-guide-voice.mjs)
│   ├── favicon.svg
│   └── favicon.ico
├── src/
│   ├── pages/                 Each file is a URL (Astro requires this name)
│   │   ├── index.astro        /
│   │   └── robots.txt.ts      /robots.txt
│   ├── layouts/               Page wrappers (Astro convention)
│   │   └── PageLayout.astro   HTML shell every page uses
│   ├── components/
│   │   ├── header-footer/     Header, Footer, menus
│   │   ├── sections/          Page sections: Hero, Features, Testimonials, FAQ, CTA
│   │   ├── common/            Small reusable pieces: Button, Card, Badge, Input
│   │   ├── islands/           React islands (21st.dev components), hydrated with client:idle
│   │   ├── seo/               Seo.astro — meta tags, social tags, structured data
│   │   └── tracking/          GTM + Consent Mode, cookie banner, hidden Netlify form copies
│   ├── content/               Blog posts and feature write-ups (Markdown)
│   ├── animations/            Scroll and entrance animations (Motion)
│   ├── images/                Photos, screenshots, illustrations (auto-optimized)
│   ├── icons/                 SVG icons
│   ├── fonts/                 Font files
│   ├── helpers/               Plain TypeScript helper functions, no UI
│   │   └── structured-data.ts Google structured data (JSON-LD) builders
│   ├── settings/
│   │   ├── site.ts            Brand name, tagline, description, social links
│   │   └── page-meta.ts       Meta title + description for every page (edit here)
│   └── styles/
│       └── global.css         Tailwind and design tokens (colors, fonts, spacing)
├── apps-script/              demo-scheduler.gs: Google Apps Script for demo booking (paste into script.google.com)
├── netlify/functions/        submission-created.mjs (leads to Google Sheet), demo-slots.mjs and demo-book.mjs (demo scheduler)
├── scripts/                  check-seo.mjs (runs after build), og-image.mjs, record-guide-voice.mjs (guide voice clips; run after changing guide text), guide-voice-hi.py (Hindi pronunciation for those clips)
├── netlify.toml              Netlify build settings (headers: public/_headers)
├── astro.config.mjs           Astro settings: site URL, plugins
├── tsconfig.json              TypeScript settings and the @/ shortcut
├── README.md                  How to run the project
├── CLAUDE.md                  Instructions for Claude Code
└── AGENTS.md                  Dev-server notes for AI agents
```

## Where does new code go?

| Adding… | Put it in |
|---|---|
| A new page / URL | `src/pages/` (e.g. `pricing.astro` → `/pricing/`) |
| A section from the design | `src/components/sections/` |
| Header, footer, menu | `src/components/header-footer/` |
| A button, card, form field | `src/components/common/` |
| A blog post or feature write-up | `src/content/` |
| An animation | `src/animations/` |
| An image used on a page | `src/images/` |
| An image that needs a fixed public URL | `public/images/` |
| An icon | `src/icons/` |
| A helper function | `src/helpers/` |
| Brand text, links, social URLs | `src/settings/` |
| Colors, fonts, spacing | `src/styles/global.css` |

## Rules

- **Imports:** `@/` means `src/`. Write `import Button from '@/components/common/Button.astro'`, never `../../`.
- **File names:** components in `PascalCase.astro` (`HeroSection.astro`); everything else in `kebab-case` (`fade-in.ts`).
- **Names say what the thing is.** `PricingTable.astro`, not `Table2.astro`.
- **One component per file.** A big section gets its own folder: `sections/pricing/PricingTable.astro`.
- **Every page** uses `PageLayout` with its own `title` and `description`.
- **Empty folders** hold a `.gitkeep` so Git keeps them. Delete it once real files arrive.

## Inner pages (added from oalio-ai.html)

- `src/layouts/SiteLayout.astro`: fonts, styles, Header, Footer and `nav.js`. Every page uses it, through `PageLayout`.
- `src/layouts/InnerPage.astro`: breadcrumb, hero (slots `hero-actions` and `aside`), CTA band and BreadcrumbList JSON-LD. Use it for every page except home.
- `src/settings/nav.ts`: mega menu and footer links. Add a page here so people can reach it.
- `src/content/data/*.json`: copy for products, solutions, stories, posts, pricing modules, compliance, compare, legal and the rest. Edit copy here, not in the page files. Stories, figures and prices are sample data.
- `public/icons.svg`: Phosphor icon sprite. Use `<Icon name="pi-x" />` (`src/components/common/Icon.astro`).
- Dynamic routes: `solutions/[id]`, `compliance/[id]`, `compare/[id]`, `customers/[id]`, `blog/[slug]`, `[legal]`.
- `src/pages/rss.xml.ts`: blog RSS feed at `/rss.xml`.

## Integrations

- `@astrojs/sitemap`: generates `sitemap-index.xml`.
- `@astrojs/mdx`: lets you write `.mdx` pages and posts.
- `@astrojs/rss`: generates the blog feed.
- `@astrojs/partytown`: runs third-party scripts in a web worker. Add `type="text/partytown"` to analytics script tags.
- `@astrojs/check`: `npm run check` type-checks the site. `npm run build` runs it first.
