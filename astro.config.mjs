// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Production URL. Used for canonical links, Open Graph URLs and sitemap.xml.
// Set SITE_URL in the hosting provider's env vars once the domain is decided.
// On Netlify, URL is the site's main address, so previews and production both get real canonicals.
const site = process.env.SITE_URL ?? process.env.URL ?? 'https://www.example.com';

// URLs have no trailing slash. Every built page also gets a "/page/ /page 301" line in
// dist/_redirects, so links and bookmarks from when URLs ended in a slash keep working.
/** @returns {import('astro').AstroIntegration} */
function slashRedirects() {
  return {
    name: 'slash-redirects',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        const lines = [];
        (function walk(d) {
          for (const name of readdirSync(d)) {
            const p = join(d, name);
            if (statSync(p).isDirectory()) walk(p);
            else if (name.endsWith('.html') && name !== '404.html') {
              const path = '/' + relative(root, p).split(sep).join('/').replace(/\.html$/, '');
              if (path !== '/index') lines.push(`${path}/ ${path} 301`);
            }
          }
        })(root);
        const file = join(root, '_redirects');
        const old = existsSync(file) ? readFileSync(file, 'utf8') + '\n' : '';
        writeFileSync(file, old + lines.sort().join('\n') + '\n');
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site,
  // CSS goes into each page's <style>, so first paint does not wait on a stylesheet request
  // format 'file' writes /page.html, which Netlify serves at /page (no trailing slash)
  build: { inlineStylesheets: 'always', format: 'file' },
  // 'ignore' under `astro dev` so localhost:4321/page/ opens too; builds stay 'never'
  trailingSlash: process.argv.includes('dev') ? 'ignore' : 'never',
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [
    slashRedirects(), // 301 old /page/ URLs to /page
    sitemap(), // sitemap-index.xml for search engines
    mdx(), // write blog posts and long pages in .mdx
    react(), // React islands: 21st.dev components in src/components/islands/, hydrated only where used
  ]
});
