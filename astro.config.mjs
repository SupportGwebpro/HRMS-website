// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';

// Production URL. Used for canonical links, Open Graph URLs and sitemap.xml.
// Set SITE_URL in the hosting provider's env vars once the domain is decided.
// On Netlify, URL is the site's main address, so previews and production both get real canonicals.
const site = process.env.SITE_URL ?? process.env.URL ?? 'https://www.example.com';

// https://astro.build/config
export default defineConfig({
  site,
  // CSS goes into each page's <style>, so first paint does not wait on a stylesheet request
  build: { inlineStylesheets: 'always' },
  trailingSlash: 'always',
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [
    sitemap(), // sitemap-index.xml for search engines
    mdx(), // write blog posts and long pages in .mdx
    react(), // React islands: 21st.dev components in src/components/islands/, hydrated only where used
  ]
});
