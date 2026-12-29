// Génère les icônes de Road2Fit (public/neutral/) : logo « S1+ » choisi par Gabin le 29/12/2026 :
// grand R en tube néon devant un haltère framboise (la barre s'arrête au bord du R), petite route dessous.
// Dessin en SVG photographié par Edge (police Russo One, Google Fonts : il faut Internet), puis réduit à chaque taille.
// Usage (Windows) : node tools/make-neutral-icons.mjs
// ⚠️ Nouveau dessin = nouveau SUFFIXE (+ index.html, public/sw.js, src/lib/restNotify.js) : les téléphones gardent les anciens fichiers.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/neutral');
const SUFFIX = '-r';
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'r2f-icones-'));
fs.mkdirSync(OUT, { recursive: true });

// --- le dessin, sur une grille de 512 ---
const LIME = '#c6ff3d'; const RASP = '#ff3d6e';
const CORE = { [LIME]: '#f6ffdc', [RASP]: '#ffe1e9' };
const tube = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" filter="url(#g)" opacity=".85"/><path d="${d}" stroke="${c}" stroke-width="${w}"/><path d="${d}" stroke="${CORE[c]}" stroke-width="${(w * 0.27).toFixed(1)}"/>`;
const plate = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const letter = (c, w) => `<text transform="matrix(1 0 -.176 1 238 340)" text-anchor="middle" style="font:400 300px 'Russo One'" stroke="${c}" stroke-width="${w}">R</text>`;
const DRAWING = [
  tube('M126 230H162', RASP, 20), tube('M352 230H386', RASP, 20),
  tube(plate(72, 167, 42, 126, 14), RASP, 20), tube(plate(398, 167, 42, 126, 14), RASP, 20),
  tube('M42 205V255', RASP, 20), tube('M470 205V255', RASP, 20),
  `<g filter="url(#g)" opacity=".8">${letter(LIME, 21)}</g>${letter(LIME, 21)}${letter(CORE[LIME], 21 * 0.27)}`,
  tube('M172 388L124 446', LIME, 23), tube('M340 388L388 446', LIME, 23), tube('M256 392V442', RASP, 22),
].join('');

/** Photo 1024 × 1024. scale : taille du dessin (maskable : plus petit, zone sûre d'Android) ; round : coins arrondis transparents. */
function shoot(name, { scale = 1, round = true } = {}) {
  const html = path.join(TMP, `${name}.html`); const png = path.join(TMP, `${name}.png`);
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Russo+One&display=block"><style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}</style>
<svg viewBox="0 0 512 512" width="1024" height="1024"><defs><filter id="g" filterUnits="userSpaceOnUse" x="-60" y="-60" width="632" height="632"><feGaussianBlur stdDeviation="17"/></filter><radialGradient id="b" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#1c1f17"/><stop offset="1" stop-color="#0a0a0a"/></radialGradient></defs>
<rect width="512" height="512" rx="${round ? 113 : 0}" fill="url(#b)"/><g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(256 256) scale(${scale}) translate(-256 -256) translate(0 -32)">${DRAWING}</g></svg>`);
  execFileSync(EDGE, ['--headless', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', `--user-data-dir=${path.join(TMP, `e-${name}`)}`,
    '--window-size=1024,1024', '--virtual-time-budget=6000', `--screenshot=${png}`, pathToFileURL(html).href], { stdio: 'ignore' });
  return PNG.sync.read(fs.readFileSync(png));
}

/** Réduction par moyenne des pixels (transparence comprise). */
function resize(src, size) {
  const out = new PNG({ width: size, height: size }); const k = src.width / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0]; let alpha = 0; let area = 0;
    for (let sy = Math.floor(y * k); sy < Math.min(src.height, Math.ceil((y + 1) * k)); sy++) {
      const hy = Math.min(sy + 1, (y + 1) * k) - Math.max(sy, y * k);
      for (let sx = Math.floor(x * k); sx < Math.min(src.width, Math.ceil((x + 1) * k)); sx++) {
        const w = hy * (Math.min(sx + 1, (x + 1) * k) - Math.max(sx, x * k));
        const i = (sy * src.width + sx) * 4; const a = src.data[i + 3] * w;
        for (let c = 0; c < 3; c++) sum[c] += src.data[i + c] * a;
        alpha += a; area += w;
      }
    }
    const o = (y * size + x) * 4;
    for (let c = 0; c < 3; c++) out.data[o + c] = alpha ? Math.round(sum[c] / alpha) : 0;
    out.data[o + 3] = Math.round(alpha / area);
  }
  return PNG.sync.write(out);
}

const save = (name, src, size) => fs.writeFileSync(path.join(OUT, `${name}${SUFFIX}.png`), resize(src, size));
const normal = shoot('normal'); const small = shoot('petit', { scale: 1.06 });
const square = shoot('carre', { round: false }); const mask = shoot('android', { scale: 0.8, round: false });
save('favicon-32', small, 32); save('favicon-48', small, 48);
save('icon-192', normal, 192); save('icon-512', normal, 512);
save('icon-maskable-512', mask, 512); save('apple-touch-icon', square, 180);
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: 'Road2Fit', short_name: 'Road2Fit', description: 'Suivi de musculation : coach, journal de séances et progression.', lang: 'fr',
  start_url: '../', scope: '../', display: 'standalone', orientation: 'any', background_color: '#0d0d0d', theme_color: '#0d0d0d',
  icons: [
    { src: `icon-192${SUFFIX}.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `icon-512${SUFFIX}.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: `icon-maskable-512${SUFFIX}.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2));
console.log(`icônes Road2Fit (R, haltère, route) ok ; fichiers de travail : ${TMP}`);
