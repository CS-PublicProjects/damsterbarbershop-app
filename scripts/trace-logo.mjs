// Experiment: traceert het embleem naar assets/brand/logo.svg (niet in git; te onscherp voor de dunne letters, zie make-icons.mjs).
// Vergroot het logo 4x, snijdt het ronde embleem uit en traceert het naar een witte SVG.
import sharp from 'sharp';
import potrace from 'potrace';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source =
  process.env.LOGO_SOURCE ??
  resolve(root, '../chic-clip-journey/src/assets/images/logo.png');
const target = resolve(root, 'assets/brand/logo.svg');

const SCALE = 4;
const CROP = 280; // px in het origineel, vierkant rond het midden
const meta = await sharp(source).metadata();
const cx = Math.round((meta.width * SCALE) / 2);
const cy = Math.round((meta.height * SCALE) / 2);
const size = CROP * SCALE;

// Alfa wordt de vorm: zwart op wit, zodat potrace de lijnen volgt.
const alpha = await sharp(source)
  .resize(meta.width * SCALE, meta.height * SCALE, { kernel: 'lanczos3' })
  .extract({ left: cx - size / 2, top: cy - size / 2, width: size, height: size })
  .extractChannel(3)
  .blur(2.5) // gladde contouren: de bron is maar 594 px breed
  .negate() // hoge alfa wordt donker
  .png()
  .toBuffer();

const svg = await new Promise((ok, fail) =>
  potrace.trace(
    alpha,
    { threshold: 128, turdSize: 2, optTolerance: 0.4, color: '#ffffff', background: 'transparent' },
    (err, out) => (err ? fail(err) : ok(out)),
  ),
);
await writeFile(target, svg);
console.log(`geschreven: ${target} (${svg.length} bytes)`);
