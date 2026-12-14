// Site menu: drives the header mega menu, the mobile menu and the footer columns.
import products from '@/content/data/products.json';
import solutions from '@/content/data/solutions.json';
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

// Products shown in the menu, in order, with menu labels. Other modules keep their pages but are not linked here.
const MENU_PRODUCTS: Record<string, string> = {
  hiring: 'AI Screening Candidate',
  assessments: 'AI Candidate Assessment',
  attendance: 'Attendance and leave',
  reviews: 'Performance Management System',
};

export const NAV: NavMenu[] = [
  {
    key: 'products',
    label: 'Products',
    groups: [
      {
        heading: 'The platform',
        items: Object.entries(MENU_PRODUCTS).map(([id, label]) => {
          const p = products.find(x => x.id === id)!;
          return { label, href: `/product/${p.id}/`, desc: p.h, icon: iconId(p.ic) };
        }),
      },
    ],
    feature: { heading: 'Talk to ActyvateHR', text: 'The voice guide explains every module and answers out loud.', cta: 'Book a demo', href: '/book-demo/' },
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
  { key: 'integrations', label: 'Integrations', href: '/integrations/' },
  {
    key: 'about',
    label: 'About us',
    groups: [
      {
        heading: 'ActyvateHR',
        items: [
          { label: 'About us', href: '/about/', desc: 'Why we are building ActyvateHR', icon: 'pi-info' },
          { label: 'Trust and security', href: '/trust/', desc: 'How we protect people data', icon: 'pi-shield-check' },
        ],
      },
    ],
  },
  { key: 'contact', label: 'Contact', href: '/contact/' },
];

export const LEGAL_LINKS: NavItem[] = [
  { label: 'Privacy', href: '/privacy/' },
  { label: 'Terms', href: '/terms/' },
  { label: 'Cookies', href: '/cookies/' },
  { label: 'Accessibility', href: '/accessibility/' },
];
