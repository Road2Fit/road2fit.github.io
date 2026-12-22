// Outils de dessin du personnage (4.68) : tout est du texte SVG (rapide à redessiner 20 fois par seconde).
// Unités du personnage : 100 = une cuisse ; UNIT = pixels de la scène par unité (skeleton.js : cuisse = 42 px).
export const UNIT = 0.42;
export const r = n => Math.round(n * 10) / 10;
export const rad = d => (d * Math.PI) / 180;
export const deg = a => (a * 180) / Math.PI;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const len = v => Math.hypot(v[0], v[1]);
export const norm = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l]; };
export const rot = (p, d) => { const c = Math.cos(rad(d)); const s = Math.sin(rad(d)); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
export const mix = (a, b, t) => a + (b - a) * t;
export const mixPt = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Courbe (fermée ou ouverte) qui passe par les points. */
export function curve(p, closed = true, k = 1 / 6) {
  const n = p.length;
  const g = i => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  let s = `M${r(p[0][0])} ${r(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1); const b = g(i); const c = g(i + 1); const d = g(i + 2);
    s += `C${r(b[0] + (c[0] - a[0]) * k)} ${r(b[1] + (c[1] - a[1]) * k)} ${r(c[0] - (d[0] - b[0]) * k)} ${r(c[1] - (d[1] - b[1]) * k)} ${r(c[0])} ${r(c[1])}`;
  }
  return s + (closed ? 'Z' : '');
}
export const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}"${x ? ' ' + x : ''}/>`;
export const S = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x ? ' ' + x : ''}/>`;
export const circ = (p, rr, fill, x = '') => `<circle cx="${r(p[0])}" cy="${r(p[1])}" r="${r(rr)}" fill="${fill}"${x ? ' ' + x : ''}/>`;
/** Voile sombre : marche sur une couleur comme sur un motif (camouflage, rayures…). */
export const DARK = '#070a18';
export const shadow = (d, o = 0.3) => P(d, DARK, `opacity="${o}"`);

/** Repère d'un os : (t, w) → point ; t = le long de l'os, w > 0 = côté avant (ou l'autre côté si sgn = −1). */
export function bone(A, B, sgn = 1) {
  const d = sub(B, A); const l = len(d) || 1;
  const n = [(d[1] / l) * sgn, (-d[0] / l) * sgn];
  return (t, w) => [A[0] + d[0] * t + n[0] * w, A[1] + d[1] * t + n[1] * w];
}
export const outline = (f, prof) => curve([...prof.map(([t, a]) => f(t, a)), ...[...prof].reverse().map(([t, , b]) => f(t, -b))]);
/** Bande d'ombre du côté arrière, de k (part de la largeur) jusqu'au bord. */
export const shade = (f, prof, k = 0.35) => curve([...prof.map(([t, , b]) => f(t, -b * k)), ...[...prof].reverse().map(([t, , b]) => f(t, -b))]);
export const wAt = (prof, t) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] < t) i++; const [a, b] = [prof[i], prof[i + 1]]; const k = clamp((t - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], k), mix(a[2], b[2], k)]; };
export const slice = (prof, a, b, e = 0) => { const at = t => { const w = wAt(prof, t); return [t, w[0] + e, w[1] + e]; }; return [at(a), ...prof.filter(q => q[0] > a + 0.04 && q[0] < b - 0.04).map(q => [q[0], q[1] + e, q[2] + e]), at(b)]; };

/** Couleur multipliée canal par canal (ombres de peau, de cheveux…). */
export function mul(hex, a, b = a, c = a) {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [(n >> 16) * a, ((n >> 8) & 255) * b, (n & 255) * c].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function blend(h1, h2, t) {
  const a = parseInt(h1.slice(1), 16); const b = parseInt(h2.slice(1), 16);
  return '#' + [16, 8, 0].map(s => Math.round(mix((a >> s) & 255, (b >> s) & 255, t)).toString(16).padStart(2, '0')).join('');
}
export const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** Muscle rouge avec ses fibres ; a = effort 0…1. */
export function muscle(pts, a, fib = []) {
  if (!(a >= 0.03)) return '';
  return `<g opacity="${Math.round((0.12 + 0.88 * a) * 100) / 100}">${P(curve(pts), 'url(#r2f-m)', `stroke="#ff8a5c" stroke-width="${r(0.5 + a)}" stroke-opacity=".75"`)}${fib.map(f => S(curve(f, false), '#ffd0b0', 0.9, 'opacity=".5"')).join('')}</g>`;
}
