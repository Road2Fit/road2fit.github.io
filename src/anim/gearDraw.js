// Décor et charges (4.68) : tubes d'acier, bancs capitonnés, piles de plaques, caisses en bois, disques en caoutchouc…
// Tout est en px de la scène (sol = 200). Mêmes « formes » qu'avant dans les scènes (kit.js), dessin entièrement refait.
import { P, blend, circ, curve, mul, r, rot } from './svg';

const STEEL = '#8d96a8';
const line = (a, b, c, w, x = '') => `<path d="M${r(a[0])} ${r(a[1])}L${r(b[0])} ${r(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${x ? ' ' + x : ''}/>`;
const nrm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (n[1] > 0.02 || (Math.abs(n[1]) <= 0.02 && n[0] > 0)) n = [-n[0], -n[1]]; return n; }; // côté éclairé : en haut, sinon à gauche
const off = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k];

/** Tube d'acier : corps + reflet. */
function tube(a, b, w, c = '#5d6677') {
  if (w <= 2) return line(a, b, c, w);
  const n = nrm(a, b);
  return line(a, b, mul(c, 0.62), w + 0.6) + line(off(a, n, w * 0.08), off(b, n, w * 0.08), c, w * 0.76) + line(off(a, n, w * 0.24), off(b, n, w * 0.24), blend(c, '#ffffff', 0.45), Math.max(0.7, w * 0.2));
}
/** Coussin capitonné. */
function cushion(a, b, w, c = '#46506a') {
  const n = nrm(a, b); const k = 0.18;
  const A = [a[0] + (b[0] - a[0]) * 0.02, a[1] + (b[1] - a[1]) * 0.02];
  return line(a, b, '#14171f', w + 1) + line(a, b, c, w - 0.6) + line(off(a, n, -w * 0.26), off(b, n, -w * 0.26), mul(c, 0.68), w * 0.36) + line(off(A, n, w * k), off(b, n, w * k), blend(c, '#ffffff', 0.3), w * 0.16) + line(off(a, n, -w * 0.06), off(b, n, -w * 0.06), '#ff5c3a', 0.7, 'opacity=".75"');
}
/** Disque de fonte vu de côté (bord caoutchouc, moyeu en acier). */
export function disc(p, rr, c = '#2c313d', x = '') {
  return `<g${x ? ' ' + x : ''}>${circ(p, rr, '#12151c')}${circ(p, rr - 0.7, c)}<circle cx="${r(p[0])}" cy="${r(p[1])}" r="${r(rr * 0.83)}" fill="none" stroke="#ff5c3a" stroke-width="${r(rr * 0.07)}"/><circle cx="${r(p[0])}" cy="${r(p[1])}" r="${r(rr * 0.6)}" fill="${mul(c, 0.72)}" stroke="${blend(c, '#ffffff', 0.18)}" stroke-width=".7"/>${circ(p, rr * 0.3, STEEL)}${circ(p, rr * 0.17, '#e6eaf2')}<path d="${arc(p, rr * 0.93, 200, 285)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/></g>`;
}
const arc = (p, R, a, b) => { const q = d => { const o = (d * Math.PI) / 180; return `${r(p[0] + Math.cos(o) * R)} ${r(p[1] + Math.sin(o) * R)}`; }; return `M${q(a)}A${r(R)} ${r(R)} 0 0 1 ${q(b)}`; };
/** Tête d'haltère vue de bout : hexagone. */
function hex(p, rr) {
  const pts = k => [0, 60, 120, 180, 240, 300].map(d => { const o = ((d + 30) * Math.PI) / 180; return `${r(p[0] + Math.cos(o) * rr * k)},${r(p[1] + Math.sin(o) * rr * k)}`; }).join(' ');
  return `<polygon points="${pts(1.12)}" fill="#2c313d" stroke="#12151c" stroke-width=".8" stroke-linejoin="round"/><polygon points="${pts(0.76)}" fill="#3d4454" stroke="#596172" stroke-width=".6"/>${circ(p, rr * 0.3, STEEL)}${circ(p, rr * 0.15, '#e6eaf2')}`;
}
/** Haltère vu de côté (horizontal, ou tourné de `ang` degrés). */
export function dumbbell(p, rr, ang = 0) {
  const q = v => { const o = rot(v, ang); return [p[0] + o[0], p[1] + o[1]]; }; const L = rr * 1.75;
  const head = (x0, x1, h) => P(curve([q([x0, -h]), q([x1, -h]), q([x1, h]), q([x0, h])], true, 0.05), '#2c313d', 'stroke="#12151c" stroke-width=".7"') + P(curve([q([x0 + 0.6, -h + 0.8]), q([x1 - 0.6, -h + 0.8]), q([x1 - 0.6, -h * 0.35]), q([x0 + 0.6, -h * 0.35])], true, 0.05), '#4a5264');
  return line(q([-L, 0]), q([L, 0]), STEEL, 2.4) + head(-L, -L * 0.52, rr * 0.82) + head(L * 0.52, L, rr * 0.82);
}
/** Caisse en bois (box jump, step-up). */
export function woodBox(x, y, w, h) {
  const d = Math.min(4, w * 0.07); const t = y; let s = `<path d="M${r(x + d)} ${r(t - 3.2)}H${r(x + w + d)}L${r(x + w)} ${t}H${x}Z" fill="#edc48f"/><path d="M${x + w} ${t}L${r(x + w + d)} ${r(t - 3.2)}V${r(t + h - 3.2)}L${x + w} ${t + h}Z" fill="#79502b"/><rect x="${x}" y="${t}" width="${w}" height="${h}" fill="url(#r2f-wd)"/><path d="M${x} ${t + 0.5}H${x + w}" stroke="#f6d9ae" stroke-width=".9"/>`;
  const n = Math.max(1, Math.floor(h / 9));
  for (let i = 0; i < n; i++) { const yy = t + (h * (i + 0.7)) / n; s += `<path d="M${r(x + 2)} ${r(yy)}C${r(x + w * 0.3)} ${r(yy - 2)} ${r(x + w * 0.65)} ${r(yy + 2.4)} ${r(x + w - 2)} ${r(yy - 0.4)}" fill="none" stroke="#8a5a30" stroke-width=".5" opacity=".4"/>`; }
  if (h > 22 && w > 30) s += `<rect x="${r(x + w / 2 - 8)}" y="${r(t + h * 0.24)}" width="16" height="5.6" rx="2.8" fill="#3a2413"/>`;
  if (h > 12) s += [[3.4, 3.4], [w - 3.4, 3.4], [3.4, h - 3.6], [w - 3.4, h - 3.6]].map(([a, b]) => circ([x + a, t + b], 1, '#6b4524')).join('');
  return s;
}

