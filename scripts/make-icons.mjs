// Maakt de app-iconen, de splash, het meldingsicoon en de winkelafbeeldingen uit het logo.
// De bron is 594 px breed; de getraceerde SVG (assets/brand/logo.svg) blijft te onscherp
// voor de dunne letters, dus we schalen het origineel met lanczos. Een vectorlogo van de
// eigenaar verdient de voorkeur.
import sharp from 'sharp';
import { Buffer } from 'node:buffer';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source =
  process.env.LOGO_SOURCE ??
  resolve(root, '../chic-clip-journey/src/assets/images/logo.png');
const out = (p) => resolve(root, p);

await mkdir(out('assets/store'), { recursive: true });

// Het embleem, strak bijgesneden en vierkant, wit op transparant.
async function emblemSquare() {
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] > 40) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const side = Math.max(w, h);
  const cx = Math.round((x0 + x1) / 2);
  const cy = Math.round((y0 + y1) / 2);
  const left = Math.max(0, cx - Math.floor(side / 2));
  const top = Math.max(0, cy - Math.floor(side / 2));
  return sharp(source)
    .ensureAlpha()
    .extract({
      left,
      top,
      width: Math.min(side, info.width - left),
      height: Math.min(side, info.height - top),
    })
    .png()
    .toBuffer();
}

const square = await emblemSquare();

async function emblem(px) {
  return sharp(square)
    .resize(px, px, { kernel: 'lanczos3', fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .sharpen({ sigma: 0.6 })
    .png()
    .toBuffer();
}

async function canvas({ size, background, fraction, file }) {
  const px = Math.round(size * fraction);
  const pos = Math.round((size - px) / 2);
  let img = sharp({
    create: { width: size, height: size, channels: 4, background },
  }).composite([{ input: await emblem(px), left: pos, top: pos }]);
  if (background.alpha === 1) img = img.removeAlpha();
  await img.png().toFile(out(file));
}

const black = { r: 0, g: 0, b: 0, alpha: 1 };
const clear = { r: 0, g: 0, b: 0, alpha: 0 };

await canvas({ size: 1024, background: black, fraction: 0.72, file: 'assets/icon.png' });
await canvas({ size: 1024, background: clear, fraction: 0.6, file: 'assets/adaptive-icon.png' });
await canvas({ size: 1024, background: clear, fraction: 1, file: 'assets/splash-icon.png' });
await canvas({ size: 96, background: clear, fraction: 0.92, file: 'assets/notification-icon.png' });
await canvas({ size: 512, background: black, fraction: 0.8, file: 'assets/store/play-icon.png' });

// Feature graphic: zwart, embleem links van het midden, zeshoeklijnen van HexLight.
const W = 1024;
const H = 500;
const R = 56;
const HW = Math.sqrt(3) * R;
const hex = (cx, cy) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 90);
    return `${(cx + R * Math.cos(a)).toFixed(1)},${(cy + R * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
const cells = [];
for (let row = 0; row < 7; row++) {
  for (let col = 0; col < 8; col++) {
    const cx = 560 + col * HW + (row % 2 ? HW / 2 : 0);
    const cy = -10 + row * R * 1.5;
    if (cx < W + HW) cells.push([cx, cy]);
  }
}
const hexSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><radialGradient id="g" cx="0.3" cy="0.5" r="0.8"><stop offset="0" stop-color="#e8f0ff" stop-opacity="0.9"/><stop offset="1" stop-color="#e8f0ff" stop-opacity="0"/></radialGradient>
<mask id="m"><rect width="${W}" height="${H}" fill="url(#g)"/></mask></defs>
<g mask="url(#m)" fill="none" stroke="#e8f0ff" stroke-opacity="0.35" stroke-width="1.5">
${cells.map(([x, y]) => `<polygon points="${hex(x, y)}"/>`).join('\n')}
</g></svg>`;
const eh = 380;
await sharp({ create: { width: W, height: H, channels: 4, background: black } })
  .composite([
    { input: Buffer.from(hexSvg), left: 0, top: 0 },
    { input: await emblem(eh), left: 150, top: Math.round((H - eh) / 2) },
  ])
  .removeAlpha()
  .png()
  .toFile(out('assets/store/feature-graphic.png'));

console.log('iconen geschreven');
