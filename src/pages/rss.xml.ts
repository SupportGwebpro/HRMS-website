// RSS feed of blog posts at /rss.xml (uses @astrojs/rss).
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import posts from '@/content/data/posts.json';
import { SITE } from '@/settings/site';

export function GET(context: APIContext) {
  return rss({
    title: `${SITE.name} blog`,
    description: 'Articles for HR teams in India, the US and Canada.',
    site: context.site!,
    items: posts.map(p => ({ title: p.title, description: p.sum, pubDate: new Date(p.date), link: `/blog/${p.slug}/` })),
    trailingSlash: false,
  });
}
