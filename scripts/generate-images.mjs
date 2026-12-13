// Generate the site icons and sharing card from the same artwork as the page.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { site } from '../src/data/site.ts';
import { monogram, drawForm, strokeWidth, viewSize } from '../src/lib/artwork.ts';

const blue = '#2145fc';
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="13" fill="${blue}"/>
  <path transform="translate(6 17.6) scale(.9)" fill="#fff" d="${monogram}"/>
</svg>`;
await writeFile('public/favicon.svg', icon + '\n');
for (const [size, name] of [[32, 'favicon'], [180, 'apple-touch-icon'], [192, 'icon-192'], [512, 'icon-512']]) {
  await sharp(Buffer.from(icon)).resize(size, size).png().toFile(`public/${name}.png`);
}

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"
    font-family="Helvetica Neue, Helvetica, Arial, sans-serif" fill="#18191b">
  <rect width="1200" height="630" fill="#fafaf8"/>
  <path transform="translate(80 64) scale(.85)" d="${monogram}"/>
  <text x="74" y="325" font-size="104" font-weight="600" letter-spacing="-6">${site.name}<tspan fill="${blue}">.</tspan></text>
  <text x="80" y="389" font-size="32" letter-spacing="-1" fill="#626369">${site.title}</text>
  <path transform="translate(640 75) scale(${480 / viewSize})" d="${drawForm()}" stroke="${blue}" stroke-width="${strokeWidth}" fill="none"/>
</svg>`;
await sharp(Buffer.from(og)).png().toFile('public/og-image.png');
