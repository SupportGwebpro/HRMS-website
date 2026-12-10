# ActyvateHR Website

Marketing website for **ActyvateHR**, the complete AI HRMS. Built with Astro, Tailwind CSS and Motion. Static, crawlable, SEO-first.

See [PLAN.md](PLAN.md) for stack, SEO checklist, site map and build phases.

## Develop

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview
```

## Config

- `SITE_URL` env var: production URL used for canonical links and the sitemap (defaults to a placeholder).
- Brand and SEO defaults: `src/config/site.ts`.
