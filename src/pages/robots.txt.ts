import type { APIRoute } from 'astro';

// robots.txt. Search engines and AI answer engines (ChatGPT, Perplexity, Claude, Gemini, Copilot)
// are all allowed, so the site can be cited in AI answers (GEO). Netlify deploy previews get
// "Disallow: /" so test copies never compete with the real site.
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', // OpenAI
  'PerplexityBot', 'Perplexity-User', // Perplexity
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', // Anthropic
  'Google-Extended', // Gemini
  'Bingbot', // Bing and Copilot
  'Applebot-Extended', 'Meta-ExternalAgent', 'CCBot',
];

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('sitemap-index.xml', site).href;
  const preview = !!process.env.CONTEXT && process.env.CONTEXT !== 'production';
  const body = preview
    ? 'User-agent: *\nDisallow: /\n'
    : [
        'User-agent: *',
        'Allow: /',
        '',
        ...AI_BOTS.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', '']),
        `Sitemap: ${sitemap}`,
        '',
      ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
