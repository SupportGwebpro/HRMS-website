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
