// Generates public/og-default.png (1200x630), the link preview image used when a page sets none.
// Run once after a brand change: node scripts/og-image.mjs
import sharp from 'sharp';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#12325B"/><stop offset="1" stop-color="#0B2140"/></linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.2" r="0.7"><stop offset="0" stop-color="#00A3F9" stop-opacity=".55"/><stop offset="1" stop-color="#00A3F9" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <circle cx="1010" cy="150" r="230" fill="none" stroke="#A9DDFB" stroke-opacity=".18" stroke-width="2"/>
  <circle cx="1010" cy="150" r="150" fill="none" stroke="#A9DDFB" stroke-opacity=".28" stroke-width="2"/>
  <text x="90" y="150" font-family="Segoe UI, Arial, sans-serif" font-size="44" font-weight="800" fill="#FFFFFF" letter-spacing="1">ACTYVATE <tspan fill="#00A3F9">HR</tspan></text>
  <text x="90" y="330" font-family="Segoe UI, Arial, sans-serif" font-size="76" font-weight="700" fill="#FFFFFF">The complete AI HRMS</text>
  <text x="90" y="410" font-family="Segoe UI, Arial, sans-serif" font-size="32" fill="#A9DDFB">Hiring, attendance, reviews and payroll in one system.</text>
  <rect x="90" y="480" width="250" height="64" rx="32" fill="#00A3F9"/>
  <text x="215" y="521" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="#FFFFFF">Book a demo</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile('public/og-default.png');
console.log('wrote public/og-default.png');
