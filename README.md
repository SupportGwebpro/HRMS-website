# ActyvateHR Website

Marketing website for **ActyvateHR**, the complete AI HRMS. Built with Astro, Tailwind CSS and Motion. Static, crawlable, SEO-first.

- [docs/PLAN.md](docs/PLAN.md): stack, SEO checklist, site map, build phases.
- [docs/STRUCTURE.md](docs/STRUCTURE.md): folder layout and where new code goes.

## Develop

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview
```

## Config

- `SITE_URL` env var: production URL used for canonical links and the sitemap (defaults to a placeholder).
- Brand and SEO defaults: `src/settings/site.ts`.
