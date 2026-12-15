// Single source of truth for brand and SEO defaults.
export const SITE = {
  name: 'ActyvateHR',
  tagline: 'The complete AI HRMS',
  description:
    'ActyvateHR is a complete AI-powered HRMS: AI Candidate Screening, AI Candidate Assessment, Attendance and leave, and a Performance Management System.',
  locale: 'en_US',
  defaultOgImage: '/og-default.png',
  twitter: '', // e.g. '@actyvatehr'
  sameAs: [] as string[], // LinkedIn, X, YouTube profile URLs: helps AI engines tie mentions to this brand
  // Shown in Organization structured data. Leave empty until real values exist.
  salesEmail: '', // e.g. 'sales@actyvatehr.com'
  phone: '', // e.g. '+91-80-0000-0000'
  areaServed: ['IN', 'US', 'CA'],
};
