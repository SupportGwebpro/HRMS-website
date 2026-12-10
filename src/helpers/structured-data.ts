// Schema.org JSON-LD builders. Pass results to <PageLayout jsonLd={[...]} />.
import { SITE } from '@/settings/site';

export function organizationSchema(site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE.name,
    url: site.href,
    logo: new URL('/favicon.svg', site).href,
    sameAs: SITE.sameAs,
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
  };
}

export function breadcrumbSchema(site: URL, trail: { label: string; href?: string }[], currentPath: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: new URL(i === trail.length - 1 ? currentPath : (c.href ?? currentPath), site).href,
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
