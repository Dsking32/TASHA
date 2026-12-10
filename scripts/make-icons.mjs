// Builds the phone app icons from public/favicon.svg (the bus mark).
// Run with: node scripts/make-icons.mjs
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url));
const white = { r: 255, g: 255, b: 255, alpha: 1 };
const clear = { r: 255, g: 255, b: 255, alpha: 0 };

// size: final square size; padding: share of the side left empty around the bus.
async function icon(file, size, padding, background) {
  const inner = Math.round(size * (1 - padding * 2));
  const bus = await sharp(svg, { density: 600 })
    .resize(inner, inner, { fit: 'contain', background: clear })
    .png()
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: bus, gravity: 'center' }])
    .png()
    .toFile(new URL(`../public/${file}`, import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
}

await icon('pwa-64x64.png', 64, 0.06, clear);
await icon('pwa-192x192.png', 192, 0.06, white);
await icon('pwa-512x512.png', 512, 0.06, white);
// Android crops maskable icons to a circle: keep the bus inside the middle 60%.
await icon('maskable-icon-512x512.png', 512, 0.2, white);
await icon('apple-touch-icon-180x180.png', 180, 0.12, white);
console.log('Icons written to public/');
