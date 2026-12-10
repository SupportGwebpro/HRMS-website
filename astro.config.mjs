// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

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

  integrations: [sitemap()]
});