const FRAME = '#5d6677';
export function fixed(e) {
  switch (e.k) {
    case 'pad': return cushion(e.a, e.b, e.w || 9, e.dark ? '#363d50' : undefined);
    case 'line': return e.dash ? line(e.a, e.b, e.c || FRAME, e.w || 3, `stroke-dasharray="${e.dash}"`) : tube(e.a, e.b, e.w || 3, e.c && e.c !== '#334155' ? e.c : FRAME);
    case 'wood': return woodBox(e.x, e.y, e.w, e.h);
    case 'mat': return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${Math.min(3, e.h / 2)}" fill="#2f4a78"/><rect x="${e.x + 1}" y="${e.y}" width="${e.w - 2}" height="1.6" rx=".8" fill="#5f86c8"/>`;
    case 'rect': {
      const c = e.c || FRAME; const rx = e.r === undefined ? 2 : e.r; const hl = Math.min(1.8, e.h * 0.25);
      return `<g opacity="${e.o || 1}"><rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${rx}" fill="${c}"/><rect x="${e.x}" y="${r(e.y + e.h * 0.55)}" width="${e.w}" height="${r(e.h * 0.45)}" rx="${rx}" fill="#070a18" opacity=".22"/><rect x="${r(e.x + 1)}" y="${r(e.y + 0.4)}" width="${r(Math.max(0, e.w - 2))}" height="${r(hl)}" rx="${r(hl / 2)}" fill="#fff" opacity=".26"/></g>`;
    }
    case 'circle': return !e.fill || e.fill === 'none' ? `<circle cx="${e.c[0]}" cy="${e.c[1]}" r="${e.r}" fill="none" stroke="${e.stroke || FRAME}" stroke-width="${e.w || 2}"/>` : e.r >= 9 ? disc(e.c, e.r, blend(e.fill, '#1b1f29', 0.45)) : roller(e.c, e.r);
    case 'pulley': { const R = e.r || 6; return circ(e.c, R + 0.6, '#12151c') + circ(e.c, R, '#717a8c') + circ(e.c, R * 0.72, '#3a4152') + [0, 60, 120].map(a => { const o = rot([R * 0.66, 0], a); return line([e.c[0] - o[0], e.c[1] - o[1]], [e.c[0] + o[0], e.c[1] + o[1]], '#717a8c', 0.9); }).join('') + circ(e.c, R * 0.27, '#e6eaf2'); }
    case 'stack': {
      const n = e.n || 8; const hh = e.h / n; const sel = e.sel === undefined ? 2 : e.sel; let s = `<rect x="${e.x - 3}" y="${e.y - 6}" width="${e.w + 6}" height="${e.h + 10}" rx="2.4" fill="#1a1e27" stroke="${FRAME}" stroke-width="1.8"/>`;
      s += [0.27, 0.73].map(k => `<path d="M${r(e.x + e.w * k)} ${e.y - 5}V${e.y + e.h}" stroke="#aab2c2" stroke-width="1.1"/>`).join('');
      for (let k = 0; k < n; k++) s += `<rect x="${e.x + 0.6}" y="${r(e.y + k * hh + 0.6)}" width="${e.w - 1.2}" height="${r(hh - 1.3)}" rx="1.2" fill="${k <= sel ? '#4b5468' : '#343b4a'}"/><rect x="${e.x + 1.4}" y="${r(e.y + k * hh + 0.9)}" width="${e.w - 2.8}" height="1" rx=".5" fill="#fff" opacity="${k <= sel ? 0.3 : 0.14}"/>`;
      const y = e.y + sel * hh + hh / 2; // broche sur la plaque choisie
      return s + `<circle cx="${r(e.x + e.w / 2)}" cy="${r(y)}" r="1.5" fill="#12151c"/><path d="M${r(e.x + e.w / 2)} ${r(y)}H${r(e.x + e.w + 3.4)}" stroke="#ffd34d" stroke-width="1.8" stroke-linecap="round"/>${circ([e.x + e.w + 4.4, y], 2, '#ffd34d')}`;
    }
    case 'swiss': return swiss(e.c, e.r || 26);
    default: return '';
  }
}
/** Ballon de gym (swiss ball). */
function swiss(p, R) { return circ(p, R + 0.6, '#0f2a3a') + circ(p, R, '#2f7fa8') + circ([p[0] - R * 0.24, p[1] - R * 0.28], R * 0.62, '#56a8cf', 'opacity=".55"') + [0.42, 0.72].map(k => `<ellipse cx="${r(p[0])}" cy="${r(p[1])}" rx="${r(R * k)}" ry="${r(R * 0.97)}" fill="none" stroke="#1d5c7d" stroke-width=".8" opacity=".6"/>`).join(''); }
/** Bande élastique (ou serviette) tendue entre deux points : plus elle est étirée, plus elle est fine. */
function ribbon(a, b, w, c) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.max(0.6, Math.min(1, 1.15 - l / 260)); return line(a, b, mul(c, 0.42), w * k + 1.3) + line(a, b, c, w * k) + line(a, b, blend(c, '#ffffff', 0.5), w * k * 0.28); }
const BAND = '#f2a33a';
/** Boudin de mousse vu de bout. */
export function roller(p, R) { return circ(p, R + 0.5, '#14171f') + circ(p, R, '#46506a') + circ([p[0] - R * 0.2, p[1] - R * 0.22], R * 0.55, '#5f6b8a') + circ(p, R * 0.26, '#c9d0dd'); }

