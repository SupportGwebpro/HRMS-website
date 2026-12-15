// Everything the ActyvateHR guide can answer, built from the same content as the pages. Loaded when the guide opens.
import type { APIRoute } from 'astro';
import compliance from '@/content/data/compliance.json';
import faq from '@/content/data/faq.json';
import hindi from '@/content/data/guide-hi.json';
import help from '@/content/data/help.json';
import integrations from '@/content/data/integrations.json';
import modules from '@/content/data/modules.json';
import products from '@/content/data/products.json';
import tools from '@/content/data/tools.json';
import { clipName } from '@/helpers/guide-voice.js';

// q: question, a: answer, url + label: where to read more, k: extra words people might type, p: preference in search (1 = normal)
type Entry = { q: string; a: string; url: string; label: string; k?: string; p?: number };

const core = modules.find(m => m.k === 'core')!;

const main: Entry[] = [
  { q: 'What is ActyvateHR?', k: 'product overview company features products modules offer all', a: 'ActyvateHR is an AI HR platform. It screens candidates, scores skill tests, tracks attendance and leave, and drafts performance reviews, all on one employee record. Your team approves every step.', url: '/about', label: 'About ActyvateHR' },
  { q: 'How much does it cost?', k: 'price much free essentials complete', a: `You pay per active employee per month, only for the modules you switch on. Indicative prices start at ₹${core.INR}, $${core.USD} or CA$${core.CAD} for core HR, attendance and leave. You get a written quote after the demo.`, url: '/pricing', label: 'See pricing' },
  { q: 'Is our data safe?', k: 'security data store stored hosted hosting residency server audit logs', a: 'Data is encrypted in transit and at rest, and hosted in India, US or Canada regions. Role-based permissions, single sign-on and audit logs control who sees what.', url: '/trust', label: 'Trust and security' },
  { q: 'Are you SOC 2 or ISO certified?', k: 'certification soc2 iso gdpr dpdp pipeda', a: 'Not yet. SOC 2 Type II and ISO 27001 are on our roadmap. ActyvateHR is designed to align with India’s DPDP Act, GDPR, PIPEDA and CCPA.', url: '/trust', label: 'Trust and security' },
  { q: 'How do I book a demo?', k: 'demo see try buy purchase', a: 'Pick a time that suits you. The demo takes 30 minutes and is shaped around your team.', url: '/book-demo', label: 'Book a demo' },
  { q: 'How do I contact you?', k: 'contact number telephone office address', a: 'Send us a message from the contact page and our team will reply.', url: '/contact', label: 'Contact us' },
  { q: 'What does it integrate with?', k: 'integration integrations list tools apps', a: 'Slack, Microsoft Teams, Google Workspace, Microsoft 365, Zoom, Okta, Naukri, LinkedIn Jobs, Indeed, Tally, QuickBooks, ADP and more. There is also a REST API.', url: '/integrations', label: 'See all integrations' },
  { q: 'Do you run payroll?', k: 'payroll pay salary', a: 'No, ActyvateHR does not run payroll. It sends approved attendance and leave to Tally, QuickBooks or ADP at month end.', url: '/integrations', label: 'See integrations' }
];

const productUrl = (p: { slug: string }) => `/${p.slug}`;
const entries: Entry[] = [
  ...main.map(e => ({ ...e, p: 1.5 })),
  ...faq.home.filter(([q]) => !/pricing/i.test(q)).map(([q, a]) => ({ q, a, url: '/#faq', label: 'More questions' })),
  ...faq.pricing.map(([q, a]) => ({ q, a, url: '/pricing', label: 'See pricing', k: 'price' })),
  ...products.flatMap(p => [
    { q: `How does ${p.name} work?`, a: p.lede, url: productUrl(p), label: p.name, k: p.id === 'assessments' ? 'test candidates' : p.m, p: 1.35 },
    ...p.pts.map(([, t, d]) => ({ q: t, a: d, url: productUrl(p), label: p.name })),
    ...(((p as { faq?: string[][] }).faq) ?? []).filter(([q]) => !/priced/.test(q)).map(([q, a]) => ({ q, a, url: productUrl(p), label: p.name }))
  ]),
  ...integrations.map(([, name, kind, d]) => ({ q: `Does it work with ${name}?`, a: `Yes. ${d}`, url: '/integrations', label: 'See integrations', k: `integration ${kind}` })),
  ...help.map(([topic, q, a]) => ({ q, a, url: '/help', label: 'Help center', k: topic, p: 1.2 })),
  ...Object.entries(compliance).map(([id, c]) => ({ q: c.title, a: c.lede, url: `/compliance/${id}`, label: c.title, k: 'compliance law laws legal statutory rules' })),
  ...tools.map(([id, name, , , d]) => ({ q: `Do you have a free ${name.toLowerCase()}?`, a: `Yes. ${d}`, url: `/tools/${id}`, label: name }))
];

// Hindi comes from guide-hi.json. `of` is the fingerprint of the English answer it translates: when the English changes, the old Hindi is left out until it is updated.
const answers = hindi.answers as Record<string, { of: string; q: string; a: string }>, labels = hindi.labels as Record<string, string>;
const all = entries.map(e => {
  const hi = answers[e.q];
  if (hi?.of === clipName(e.a)) return { ...e, hi: { q: hi.q, a: hi.a, label: labels[e.label] ?? e.label } };
  console.warn(`Guide: no up-to-date Hindi for "${e.q}" (new fingerprint: ${clipName(e.a)})`);
  return e;
});

export const GET: APIRoute = () => new Response(JSON.stringify(all), { headers: { 'Content-Type': 'application/json' } });
