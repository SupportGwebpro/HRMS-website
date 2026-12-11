// Meta title and meta description for every page, in one place.
// Edit here; Seo.astro uses these over whatever the page itself passes in.
//  - title: the full <title>, exactly as written (no suffix is added). Aim for 50–60 characters.
//  - description: aim for 120–160 characters, unique per page.
//  - Leave a field out to fall back to the page's own value.
// `npm run check:seo` (runs after every build) flags missing, too long, too short or duplicate values.
// New pages: add a line with the page's URL path, starting and ending with "/".

export type PageMeta = { title?: string; description?: string };

export const PAGE_META: Record<string, PageMeta> = {
  "/": {
    title: "ActyvateHR — The complete AI HRMS",
    description: "ActyvateHR is the AI HRMS that screens candidates, scores assessments, tracks attendance, drafts reviews and prepares payroll. Your team approves every step.",
  },
  "/about/": {
    title: "About us | ActyvateHR",
    description: "ActyvateHR puts the whole working life of an employee on one AI-powered record, for companies of 20 to 2,000 people in India and North America.",
  },
  "/accessibility/": {
    title: "Accessibility statement | ActyvateHR",
    description: "Accessibility statement for the ActyvateHR website.",
  },
  "/blog/ai-in-hr-guardrails/": {
    title: "Using AI in HR without losing trust | ActyvateHR",
    description: "Permissions, approvals and transparency: three guardrails for AI in people work.",
  },
  "/blog/career-paths-retention/": {
    title: "Career paths are a retention tool, not an HR project | ActyvateHR",
    description: "People stay when they can see their next step. Here is how to show it.",
  },
  "/blog/five-logins-cost/": {
    title: "What five HR logins really cost a 200-person company | ActyvateHR",
    description: "A plain look at the hours lost when hiring, attendance, reviews and payroll live in separate tools.",
  },
  "/blog/leave-policy-checklist/": {
    title: "A leave policy checklist for teams in India, the US and Canada | ActyvateHR",
    description: "The questions every leave policy should answer before it reaches employees.",
  },
  "/blog/review-cycle-nine-days/": {
    title: "How to run a review cycle in nine days | ActyvateHR",
    description: "Collect evidence all quarter so the review itself is short.",
  },
  "/blog/structured-interviews/": {
    title: "Structured interviews: fairer hiring in four steps | ActyvateHR",
    description: "Why scorecards beat gut feel, and how to introduce them without slowing hiring down.",
  },
  "/careers/": {
    title: "Careers | ActyvateHR",
    description: "Join ActyvateHR. A small team across India and North America helping HR teams get their week back.",
  },
  "/changelog/": {
    title: "Product updates | ActyvateHR",
    description: "What is new in ActyvateHR: every improvement to hiring, attendance, reviews, payroll exports and the AI assistant, as it ships.",
  },
  "/compare/legacy-hrms/": {
    title: "ActyvateHR vs a legacy HRMS | ActyvateHR",
    description: "Older HR suites store everything but are hard to use. ActyvateHR keeps the records and makes the daily work fast for managers and employees.",
  },
  "/compare/spreadsheets/": {
    title: "ActyvateHR vs spreadsheets | ActyvateHR",
    description: "Spreadsheets are free and flexible until they become the HR system. Here is where they break and what changes when you switch.",
  },
  "/compliance/canada/": {
    title: "HR and payroll compliance in Canada | ActyvateHR",
    description: "Federal source deductions plus provincial employment standards that differ by location.",
  },
  "/compliance/india/": {
    title: "HR and payroll compliance in India | ActyvateHR",
    description: "The recurring statutory items Indian employers track, and how ActyvateHR keeps them on schedule.",
  },
  "/compliance/united-states/": {
    title: "HR and payroll compliance in the United States | ActyvateHR",
    description: "Federal basics every US employer tracks, plus the state rules that change by location.",
  },
  "/contact/": {
    title: "Contact | ActyvateHR",
    description: "Talk to ActyvateHR sales, support or security. Tell us what you need and we reply within one business day.",
  },
  "/cookies/": {
    title: "Cookie policy | ActyvateHR",
    description: "Cookie policy for the ActyvateHR website.",
  },
  "/customers/": {
    title: "Customers | ActyvateHR",
    description: "How teams in manufacturing, IT services, retail and healthcare folded hiring, attendance, reviews and payroll prep into ActyvateHR.",
  },
  "/customers/kestrel-health/": {
    title: "Kestrel Health customer story | ActyvateHR",
    description: "Every licence renewal now shows up a month ahead. We have not had a lapsed credential since we switched.",
  },
  "/customers/maple-and-main/": {
    title: "Maple & Main customer story | ActyvateHR",
    description: "Provincial holiday rules used to be a guessing game. Now each location just follows its own calendar.",
  },
  "/customers/nashik-precision/": {
    title: "Nashik Precision customer story | ActyvateHR",
    description: "Shift swaps used to live in WhatsApp. Now the floor supervisor approves them on the record and payroll just matches.",
  },
  "/customers/northbay-systems/": {
    title: "Northbay Systems customer story | ActyvateHR",
    description: "Our review cycle went from six weeks of chasing to nine days. Managers walked in with the notes already there.",
  },
  "/customers/sharma-living/": {
    title: "Sharma Living customer story | ActyvateHR",
    description: "I can answer the board's headcount question from my phone, in the meeting, without calling anyone.",
  },
  "/customers/velora-logistics/": {
    title: "Velora Logistics customer story | ActyvateHR",
    description: "Drivers check in from the depot app and overtime is visible the same day, not after payroll closes.",
  },
  "/help/": {
    title: "Help center | ActyvateHR",
    description: "Answers to common questions about setting up and using ActyvateHR: importing employees, leave, attendance, reviews and payroll exports.",
  },
  "/integrations/": {
    title: "Integrations | ActyvateHR",
    description: "Connect ActyvateHR to Slack, Microsoft Teams, Google Workspace, job boards, biometric devices and accounting tools.",
  },
  "/partners/": {
    title: "Partner program | ActyvateHR",
    description: "Partner with ActyvateHR: for HR consultants, payroll firms and advisors in India, the US and Canada.",
  },
  "/press/": {
    title: "Press | ActyvateHR",
    description: "ActyvateHR press kit: company boilerplate, logo, brand colours and media contact.",
  },
  "/pricing/": {
    title: "Pricing | ActyvateHR",
    description: "ActyvateHR pricing: pay per active employee per month for the modules you use. Start with core HR and add hiring, assessments, reviews and the AI assistant.",
  },
  "/privacy/": {
    title: "Privacy notice | ActyvateHR",
    description: "Privacy notice for the ActyvateHR website.",
  },
  "/product/": {
    title: "Products | ActyvateHR",
    description: "Hiring, assessments, attendance and leave, performance reviews, growth paths and an AI assistant, all on one employee record.",
  },
  "/product/assessments/": {
    title: "Assessments software | ActyvateHR",
    description: "Fair skill checks, scored the same way for everyone. Role-based tests and structured interviews give every candidate and employee the same chance, and the sco",
  },
  "/product/assistant/": {
    title: "AI assistant software | ActyvateHR",
    description: "Ask in plain words. Approve the next step. The assistant reads across every module, answers within each person's access and drafts actions that wait for a hum",
  },
  "/product/attendance/": {
    title: "Attendance and leave software | ActyvateHR",
    description: "Shifts, leave and holidays that payroll can trust. Check in from a phone, apply leave in seconds and send clean attendance data to payroll in India, the US or",
  },
  "/product/growth/": {
    title: "Growth paths software | ActyvateHR",
    description: "Show every person where they can go next. Career paths, skill gaps and learning plans live on the same record, so growth conversations start with facts.",
  },
  "/product/hiring/": {
    title: "Hiring software | ActyvateHR",
    description: "Hire the right person, then hand them a ready record. Post a role once, screen candidates together and turn an accepted offer into an employee record without ",
  },
  "/product/reviews/": {
    title: "Performance reviews software | ActyvateHR",
    description: "Reviews that arrive already written. Goals, check-ins and peer notes collect through the quarter, so managers open the cycle with the evidence in front of the",
  },
  "/resources/": {
    title: "Resources | ActyvateHR",
    description: "Articles, guides, webinars and templates for HR teams in India, the US and Canada.",
  },
  "/services/": {
    title: "Services | ActyvateHR",
    description: "Implementation, data migration, payroll setup, training and premium support from the ActyvateHR team. Most teams go live in 3 to 4 weeks.",
  },
  "/services/data-migration/": {
    title: "Data migration | ActyvateHR",
    description: "We move employee records, leave balances, documents and history from spreadsheets and older tools, and prove it with a reconciliation report.",
  },
  "/services/implementation/": {
    title: "Implementation | ActyvateHR",
    description: "A named implementation specialist configures ActyvateHR with your policies, workflows and roles, then goes live with you.",
  },
  "/services/payroll-setup/": {
    title: "Payroll setup | ActyvateHR",
    description: "We configure statutory fields, pay components and exports for India, the United States and Canada so your payroll provider receives clean data.",
  },
  "/services/premium-support/": {
    title: "Premium support | ActyvateHR",
    description: "Priority support with a response time promise, a dedicated success manager and quarterly health reviews.",
  },
  "/services/training/": {
    title: "Training | ActyvateHR",
    description: "Live sessions and short videos for HR admins, managers and employees, matched to the modules you use.",
  },
  "/solutions/": {
    title: "Solutions | ActyvateHR",
    description: "ActyvateHR for business owners, HR managers and department heads, for teams of every size, in manufacturing, IT services, retail and healthcare.",
  },
  "/solutions/department-heads/": {
    title: "ActyvateHR for department heads | ActyvateHR",
    description: "Coverage, check-ins and growth for your own team, without waiting for HR to send a spreadsheet.",
  },
  "/solutions/enterprise/": {
    title: "ActyvateHR for enterprise (1,000+) | ActyvateHR",
    description: "SSO, audit trails, regional data hosting and a dedicated team, with a product your managers will actually use.",
  },
  "/solutions/healthcare/": {
    title: "ActyvateHR for healthcare | ActyvateHR",
    description: "Licence tracking, round-the-clock rosters and fair reviews for clinical and support staff.",
  },
  "/solutions/hr-managers/": {
    title: "ActyvateHR for hr managers | ActyvateHR",
    description: "Hiring, onboarding, leave, reviews and compliance in one place, with the busywork automated.",
  },
  "/solutions/it-services/": {
    title: "ActyvateHR for it services | ActyvateHR",
    description: "Structured hiring, fair skill checks and growth paths for teams that compete for talent.",
  },
  "/solutions/manufacturing/": {
    title: "ActyvateHR for manufacturing | ActyvateHR",
    description: "Plant attendance, shift swaps and certifications tracked per person, ready for payroll.",
  },
  "/solutions/mid-size/": {
    title: "ActyvateHR for mid-size (100 to 1,000) | ActyvateHR",
    description: "Multiple teams, locations and policies, managed from one ActyvateHR platform with role-based access.",
  },
  "/solutions/owners/": {
    title: "ActyvateHR for business owners | ActyvateHR",
    description: "See headcount, people cost and risk on one screen, without asking HR to build another report.",
  },
  "/solutions/retail/": {
    title: "ActyvateHR for retail | ActyvateHR",
    description: "Store rosters, seasonal hiring and attendance across locations, visible from head office.",
  },
  "/solutions/small-teams/": {
    title: "ActyvateHR for growing teams (20 to 100) | ActyvateHR",
    description: "Replace spreadsheets before they break. Start with attendance and leave, add hiring when you scale.",
  },
  "/terms/": {
    title: "Website terms | ActyvateHR",
    description: "Website terms for the ActyvateHR website.",
  },
  "/tools/": {
    title: "Free HR tools | ActyvateHR",
    description: "Free HR tools for teams in India, the US and Canada: public holiday calendar, leave policy builder, salary breakdown calculator and offer letter generator. No sign-up.",
  },
  "/tools/holidays/": {
    title: "Holiday calendar | ActyvateHR",
    description: "Free public holiday calendar for India, the United States and Canada. Pick a country and year, then download the dates as a calendar (.ics) or spreadsheet (.csv) file.",
  },
  "/tools/leave-policy/": {
    title: "Leave policy builder | ActyvateHR",
    description: "Free leave policy builder. Answer a few questions about leave days, accrual and carry forward and get a first-draft leave policy for India, the US or Canada.",
  },
  "/tools/offer-letter/": {
    title: "Offer letter generator | ActyvateHR",
    description: "Free offer letter generator. Fill in the role, start date and compensation, then download or copy a clean, friendly offer letter as a text file.",
  },
  "/tools/salary/": {
    title: "Salary breakdown calculator | ActyvateHR",
    description: "Free salary breakdown calculator: split an Indian CTC into basic, HRA, PF and in-hand pay, or see US payroll taxes and Canadian pay per period. An estimate, not tax advice.",
  },
  "/trust/": {
    title: "Trust and security | ActyvateHR",
    description: "How ActyvateHR protects people data: data residency, encryption, access control, and our compliance roadmap for SOC 2, ISO 27001, DPDP, GDPR and PIPEDA.",
  },
};