const at = (e, j) => { const p0 = j[e.at || 'wrist'] || j.wrist; return e.k === 'padAt' ? p0 : [p0[0] + (e.dx || 0), p0[1] + (e.dy || 0)]; };
/** Passe derrière le bras proche : câbles, bras de machine, coussins mobiles. */
export const isBehind = e => ['cable', 'lever', 'strap', 'seg', 'padAt', 'tilt', 'bar', 'post', 'band', 'trx', 'towel', 'lm', 'swissF', 'slider'].includes(e.k);
export function follow(e, j) {
  const p = at(e, j);
  switch (e.k) {
    case 'plate': return disc(p, e.r || 13, '#2c313d', 'opacity=".93"');
    case 'db': return e.h !== undefined ? dumbbell(p, e.r || 7, e.h) : hex(p, e.r || 7);
    case 'ball': { const R = e.r || 10; return circ(p, R + 0.5, '#12151c') + circ(p, R, '#343b4b') + circ([p[0] - R * 0.26, p[1] - R * 0.3], R * 0.6, '#566079', 'opacity=".6"') + `<path d="M${r(p[0] - R * 0.94)} ${r(p[1] - R * 0.3)}Q${r(p[0])} ${r(p[1] + R * 0.2)} ${r(p[0] + R * 0.94)} ${r(p[1] - R * 0.3)}L${r(p[0] + R * 0.94)} ${r(p[1] + R * 0.3)}Q${r(p[0])} ${r(p[1] + R * 0.8)} ${r(p[0] - R * 0.94)} ${r(p[1] + R * 0.3)}Z" fill="#ff5c3a"/>`; }
    case 'grip': return tube([p[0] - (e.w || 6), p[1]], [p[0] + (e.w || 6), p[1]], 3.4, '#aab2c2'); // poignée vue de face
    case 'gripV': return tube([p[0], p[1] - (e.w || 6)], [p[0], p[1] + (e.w || 6)], 3.4, '#aab2c2');
    case 'strap': return line(e.from, [p[0], p[1] - (e.r || 9)], '#10131a', 3.6) + line(e.from, [p[0], p[1] - (e.r || 9)], '#c9a24a', 2.4) + `<circle cx="${r(p[0])}" cy="${r(p[1] - (e.r || 9) + 1.5)}" r="${e.r || 9}" fill="none" stroke="#79502b" stroke-width="3.4"/><circle cx="${r(p[0])}" cy="${r(p[1] - (e.r || 9) + 1.5)}" r="${e.r || 9}" fill="none" stroke="#d8a56b" stroke-width="2.2"/>`; // anneau de gymnastique et sa sangle
    case 'wheel': return circ(p, 10.5, '#12151c') + circ(p, 9.8, '#2c313d') + circ(p, 7, '#ff5c3a') + circ(p, 5.6, '#3a4152') + circ(p, 2.4, '#e6eaf2'); // roue abdominale
    case 'sack': if (e.end) return P(curve([[p[0] - 11, p[1] - 6], [p[0], p[1] - 10], [p[0] + 11, p[1] - 6], [p[0] + 12, p[1] + 4], [p[0], p[1] + 9], [p[0] - 12, p[1] + 4]]), '#b08a55', 'stroke="#3b2a14" stroke-width=".9"') + circ([p[0], p[1] - 0.5], 5, '#8a6a3c') + circ([p[0], p[1] - 0.5], 2, '#5a4222'); return P(curve([[p[0] - 25, p[1] - 5], [p[0] - 10, p[1] - 9], [p[0] + 12, p[1] - 8], [p[0] + 25, p[1] - 3], [p[0] + 24, p[1] + 5], [p[0] + 8, p[1] + 8], [p[0] - 12, p[1] + 7], [p[0] - 25, p[1] + 4]]), '#b08a55', 'stroke="#3b2a14" stroke-width=".9"') + P(curve([[p[0] - 24, p[1] + 1], [p[0], p[1] + 4], [p[0] + 23, p[1] + 2], [p[0] + 8, p[1] + 8], [p[0] - 12, p[1] + 7]]), '#7d5e34') + [-13, 13].map(d => line([p[0] + d, p[1] - 8], [p[0] + d, p[1] + 7], '#5a4222', 1.8)).join(''); // sac de sable
    case 'handle': return circ(p, 3.4, '#12151c') + circ(p, 2.8, '#aab2c2') + circ([p[0] - 0.7, p[1] - 0.7], 1.2, '#eef1f6');
    case 'cable': return e.dash ? line(e.from, p, '#cbd5e1', 1.3, `stroke-dasharray="${e.dash}"`) : line(e.from, p, '#10131a', 2.2) + line(e.from, p, '#c9d0dd', 1.1);
    case 'lever': return tube(e.pivot, p, e.w || 7, '#717a8c') + circ(e.pivot, 4.4, '#12151c') + circ(e.pivot, 3.6, '#5d6677') + circ(e.pivot, 1.5, '#e6eaf2');
    case 'seg': { const a = j[e.a]; const b = j[e.b]; const A = [a[0] + (e.dx || 0), a[1] + (e.dy || 0)]; const B = [b[0] + (e.dx || 0), b[1] + (e.dy || 0)]; return (e.w || 9) >= 6 ? cushion(A, B, e.w || 9, e.c) : tube(A, B, e.w, e.c || '#717a8c'); }
    case 'padAt': { const x = p[0] + (e.dx || 0); const y = p[1] + (e.dy || 0); const w = e.w || 20; const h = e.h || 6; return w >= h ? cushion([x + h / 2, y + h / 2], [x + w - h / 2, y + h / 2], h) : cushion([x + w / 2, y + w / 2], [x + w / 2, y + h - w / 2], w); }
    case 'tilt': { const a = (e.ang * Math.PI) / 180; const u = [(Math.cos(a) * e.len) / 2, (Math.sin(a) * e.len) / 2]; return cushion([p[0] - u[0], p[1] - u[1]], [p[0] + u[0], p[1] + u[1]], e.w || 8); }
    case 'bar': return tube(e.a, e.b, 3, '#aab2c2');
    // ---- bibliothèque de mouvements (4.69) ----
    case 'kb': { // kettlebell : anse dans la main, boule en (bx, by)
      const R = e.r || 8.5; let b = [p[0] + (e.bx === undefined ? 0 : e.bx), p[1] + (e.by === undefined ? R + 6 : e.by)]; if (e.along) { const w = Math.hypot(p[0] - j.elbow[0], p[1] - j.elbow[1]) || 1; const d = [(p[0] - j.elbow[0]) / w, (p[1] - j.elbow[1]) / w]; const up = e.along === 'rack' ? Math.min(1, Math.max(0, (0.35 - d[1]) / 0.7)) : 0; b = [p[0] + d[0] * (R + 6) * (1 - up) - 10 * up, p[1] + d[1] * (R + 6) * (1 - up) + 7 * up]; } const l = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1; const u = [(b[0] - p[0]) / l, (b[1] - p[1]) / l]; const n = [-u[1], u[0]];
      const q = (k, m) => [p[0] + n[0] * k + u[0] * m, p[1] + n[1] * k + u[1] * m]; const a = [q(-5.4, l - R * 0.55), q(-5, 1), q(-2.6, -1.4), q(2.6, -1.4), q(5, 1), q(5.4, l - R * 0.55)];
      const arch = (w, c) => `<polyline points="${a.map(v => v.map(r).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
      return arch(4, '#12151c') + arch(2.8, '#7d8698') + circ(b, R + 0.5, '#12151c') + circ(b, R, '#2c313d') + circ([b[0] - R * 0.28, b[1] - R * 0.3], R * 0.5, '#596172', 'opacity=".55"') + `<circle cx="${r(b[0])}" cy="${r(b[1])}" r="${r(R * 0.62)}" fill="none" stroke="#ff5c3a" stroke-width="1.1"/>`;
    }
    case 'band': { const f = e.fromAt ? [j[e.fromAt][0] + (e.fdx || 0), j[e.fromAt][1] + (e.fdy || 0)] : e.from; return ribbon(f, p, e.w || 3.2, e.c || BAND) + (e.via ? ribbon(f, e.via, e.w || 3.2, e.c || BAND) : ''); }
    case 'towel': return ribbon(e.fromAt ? j[e.fromAt] : e.from, p, 4.4, '#dfe6f2');
    case 'loop': { const a = e.ang === undefined ? 90 : e.ang; const o = rot([e.r || 7, 0], a); return ribbon([p[0] - o[0], p[1] - o[1]], [p[0] + o[0], p[1] + o[1]], 3.6, BAND); } // mini-bande autour d'une jambe, de profil
    case 'trx': { const l = Math.hypot(p[0] - e.from[0], p[1] - e.from[1]) || 1; const u = [(p[0] - e.from[0]) / l, (p[1] - e.from[1]) / l]; const q = [p[0] - u[0] * 9, p[1] - u[1] * 9]; const n = [-u[1] * 5, u[0] * 5];
      return line(e.from, q, '#10131a', 3) + line(e.from, q, '#ffd34d', 1.7) + [1, -1].map(k => line(q, [p[0] + n[0] * k, p[1] + n[1] * k], '#10131a', 1.7)).join('') + tube([p[0] - n[0], p[1] - n[1]], [p[0] + n[0], p[1] + n[1]], 3.6, '#3a4152') + circ(e.from, 3, '#aab2c2'); }
    case 'lm': { const l = Math.hypot(p[0] - e.pivot[0], p[1] - e.pivot[1]) || 1; const k = (l + (e.ext === undefined ? 16 : e.ext)) / l; const q = [e.pivot[0] + (p[0] - e.pivot[0]) * k, e.pivot[1] + (p[1] - e.pivot[1]) * k]; const m = (l - (e.back || 0)) / l; const d0 = e.back ? [e.pivot[0] + (p[0] - e.pivot[0]) * m, e.pivot[1] + (p[1] - e.pivot[1]) * m] : q; return tube(e.pivot, q, 4, '#aab2c2') + `<rect x="${r(e.pivot[0] - 7)}" y="${r(e.pivot[1] - 4)}" width="14" height="8" rx="2" fill="#363d50"/>` + disc(d0, e.r || 11); } // landmine : barre posée dans un pivot au sol
    case 'slider': return `<ellipse cx="${r(p[0])}" cy="198.6" rx="${e.r || 10}" ry="2.2" fill="#12151c"/><ellipse cx="${r(p[0])}" cy="198" rx="${(e.r || 10) - 0.8}" ry="1.5" fill="#ff5c3a"/>`;
    case 'dbTurn': { const u = [j.wrist[0] - j.elbow[0], j.wrist[1] - j.elbow[1]]; const v = [j.fist[0] - j.wrist[0], j.fist[1] - j.wrist[1]]; const t = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 6; const L = 15 * Math.cos(t); return tube([p[0], p[1] - L], [p[0], p[1] + L], 3, '#aab2c2') + hex([p[0], p[1] - L], 6.5) + hex([p[0], p[1] + L], 6.5); } // haltère qui tourne avec l'avant-bras
    case 'dbYaw': { const d = j.shoulder[0] > j.hip[0] ? 1 : -1; const x = Math.cos((j.turn * Math.PI) / 180) * 15 * d; return tube([p[0] - x, p[1]], [p[0] + x, p[1]], 3.4, '#aab2c2') + hex([p[0] - x, p[1]], 7) + hex([p[0] + x, p[1]], 7) + circ([p[0] + x, p[1]], 2.8, '#ff5c3a'); } // haltère vu de face, avant-bras à la verticale (turn : 0 = paume vers le haut, pouce dehors ; 180 = paume vers le bas) ; repère orange côté pouce
    case 'dbSpin': { const t = (j.turn * Math.PI) / 180; const u = [Math.cos(t) * 17, -Math.sin(t) * 17]; return tube([p[0] - u[0], p[1] - u[1]], [p[0] + u[0], p[1] + u[1]], 3.4, '#aab2c2') + hex([p[0] - u[0], p[1] - u[1]], 7.5) + hex([p[0] + u[0], p[1] + u[1]], 7.5) + circ([p[0] + u[0], p[1] + u[1]], 3, '#ff5c3a'); } // haltère vu dans l'axe de l'avant-bras (turn : 0 = pouce dehors, 180 = pouce dedans) ; repère orange côté pouce
    case 'swissF': return swiss(p, e.r || 24);
    case 'pack': return P(curve([[p[0] - 9, p[1] + 3], [p[0], p[1]], [p[0] + 9, p[1] + 3], [p[0] + 11, p[1] + 22], [p[0], p[1] + 25], [p[0] - 11, p[1] + 22]]), '#3b6fb0', 'stroke="#14233b" stroke-width="1"') + P(curve([[p[0] - 6, p[1] + 12], [p[0] + 6, p[1] + 12], [p[0] + 6, p[1] + 21], [p[0] - 6, p[1] + 21]]), '#2b5488') + line([p[0] - 3, p[1] + 1], [p[0] + 3, p[1] + 1], '#14233b', 2.4);
    case 'stick': return tube([p[0] - (e.len || 40), p[1]], [p[0] + (e.len || 40), p[1]], 3, '#d8a56b');
    default: return '';
  }
}
/** Trap bar vue de face : cadre autour des jambes, poignées sur les côtés, disques au bout. */
export function hexbar(e, L, R) {
  const y = R.wrist[1] + 4; const [a, b] = [L.wrist[0], R.wrist[0]]; const d = 9;
  const frame = [[a - d, y], [a + 6, y + 7], [b - 6, y + 7], [b + d, y]]; let s = '';
  for (let i = 0; i < 3; i++) s += tube(frame[i], frame[i + 1], 3.2, '#8d96a8');
  s += [[a, -1], [b, 1]].map(([x, k]) => tube([x + k * 7, y], [x + k * 24, y], 3.2, '#aab2c2') + tube([x - 5, y - 4], [x + 5, y - 4], 3.2, '#aab2c2') + plateEdge(x + k * 15, y, e.r || 15, k)).join('');
  return s;
}
/** Disques vus par la tranche. */
function plateEdge(x, y, h, d) {
  return [[d * 6, h * 0.78, 5], [0, h, 6.4]].map(([dx, hh, w]) => `<rect x="${r(x + dx - w / 2)}" y="${r(y - hh)}" width="${w}" height="${r(hh * 2)}" rx="2" fill="#2c313d" stroke="#12151c" stroke-width=".6"/><rect x="${r(x + dx - w / 2 + 0.8)}" y="${r(y - hh + 1.4)}" width="1.3" height="${r(hh * 2 - 2.8)}" rx=".6" fill="#fff" opacity=".28"/><rect x="${r(x + dx - w / 2)}" y="${r(y - hh * 0.8)}" width="${w}" height="1.6" fill="#ff5c3a"/><rect x="${r(x + dx - w / 2)}" y="${r(y + hh * 0.8 - 1.6)}" width="${w}" height="1.6" fill="#ff5c3a"/>`).join('') + `<rect x="${r(x - d * 5 - 1.4)}" y="${r(y - 3)}" width="2.8" height="6" rx=".9" fill="${STEEL}"/>`;
}
/** Barre vue de face, avec ses disques. */
export function hbar(e, L, R) {
  const k = e.at || 'wrist'; const y = Math.min(L[k][1], R[k][1]) + (e.dy || 0); const x1 = L[k][0] - (e.ext || 16); const x2 = R[k][0] + (e.ext || 16); let s = tube([x1 - (e.plates === false ? 0 : 12), y], [x2 + (e.plates === false ? 0 : 12), y], 3, '#aab2c2');
  if (e.cable) { const m = [(L[k][0] + R[k][0]) / 2, y]; s = line(e.cable, m, '#10131a', 2.2) + line(e.cable, m, '#c9d0dd', 1.1) + s; } // un seul câble au milieu de la barre
  if (e.plates !== false) s += plateEdge(x1, y, e.r || 12, -1) + plateEdge(x2, y, e.r || 12, 1);
  return s;
}
/** Mini-bande tendue entre les deux jambes (vue de face) : chevilles, genoux ou poignets. */
export function loopFront(e, L, R) {
  const k = e.at || 'knee'; const d = e.dy || 0;
  return ribbon([L[k][0] - (e.out === undefined ? 5 : e.out), L[k][1] + d], [R[k][0] + (e.out === undefined ? 5 : e.out), R[k][1] + d], 3.8, BAND);
}
