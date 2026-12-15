import type { APIRoute } from 'astro';
import { SITE } from '@/settings/site';
import { PAGE_META } from '@/settings/page-meta';
import products from '@/content/data/products.json';
import modules from '@/content/data/modules.json';
import presets from '@/content/data/presets.json';

// /llms.txt (https://llmstxt.org): a plain map of the site for AI answer engines (GEO/AEO).
// Built from settings/page-meta.ts, so new pages appear here once they have a meta entry.
// Paths have no trailing slash. Products and plans come from their own data files, so names always match the site.
const GROUPS: [string, RegExp][] = [
  ['Solutions', /^\/solutions(\/|$)/],
  ['Services', /^\/(services|integrations)(\/|$)/],
  ['Pricing and comparisons', /^\/(pricing|compare)(\/|$)/],
  ['Customer stories (sample data, not real customers)', /^\/customers(\/|$)/], // rename once real stories replace stories.json
  ['Free HR tools', /^\/tools(\/|$)/],
  ['Guides and blog', /^\/(blog|resources|help|changelog)(\/|$)/],
  ['Trust, security and compliance', /^\/(trust|compliance)(\/|$)/],
  ['Company', /^\/(about|press|partners|contact|book-demo)(\/|$)/],
];
const SKIP = /^\/(privacy|terms|cookies|accessibility)$/;

export const GET: APIRoute = ({ site }) => {
  const entries = Object.entries(PAGE_META).filter(([p]) => p !== '/' && !SKIP.test(p));
  const used = new Set<string>();
  const link = (name: string, p: string, desc?: string) => `- [${name}](${new URL(p, site).href})${desc ? `: ${desc}` : ''}`;
  const lines = [`# ${SITE.name}`, '', `> ${SITE.description}`, ''];

  lines.push('## Products', '');
  for (const { name, slug } of products) {
    const p = `/${slug}`;
    used.add(p);
    lines.push(link(name, p, PAGE_META[p]?.description));
  }
  lines.push('', '## Plans', '', 'Priced per active employee per month.', '');
  for (const [plan, keys] of Object.entries(presets)) {
    lines.push(`- ${plan}: ${modules.filter(m => keys.includes(m.k)).map(m => m.name).join('; ')}`);
  }
  lines.push('');

  for (const [label, re] of GROUPS) {
    const items = entries.filter(([p]) => re.test(p) && !used.has(p));
    if (!items.length) continue;
    lines.push(`## ${label}`, '');
    for (const [p, m] of items) {
      used.add(p);
      lines.push(link((m.title ?? p).replace(/\s*[|—]\s*ActyvateHR$/, ''), p, m.description));
    }
    lines.push('');
  }
  const rest = entries.filter(([p]) => !used.has(p));
  if (rest.length) {
    lines.push('## Other', '');
    for (const [p, m] of rest) lines.push(link((m.title ?? p).replace(/\s*[|—]\s*ActyvateHR$/, ''), p, m.description));
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
