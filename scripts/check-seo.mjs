// Post-build SEO check over dist/. Prints warnings; never fails the build.
// Run: npm run check:seo (also runs at the end of npm run build).
// Checks per page: <title> length and uniqueness, meta description length and uniqueness,
// canonical, exactly one <h1>, images without alt, and JSON-LD that does not parse.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const TITLE = [30, 60];
const DESC = [70, 160];

const pages = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.html') && name !== '404.html') pages.push(p);
  }
})(DIST);

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const seenTitle = new Map(), seenDesc = new Map();
const issues = [];

for (const file of pages) {
  const path = ('/' + relative(DIST, file).split(sep).join('/')).replace(/\.html$/, '').replace(/^\/index$/, '/');
  const html = readFileSync(file, 'utf8');
  const noindex = /<meta name="robots" content="noindex/.test(html);
  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
  const desc = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  const add = (msg) => issues.push(`${path}  ${msg}`);

  if (!title) add('missing <title>');
  else if (title.length < TITLE[0] || title.length > TITLE[1]) add(`title ${title.length} chars (aim ${TITLE[0]}–${TITLE[1]}): ${title}`);
  if (!desc) add('missing meta description');
  else if (desc.length < DESC[0] || desc.length > DESC[1]) add(`description ${desc.length} chars (aim ${DESC[0]}–${DESC[1]})`);
  if (!noindex) {
    if (title) (seenTitle.get(title) ?? seenTitle.set(title, []).get(title)).push(path);
    if (desc) (seenDesc.get(desc) ?? seenDesc.set(desc, []).get(desc)).push(path);
  }
  if (!/<link rel="canonical"/.test(html)) add('missing canonical');
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) add(`${h1} <h1> elements (want 1)`);
  const noAlt = (html.match(/<img(?![^>]*\balt=)[^>]*>/g) ?? []).length;
  if (noAlt) add(`${noAlt} <img> without alt`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { add('JSON-LD does not parse'); }
  }
}
for (const [t, ps] of seenTitle) if (ps.length > 1) issues.push(`duplicate title on ${ps.join(', ')}: ${t}`);
for (const [, ps] of seenDesc) if (ps.length > 1) issues.push(`duplicate description on ${ps.join(', ')}`);

console.log(`\nSEO check: ${pages.length} pages, ${issues.length} warning${issues.length === 1 ? '' : 's'}`);
for (const i of issues) console.log('  - ' + i);
console.log(issues.length ? 'Fix titles and descriptions in src/settings/page-meta.ts.\n' : '');
