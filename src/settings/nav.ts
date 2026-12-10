// Site menu: drives the header mega menu, the mobile menu and the footer columns.
import products from '@/content/data/products.json';
import solutions from '@/content/data/solutions.json';
import services from '@/content/data/services.json';
import tools from '@/content/data/tools.json';

export interface NavItem {
  label: string;
  href: string;
  desc?: string;
  icon?: string; // icon id in /icons.svg, e.g. 'pi-user-plus'
}
export interface NavGroup {
  heading: string;
  cols?: number; // lay the group out as a grid of this many columns
  items: NavItem[];
}
export interface NavMenu {
  key: string;
  label: string;
  href?: string; // plain link, no dropdown
  groups?: NavGroup[];
  feature?: { heading: string; text: string; cta: string; href: string };
}

const iconId = (svg: string) => svg.match(/#(pi-[a-z-]+)/)?.[1];
type Solution = (typeof solutions)[keyof typeof solutions];

const solutionGroup = (group: string): NavItem[] =>
  Object.entries(solutions as Record<string, Solution>)
    .filter(([, s]) => s.group === group)
    .map(([id, s]) => {
      // 'Mid-size (100 to 1,000)' becomes a short label with the headcount as a subline
      const m = s.name.match(/^(.*?)\s*\((.+)\)$/);
      return { label: m ? m[1] : s.name, desc: m ? `${m[2]} people` : undefined, href: `/solutions/${id}/`, icon: id === 'owners' ? 'pi-briefcase' : iconId(s.ic) }; // owners and mid-size share an icon in the data
    });

export const NAV: NavMenu[] = [
  {
    key: 'products',
    label: 'Products',
    groups: [
      {
        heading: 'The platform',
        items: products.map(p => ({ label: p.name, href: `/product/${p.id}/`, desc: p.h, icon: iconId(p.ic) })),
      },
      {
        heading: 'Explore',
        items: [
          { label: 'Try ActyvateHR AI', href: '/#ask', desc: 'Ask the assistant with sample data', icon: 'pi-sparkle' },
          { label: 'Integrations', href: '/integrations/', desc: 'Connect the tools you use', icon: 'pi-plugs-connected' },
          { label: 'ActyvateHR vs spreadsheets', href: '/compare/spreadsheets/', desc: 'What changes when you switch', icon: 'pi-scales' },
          { label: 'ActyvateHR vs legacy HRMS', href: '/compare/legacy-hrms/', desc: 'Why teams move', icon: 'pi-arrows-left-right' },
        ],
      },
    ],
    feature: { heading: 'Talk to ActyvateHR', text: 'The voice guide explains every module and answers out loud.', cta: 'Book a demo', href: '/#book' },
  },
  {
    key: 'solutions',
    label: 'Solutions',
    groups: [
      { heading: 'By role', items: solutionGroup('By role') },
      { heading: 'By company size', items: solutionGroup('By company size') },
      {
        heading: 'By region',
        items: [
          { label: 'India', href: '/compliance/india/', icon: 'pi-map-pin' },
          { label: 'United States', href: '/compliance/united-states/', icon: 'pi-map-pin' },
          { label: 'Canada', href: '/compliance/canada/', icon: 'pi-map-pin' },
        ],
      },
      { heading: 'By industry', items: solutionGroup('By industry') },
    ],
    feature: { heading: 'See it by role', text: 'Owners, HR and team leads each get their own view of the same record.', cta: 'For HR managers', href: '/solutions/hr-managers/' },
  },
  {
    key: 'services',
    label: 'Services',
    groups: [
      {
        heading: 'We do it with you',
        cols: 3,
        items: [
          ...Object.entries(services).map(([id, s]) => ({ label: s.name, href: `/services/${id}/`, desc: s.title, icon: iconId(s.ic) })),
          { label: 'Partner program', href: '/partners/', desc: 'For HR consultants and payroll firms', icon: 'pi-handshake' },
        ],
      },
    ],
    feature: { heading: 'Live in 3 to 4 weeks', text: 'Most teams under 500 people run their first payroll-ready month inside a month.', cta: 'Plan my rollout', href: '/#book' },
  },
  {
    key: 'resources',
    label: 'Resources',
    groups: [
      {
        heading: 'Learn',
        items: [
          { label: 'Blog', href: '/resources/#blog', icon: 'pi-newspaper' },
          { label: 'HR guides', href: '/resources/#guides', icon: 'pi-books' },
          { label: 'Webinars', href: '/resources/#webinars', icon: 'pi-play-circle' },
          { label: 'Templates', href: '/resources/#templates', icon: 'pi-copy' },
        ],
      },
      {
        heading: 'Support',
        items: [
          { label: 'Help center', href: '/help/', icon: 'pi-lifebuoy' },
          { label: 'Product updates', href: '/changelog/', icon: 'pi-megaphone' },
          { label: 'Trust center', href: '/trust/', icon: 'pi-shield-check' },
        ],
      },
      {
        heading: 'Free tools',
        items: [
          ...(tools as string[][]).map(([id, label, ic]) => ({ label, href: `/tools/${id}/`, icon: iconId(ic) })),
          { label: 'All free tools', href: '/tools/', icon: 'pi-squares-four' },
        ],
      },
    ],
    feature: { heading: 'The 2026 HR stack report', text: 'What growing companies use to run people ops, and what they dropped (sample survey).', cta: 'Get the guide', href: '/resources/#guides' },
  },
  { key: 'pricing', label: 'Pricing', href: '/pricing/' },
  {
    key: 'company',
    label: 'Company',
    groups: [
      {
        heading: 'ActyvateHR',
        items: [
          { label: 'About us', href: '/about/', desc: 'Why we are building ActyvateHR', icon: 'pi-info' },
          { label: 'Customers', href: '/customers/', desc: 'Stories from teams like yours', icon: 'pi-star' },
          { label: 'Trust and security', href: '/trust/', desc: 'How we protect people data', icon: 'pi-shield-check' },
          { label: 'Careers', href: '/careers/', desc: 'Join the team', icon: 'pi-briefcase' },
          { label: 'Press', href: '/press/', desc: 'News and media kit', icon: 'pi-newspaper' },
          { label: 'Contact', href: '/contact/', desc: 'Talk to sales or support', icon: 'pi-envelope-simple' },
        ],
      },
    ],
    feature: { heading: 'Customer stories', text: 'How a 640-person plant cut payroll corrections by 62 percent (sample).', cta: 'Read stories', href: '/customers/' },
  },
];

export const LEGAL_LINKS: NavItem[] = [
  { label: 'Privacy', href: '/privacy/' },
  { label: 'Terms', href: '/terms/' },
  { label: 'Cookies', href: '/cookies/' },
  { label: 'Accessibility', href: '/accessibility/' },
];
