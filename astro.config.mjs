// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import partytown from '@astrojs/partytown';
import react from '@astrojs/react';

// Production URL. Used for canonical links, Open Graph URLs and sitemap.xml.
// Set SITE_URL in the hosting provider's env vars once the domain is decided.
const site = process.env.SITE_URL ?? 'https://www.example.com';

// https://astro.build/config
export default defineConfig({
  site,
  trailingSlash: 'always',
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [
    sitemap(), // sitemap-index.xml for search engines
    mdx(), // write blog posts and long pages in .mdx
    // runs third-party scripts (analytics, ads, chat) in a web worker: add type="text/partytown" to the script tag
    partytown({ config: { forward: ['dataLayer.push', 'gtag'] } }),
    react(), // React islands: 21st.dev components in src/components/islands/, hydrated only where used
  ]
});
