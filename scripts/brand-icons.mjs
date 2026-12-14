// Generates the brand icon files from the logo's C mark (person in a chat-bubble C):
//   public/favicon.svg          browser tab icon
//   public/logo.png             512x512, used as the Organization logo in structured data
//   public/apple-touch-icon.png 180x180, iOS home screen
// Source of truth for the mark: the "ActyvateHR logo" design canvas. The ring's inner
// radius (33.5) matches src/components/header-footer/Logo.astro, so the ring has the
// same stroke weight as the wordmark letters.
// Run after a brand change: node scripts/brand-icons.mjs
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const NAVY = '#12325B';
const BLUE = '#00A3F9';
const LIGHT = '#F4F5F7';
const INNER_R = 33.5;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><title>ActyvateHR</title><mask id="m"><rect x="-10" y="-10" width="130" height="130" fill="#fff"/><circle cx="52" cy="50" r="${INNER_R}" fill="#000"/><polygon points="39.3,77.2 26,65 19,84" fill="#000"/><polygon points="74,30 120,-10 120,110 74,70" fill="#000"/></mask><circle cx="80" cy="80" r="80" fill="${NAVY}"/><g transform="translate(80 80) scale(1.15) translate(-52 -50)"><circle cx="52" cy="50" r="52" fill="${BLUE}" mask="url(#m)"/><circle cx="52" cy="39" r="8.5" fill="${LIGHT}"/><path d="M35 67 A17 15 0 0 1 69 67 Z" fill="${LIGHT}"/></g></svg>`;

await writeFile('public/favicon.svg', svg + '\n');
console.log('wrote public/favicon.svg');

for (const [file, size] of [['public/logo.png', 512], ['public/apple-touch-icon.png', 180]]) {
  await sharp(Buffer.from(svg), { density: 72 * (size / 160) * 2 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(file);
  console.log(`wrote ${file} (${size}x${size})`);
}
