# ActyvateHR Website — Claude instructions

@AGENTS.md

Marketing site for ActyvateHR (AI HRMS). Plan, stack and SEO checklist: [docs/PLAN.md](docs/PLAN.md). Folder layout and where code goes: [docs/STRUCTURE.md](docs/STRUCTURE.md) — follow it.

## Required skills per phase

Invoke the matching skills (Skill tool) before doing work of that kind. The project owner asked for all of them to be used.

| Work | Skills |
|---|---|
| Turn a design into code | `taste-skill:image-to-code`, `design-taste-frontend` |
| Visual polish (no generic look) | `taste-skill:high-end-visual-design`, `ui-ux-pro-max:ui-ux-pro-max` |
| Animations | `motion-web-site-builder`, `ecc:motion-foundations`, `ecc:motion-patterns`, `ecc:motion-advanced` |
| Technical SEO | `searchfit-seo:technical-seo`, `searchfit-seo:on-page-seo`, `ecc:seo` |
| Structured data (JSON-LD) | `searchfit-seo:schema-markup`, `searchfit-seo:generate-schema` |
| Keywords and content plan | `searchfit-seo:keyword-clustering`, `searchfit-seo:content-strategy`, `searchfit-seo:create-content` |
| AI search visibility (ChatGPT, Perplexity) | `searchfit-seo:ai-visibility` |
| Pre-launch audit | `searchfit-seo:seo-audit`, `searchfit-seo:broken-links` |
| Accessibility | `ecc:accessibility`, `design:accessibility-review` |
| Copy and marketing text | `design:ux-copy`, `ecc:marketing-agent` |
| Browser testing | `ecc:browser-qa`, `ecc:e2e-testing` |

## Rules

- Content must be in the static HTML at load; animations enhance, never gate content. Respect `prefers-reduced-motion`.
- Every page uses `PageLayout` with a unique `title` and `description`.
- Run `npm run build` before committing.
