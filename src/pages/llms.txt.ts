import type { APIRoute } from 'astro';
import { SITE } from '@/settings/site';
import { PAGE_META } from '@/settings/page-meta';

// /llms.txt (https://llmstxt.org): a plain map of the site for AI answer engines (GEO/AEO).
// Built from settings/page-meta.ts, so new pages appear here once they have a meta entry.
const GROUPS: [string, RegExp][] = [
  ['Product', /^\/product\//],
  ['Solutions', /^\/solutions\//],
  ['Services', /^\/services\//],
  ['Pricing and comparisons', /^\/(pricing|compare)\//],
  ['Customers', /^\/customers\//],
  ['Free HR tools', /^\/tools\//],
  ['Guides and blog', /^\/(blog|resources|help|changelog)\//],
  ['Trust, security and compliance', /^\/(trust|compliance)\//],
  ['Company', /^\/(about|careers|press|partners|contact|integrations)\//],
];
const SKIP = /^\/(privacy|terms|cookies|accessibility)\/$/;

export const GET: APIRoute = ({ site }) => {
  const entries = Object.entries(PAGE_META).filter(([p]) => p !== '/' && !SKIP.test(p));
  const used = new Set<string>();
  const lines = [`# ${SITE.name}`, '', `> ${SITE.description}`, ''];
  for (const [label, re] of GROUPS) {
    const items = entries.filter(([p]) => re.test(p) && !used.has(p));
    if (!items.length) continue;
    lines.push(`## ${label}`, '');
    for (const [p, m] of items) {
      used.add(p);
      const name = (m.title ?? p).replace(/\s*[|—]\s*ActyvateHR$/, '');
      lines.push(`- [${name}](${new URL(p, site).href})${m.description ? `: ${m.description}` : ''}`);
    }
    lines.push('');
  }
  const rest = entries.filter(([p]) => !used.has(p));
  if (rest.length) {
    lines.push('## Other', '');
    for (const [p, m] of rest) lines.push(`- [${(m.title ?? p).replace(/\s*[|—]\s*ActyvateHR$/, '')}](${new URL(p, site).href})`);
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
