// Schema.org JSON-LD builders. Pass results to <PageLayout jsonLd={[...]} />.
import { SITE } from '@/settings/site';

export function organizationSchema(site: URL) {
  const contact = SITE.salesEmail || SITE.phone
    ? [{ '@type': 'ContactPoint', contactType: 'sales', areaServed: SITE.areaServed, availableLanguage: ['en'],
        ...(SITE.salesEmail && { email: SITE.salesEmail }), ...(SITE.phone && { telephone: SITE.phone }) }]
    : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': new URL('/#organization', site).href,
    name: SITE.name,
    url: site.href,
    logo: { '@type': 'ImageObject', url: new URL('/logo.png', site).href, width: 512, height: 512 },
    description: SITE.description,
    areaServed: SITE.areaServed,
    ...(SITE.sameAs.length && { sameAs: SITE.sameAs }),
    ...(contact && { contactPoint: contact }),
  };
}

export function websiteSchema(site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': new URL('/#website', site).href,
    name: SITE.name,
    url: site.href,
    inLanguage: 'en',
    publisher: { '@id': new URL('/#organization', site).href },
  };
}

export function softwareApplicationSchema(site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE.name,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Human Resource Management System',
    operatingSystem: 'Web',
    description: SITE.description,
    url: site.href,
    publisher: { '@id': new URL('/#organization', site).href },
    featureList: ['AI Candidate Screening', 'AI Candidate Assessment', 'Attendance and leave', 'Performance Management System', 'Growth paths'],
  };
}

export interface Crumb {
  label: string;
  href?: string; // required for every crumb except the last (the current page)
}

export function breadcrumbSchema(site: URL, trail: Crumb[], currentPath: string) {
  // crumbs that only jump to a section (/resources#blog) are not pages of their own, so search engines don't get them
  const pages = trail.filter((c, i) => i === trail.length - 1 || !c.href?.includes('#'));
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: pages.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: new URL(i === pages.length - 1 ? currentPath : (c.href ?? currentPath), site).href,
    })),
  };
}

export function faqSchema(items: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}

export function articleSchema(site: URL, a: { title: string; description: string; date: string; path: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.title,
    description: a.description,
    datePublished: a.date,
    author: { '@type': 'Organization', name: SITE.name },
    publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: new URL('/favicon.svg', site).href } },
    mainEntityOfPage: new URL(a.path, site).href,
  };
}

// Public path of the current page. Builds use format 'file', so Astro.url.pathname is "/about.html"
// (or "/index.html") at build time; the live URL is "/about" (or "/").
export function pagePath(url: URL) {
  const p = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  return p === '' ? '/' : p;
}
