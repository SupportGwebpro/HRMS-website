// Generates public/og-default.png (1200x630), the link preview image used when a page sets none.
// Run once after a brand change: node scripts/og-image.mjs
// The logo is the one in src/components/header-footer/Logo.astro (same layout, in the
// same 104px units). The image renderer has no Montserrat, so the letters are turned
// into outline paths from the font files here.
import { readFileSync } from 'node:fs';
import { create } from 'fontkitten';
import sharp from 'sharp';

const font = (w) => create(readFileSync(`node_modules/@fontsource/montserrat/files/montserrat-latin-${w}-normal.woff`));
const semi = font(600);
const bold = font(700);

// Letters as paths: x = left of the glyph box, baseline 96.8, size in px; spacing in px after each glyph.
function word(f, text, x, size, spacing, fill) {
  const k = size / f.unitsPerEm;
  let out = '';
  for (const ch of text) {
    const g = f.glyphForCodePoint(ch.codePointAt(0));
    out += `<path transform="translate(${x.toFixed(2)} 96.8) scale(${k} ${-k})" d="${g.path.toSVG()}" fill="${fill}"/>`;
    x += g.advanceWidth * k + spacing;
  }
  return out;
}

// The full wordmark in Logo.astro's coordinates (crop box 12 22 628 79), for dark backgrounds.
function logo(ink, blue) {
  return `<mask id="lc"><rect x="-10" y="-10" width="130" height="130" fill="#fff"/><circle cx="52" cy="50" r="33.5" fill="#000"/><polygon points="39.3,77.2 26,65 19,84" fill="#000"/><polygon points="74,30 120,-10 120,110 74,70" fill="#000"/></mask>
    ${word(semi, 'A', 14, 104, 0, ink)}
    <g transform="translate(90.94 23.8) scale(${79 / 108} ${76 / 104}) translate(2 2)"><circle cx="52" cy="50" r="52" fill="${blue}" mask="url(#lc)"/><circle cx="52" cy="39" r="8.5" fill="${ink}"/><path d="M35 67 A17 15 0 0 1 69 67 Z" fill="${ink}"/></g>
    ${word(semi, 'T', 167.94, 104, 0, ink)}${word(semi, 'Y', 233.46, 104, 0, ink)}
    <g transform="translate(306.21 23.8) scale(${116 / 159} 0.73)"><path d="M0 0 L19.3 0 L47.8 66.4 L75.7 0 L95 0 L53 100 L43 100 Z M108 0 L115.1 0 L156.7 100 L137.4 100 L102.4 15.8 Z M86 50 L118 50 L125 65.9 L79 66 Z" fill="${ink}"/></g>
    ${word(semi, 'T', 407.21, 104, 0, ink)}
    <g transform="translate(${457.94 + (89 - 70.2 * (73 / 100.5)) / 2} 24) scale(${73 / 100.5})"><path d="M0 -0.2 L68.4 -0.2 L68.4 15.6 L0 15.6 Z M0 39.85 L49 39.85 L49 55.65 L18.7 55.65 L18.7 84.7 L70.2 84.7 L70.2 100.5 L0 100.5 Z" fill="${ink}"/></g>
    ${word(bold, 'HR', 531.83, 72, -5.96, blue)}`;
}

// Logo at 0.75 scale, its crop box's top-left at (90, 96).
const LOGO_K = 0.75;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#12325B"/><stop offset="1" stop-color="#0B2140"/></linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.2" r="0.7"><stop offset="0" stop-color="#00A3F9" stop-opacity=".55"/><stop offset="1" stop-color="#00A3F9" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <circle cx="1010" cy="150" r="230" fill="none" stroke="#A9DDFB" stroke-opacity=".18" stroke-width="2"/>
  <circle cx="1010" cy="150" r="150" fill="none" stroke="#A9DDFB" stroke-opacity=".28" stroke-width="2"/>
  <g transform="translate(${90 - 12 * LOGO_K} ${96 - 22 * LOGO_K}) scale(${LOGO_K})">${logo('#FFFFFF', '#00A3F9')}</g>
  <text x="90" y="330" font-family="Segoe UI, Arial, sans-serif" font-size="76" font-weight="700" fill="#FFFFFF">The complete AI HRMS</text>
  <text x="90" y="410" font-family="Segoe UI, Arial, sans-serif" font-size="32" fill="#A9DDFB">Hiring, assessments, attendance and reviews in one system.</text>
  <rect x="90" y="480" width="250" height="64" rx="32" fill="#00A3F9"/>
  <text x="215" y="521" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="#FFFFFF">Book a demo</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile('public/og-default.png');
console.log('wrote public/og-default.png');
