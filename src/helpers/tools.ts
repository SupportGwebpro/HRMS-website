// Logic for the free tools (/tools/*). Pure functions plus small browser helpers; no UI markup.

export type Region = 'IN' | 'US' | 'CA';
export const REGION_NAMES: Record<Region, string> = { IN: 'India', US: 'United States', CA: 'Canada' };

export interface Holiday {
  n: string; // name
  d: Date; // date
  t: string; // type
  obs?: Date | null; // observed date when it falls on a weekend (US)
}

// ---------- holiday engine (computed per year) ----------
const nthDow = (y: number, m: number, dow: number, n: number) => {
  const d = new Date(y, m, 1);
  const off = (dow - d.getDay() + 7) % 7;
  return new Date(y, m, 1 + off + (n - 1) * 7);
};
const lastDow = (y: number, m: number, dow: number) => {
  const d = new Date(y, m + 1, 0);
  const off = (d.getDay() - dow + 7) % 7;
  return new Date(y, m, d.getDate() - off);
};
export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
const observedUS = (d: Date) => {
  const w = d.getDay();
  return w === 6 ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1) : w === 0 ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) : null;
};

export function holidays(code: Region, y: number): Holiday[] {
  const D = (m: number, d: number) => new Date(y, m, d);
  let list: Holiday[] = [];
  if (code === 'US') {
    list = ([
      ["New Year's Day", D(0, 1)], ['Birthday of Martin Luther King, Jr.', nthDow(y, 0, 1, 3)], ["Washington's Birthday", nthDow(y, 1, 1, 3)],
      ['Memorial Day', lastDow(y, 4, 1)], ['Juneteenth National Independence Day', D(5, 19)], ['Independence Day', D(6, 4)],
      ['Labor Day', nthDow(y, 8, 1, 1)], ['Columbus Day', nthDow(y, 9, 1, 2)], ['Veterans Day', D(10, 11)],
      ['Thanksgiving Day', nthDow(y, 10, 4, 4)], ['Christmas Day', D(11, 25)],
    ] as [string, Date][]).map(([n, d]) => ({ n, d, t: 'Federal', obs: observedUS(d) }));
  }
  if (code === 'CA') {
    const vic = new Date(y, 4, 24);
    while (vic.getDay() !== 1) vic.setDate(vic.getDate() - 1);
    const ea = easter(y);
    list = ([
      ["New Year's Day", D(0, 1)], ['Good Friday', new Date(y, ea.getMonth(), ea.getDate() - 2)], ['Victoria Day', vic], ['Canada Day', D(6, 1)],
      ['Civic Holiday', nthDow(y, 7, 1, 1)], ['Labour Day', nthDow(y, 8, 1, 1)], ['National Day for Truth and Reconciliation', D(8, 30)],
      ['Thanksgiving Day', nthDow(y, 9, 1, 2)], ['Remembrance Day', D(10, 11)], ['Christmas Day', D(11, 25)], ['Boxing Day', D(11, 26)],
    ] as [string, Date][]).map(([n, d]) => ({ n, d, t: 'Federal (Canada Labour Code)' }));
  }
  if (code === 'IN') {
    list = ([
      ['Republic Day', D(0, 26), 'National'], ['Independence Day', D(7, 15), 'National'], ['Gandhi Jayanti', D(9, 2), 'National'],
      ["New Year's Day", D(0, 1), 'Widely observed'], ['Dr. B. R. Ambedkar Jayanti', D(3, 14), 'Widely observed'],
      ['May Day / Labour Day', D(4, 1), 'Observed in several states'], ['Christmas Day', D(11, 25), 'Widely observed'],
    ] as [string, Date, string][]).map(([n, d, t]) => ({ n, d, t }));
  }
  return list.sort((a, b) => a.d.getTime() - b.d.getTime());
}

export const fmtD = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const isoDay = (d: Date) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());

