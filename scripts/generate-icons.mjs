#!/usr/bin/env node
// Generates favicon set, app icons, OG image and README banner from SVG sources.
// Usage: cd apps/web && npm i -D sharp && node ../scripts/generate-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const web = join(root, 'apps/web');
// sharp lives in apps/web/node_modules; resolve it from there regardless of cwd.
const sharp = createRequire(join(web, 'package.json'))('sharp');
const pub = join(web, 'public');
const faviconSvg = readFileSync(join(pub, 'favicon.svg'));
const ogSvg = readFileSync(join(root, 'docs/assets/og-image.svg'));

async function pngFromSvg(size, background) {
  let pipe = sharp(faviconSvg).resize(size, size);
  if (background) {
    pipe = pipe.extend({ top: 0, bottom: 0, left: 0, right: 0, background });
  }
  return pipe.png().toBuffer();
}

async function writePng(file, size, background) {
  writeFileSync(join(pub, file), await pngFromSvg(size, background));
  console.log('wrote', file);
}

// Apple touch icon: mark on solid paper background, full bleed.
await writePng('apple-touch-icon.png', 180, '#f8f7f3');
await writePng('icon-192.png', 192);
await writePng('icon-512.png', 512);
// Maskable: mark at ~60% inside safe zone on solid background.
{
  const mark = await pngFromSvg(308);
  const canvas = sharp({
    create: { width: 512, height: 512, channels: 4, background: '#f8f7f3' }
  }).composite([{ input: mark, gravity: 'center' }]);
  writeFileSync(join(pub, 'icon-maskable-512.png'), await canvas.png().toBuffer());
  console.log('wrote icon-maskable-512.png');
}
// ICO (16/32/48 PNG entries).
{
  const sizes = [16, 32, 48];
  const bufs = [];
  for (const s of sizes) bufs.push(await pngFromSvg(s));
  const headerSize = 6 + sizes.length * 16;
  let offset = headerSize;
  const parts = [];
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  parts.push(header);
  sizes.forEach((s, i) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(s >= 256 ? 0 : s, 0);
    entry.writeUInt8(s >= 256 ? 0 : s, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(bufs[i].length, 8);
    entry.writeUInt32LE(offset, 12);
    parts.push(entry);
    offset += bufs[i].length;
  });
  for (const b of bufs) parts.push(b);
  writeFileSync(join(pub, 'favicon.ico'), Buffer.concat(parts));
  console.log('wrote favicon.ico');
}
// OG image + README banner.
{
  const png = await sharp(ogSvg).resize(1200, 630).png().toBuffer();
  writeFileSync(join(pub, 'og-image.png'), png);
  const docsAssets = join(root, 'docs/assets');
  writeFileSync(join(docsAssets, 'banner.png'), png);
  console.log('wrote og-image.png + docs/assets/banner.png', png.length, 'bytes');
}
// Web app manifest.
writeFileSync(
  join(pub, 'site.webmanifest'),
  JSON.stringify(
    {
      name: 'Upatu Pool',
      short_name: 'Upatu',
      description: 'Rotating savings circles on Gno.land — your chama, without the trust problem.',
      start_url: '/',
      display: 'standalone',
      background_color: '#f8f7f3',
      theme_color: '#f8f7f3',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    },
    null,
    2
  ) + '\n'
);
console.log('wrote site.webmanifest');