// ---------- calendar (.ics) ----------
const pad2 = (n: number) => String(n).padStart(2, '0');
const icsStamp = (d: Date) => d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + 'T' + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + '00Z';
const icsDate = (d: Date) => d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
export function icsEvent(e: { uid: string; start: Date; end?: Date; title: string; desc?: string; allDay?: boolean }) {
  const { uid, start, end, title, desc, allDay } = e;
  return [
    'BEGIN:VEVENT', 'UID:' + uid + '@actyvatehr.com', 'DTSTAMP:' + icsStamp(new Date()),
    allDay ? 'DTSTART;VALUE=DATE:' + icsDate(start) : 'DTSTART:' + icsStamp(start),
    allDay ? 'DTEND;VALUE=DATE:' + icsDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)) : 'DTEND:' + icsStamp(end ?? start),
    'SUMMARY:' + String(title).replace(/[,;]/g, '\\$&'),
    desc ? 'DESCRIPTION:' + String(desc).replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&') : '',
    'END:VEVENT',
  ].filter(Boolean).join('\r\n');
}
export const icsWrap = (events: string[]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ActyvateHR//Free tools//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');

export function holidaysIcs(code: Region, y: number, list: Holiday[]) {
  return icsWrap(list.map((h, i) => icsEvent({ uid: `h-${code}-${y}-${i}`, start: h.d, allDay: true, title: h.n, desc: h.t })));
}
export function holidaysCsv(list: Holiday[]) {
  return 'Date,Day,Holiday,Type,Observed\n' + list.map(h => [isoDay(h.d), h.d.toLocaleDateString('en-GB', { weekday: 'long' }), '"' + h.n + '"', '"' + h.t + '"', h.obs ? isoDay(h.obs) : ''].join(',')).join('\n');
}

// ---------- helpers ----------
export const slugify = (s: string) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const CUR = { INR: ['en-IN', 'INR'], USD: ['en-US', 'USD'], CAD: ['en-CA', 'CAD'] } as const;
export function money(v: number, cur: keyof typeof CUR, dp = 0) {
  const [loc, code] = CUR[cur];
  return new Intl.NumberFormat(loc, { style: 'currency', currency: code, minimumFractionDigits: dp, maximumFractionDigits: dp }).format(v);
}

export function saveFile(filename: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: mime + ';charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  toast('Downloaded ' + filename);
}
export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); toast('Copied to clipboard'); } catch { toast('Select the text and copy it manually'); }
}
export function toast(msg: string) {
  let host = document.querySelector<HTMLElement>('.tool-toasts');
  if (!host) {
    host = document.createElement('div');
    host.className = 'tool-toasts';
    host.setAttribute('role', 'status');
    document.body.appendChild(host);
  }
  const el = document.createElement('div');
  el.className = 'tool-toast';
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ---------- leave policy ----------
export interface LeaveInput {
  company: string; region: Region; year: string; annual: number; sick: number; casual: number; carry: number;
  accrual: string; notice: number; prob: number; approver: string; encash: boolean;
}
export function buildLeavePolicy(v: LeaveInput) {
  const co = v.company || 'The Company';
  const local: Record<Region, string> = {
    IN: 'This policy is applied on top of the applicable Shops and Establishments Act and other state rules. Where the law gives more leave, the law applies.',
    US: 'This policy is applied on top of federal, state and local leave laws, including paid sick leave and family leave rules where you operate. Where the law gives more, the law applies.',
    CA: 'This policy is applied on top of the employment standards of each province (or the Canada Labour Code for federally regulated employees), including minimum vacation and vacation pay. Where the law gives more, the law applies.',
  };
  return `${co.toUpperCase()} LEAVE POLICY\nRegion: ${REGION_NAMES[v.region]}\nLeave year: ${v.year}\n\n1. PURPOSE\nThis policy explains the leave available to employees of ${co}, how it is earned and how to request it.\n\n2. LEAVE TYPES\n- Annual leave: ${v.annual} working days per leave year.\n- Sick leave: ${v.sick} working days per leave year.\n- Casual or personal leave: ${v.casual} working days per leave year.\n- Public holidays: as published for each location at the start of the leave year.\n\n3. ACCRUAL\nAnnual leave is credited ${v.accrual === 'Monthly' ? 'monthly, at ' + (v.annual / 12).toFixed(2) + ' days per completed month' : 'in full at the start of each leave year'}. Employees on probation (${v.prob} months) may take sick leave but need approval for annual leave.\n\n4. REQUESTING LEAVE\nPlanned leave is requested in ActyvateHR at least ${v.notice} days in advance. Sick leave is reported on the day, with a medical certificate for absences longer than two consecutive days. Requests are approved by: ${v.approver}.\n\n5. CARRY FORWARD\nUp to ${v.carry} days of unused annual leave carry into the next leave year. Days above the cap lapse at year end.\n\n6. LEAVING THE COMPANY\n${v.encash ? 'Unused annual leave is paid out in the final settlement.' : 'Unused annual leave is not paid out unless the law requires it.'}\n\n7. LEGAL MINIMUMS\n${local[v.region]}\n\n8. REVIEW\nHR reviews this policy every year.\n\nDraft generated with the ActyvateHR leave policy builder. Review with your HR or legal advisor before use.\n`;
}

// ---------- salary breakdown ----------
export interface SalaryInput { country: Region; amount: number; basicPct?: number; metro?: boolean; pfCap?: boolean; freq?: number }
export interface SalaryResult { head: string; headNote: string; rows: [string, string][] }
export function salaryBreakdown(i: SalaryInput): SalaryResult {
  const A = i.amount || 0;
  if (i.country === 'IN') {
    const basic = A * ((i.basicPct || 40) / 100);
    const pfw = i.pfCap ? Math.min(basic, 15000 * 12) : basic;
    const pf = pfw * 0.12, grat = basic * 0.0481, hra = basic * (i.metro ? 0.5 : 0.4);
    const special = Math.max(0, A - basic - hra - pf - grat);
    const gross = basic + hra + special;
    const takeHome = gross - pf;
    const r = (k: string, v: number, yr = false): [string, string] => [k, money(v, 'INR') + (yr ? ' /yr' : '')];
    return {
      head: money(takeHome / 12, 'INR'), headNote: 'estimated monthly in-hand before income tax',
      rows: [r('Basic salary', basic, true), r('House rent allowance', hra, true), r('Special allowance', special, true), r('Employer PF contribution', pf, true), r('Gratuity provision', grat, true),
        r('Gross salary (monthly)', gross / 12), r('Employee PF deduction (monthly)', -pf / 12), r('Estimated in-hand before income tax (monthly)', takeHome / 12)],
    };
  }
  const per = A / (i.freq || 26);
  if (i.country === 'US') {
    const ss = per * 0.062, med = per * 0.0145;
    return {
      head: money(per - ss - med, 'USD', 2), headNote: 'per paycheck after FICA, before income tax',
      rows: [['Gross per paycheck', money(per, 'USD', 2)], ['Social Security (6.2%)', money(-ss, 'USD', 2)], ['Medicare (1.45%)', money(-med, 'USD', 2)],
        ['After FICA, before income tax', money(per - ss - med, 'USD', 2)], ['Employer FICA cost per paycheck', money(ss + med, 'USD', 2)]],
    };
  }
  return {
    head: money(per, 'CAD', 2), headNote: 'gross per pay period',
    rows: [['Gross per pay period', money(per, 'CAD', 2)], ['Gross per month', money(A / 12, 'CAD', 2)], ['Vacation pay at 4% (if paid out)', money(A * 0.04, 'CAD') + ' /yr']],
  };
}

// ---------- offer letter ----------
export interface OfferInput { company: string; cand: string; role: string; location: string; start: string; pay: string; manager: string; prob: string; exp: string; signer: string }
export const longDate = (s: string) => { const d = new Date(s); return isNaN(d.getTime()) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
export function buildOffer(v: OfferInput, today: string) {
  return `${v.company}\n${longDate(today)}\n\nDear ${v.cand},\n\nWe are delighted to offer you the role of ${v.role} at ${v.company}, based in ${v.location}. You will report to ${v.manager}.\n\nStart date: ${longDate(v.start)}\nCompensation: ${v.pay}\nProbation: ${v.prob} months\n\nYour full terms, including benefits, leave and notice period, are set out in the attached employment agreement. This offer depends on the usual background and document checks.\n\nPlease confirm your acceptance by ${longDate(v.exp)} by signing below or accepting in ActyvateHR.\n\nWe are looking forward to working with you.\n\nWarm regards,\n\n${v.signer}\n${v.company}\n\n\nAccepted by: ______________________   Date: ____________\n`;
}
