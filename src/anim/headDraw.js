// Tête du personnage : visage épuré, 7 coiffures, bouche qui respire, et tous les objets de tête de la boutique.
// Repère de la tête : centre du crâne = 0,0 ; y vers le bas ; de profil le visage regarde vers +x (œil en 14, −4).
// Règle : aucun objet de TÊTE ne couvre les yeux (les lunettes, si).
import { P, S, add, circ, clamp, curve, mul, r, rot } from './svg';

const HEAD_AT = [8, -36]; // centre du crâne par rapport au bas du cou
export const headPt = (N, pitch) => (x, y) => add(N, rot([x + HEAD_AT[0], y + HEAD_AT[1]], pitch));

// ---------- profil ----------
const FACE = {
  m: { sc: 1, up: [[0, -27], [10.5, -25], [17, -18], [18.8, -9], [18.4, -4], [20.4, 1], [21.8, 3.6], [20.6, 5.6], [18.8, 7]], ul: [19.4, 9.6], ll: [18.9, 12.4], chin: [[17.8, 15.4], [16.8, 19], [12.6, 21.6], [5, 19.4]], jaw: [[-3, 14], [-8.5, 7.5]] },
  f: { sc: 0.97, up: [[0, -27], [10.5, -25], [17, -18], [18.6, -9], [17.8, -4], [19.4, 0.8], [20.8, 3.2], [19.8, 5.2], [18.2, 6.6]], ul: [19.2, 9.4], ll: [18.6, 12.2], chin: [[17.2, 15], [15.8, 18.2], [11.6, 20.4], [4.5, 18]], jaw: [[-3.5, 12.8], [-8.5, 6.5]] },
};
const PULLED = [[17.6, -15.5], [14, -25], [5, -30], [-7, -30], [-18, -24], [-23.5, -12], [-21.5, 0], [-16, 7], [-11, 6], [-8.5, -1], [-2, -5], [3, -10.5], [10, -14]];
const HAIR_SIDE = {
  short: [[17.8, -16], [15, -25], [6, -30], [-6, -30.5], [-17, -25], [-23.5, -13], [-22.5, -1], [-17, 7], [-11, 6], [-8.5, -1], [-2, -4], [1.5, -10.5], [9, -14.5]],
  buzz: [[17, -16.5], [13.6, -23.6], [5, -28.4], [-6, -28.6], [-16, -23.6], [-22.2, -12.6], [-21.4, -2], [-16.4, 5], [-11, 4.5], [-8.5, -1], [-2, -5], [1.5, -11], [9, -15]],
  ponytail: PULLED, bun: PULLED,
};
const CURLS_SIDE = [[14, -23, 7.5], [5, -29, 8.5], [-6, -30.5, 9], [-17, -26, 9], [-24, -16, 8.5], [-25, -5, 8], [-20, 4, 7.5], [-13, 6, 6]];
// facteur d'agrandissement des chapeaux selon la coiffure
const HAT_FIT = { curly: 1.2, scarf: 1.1, none: 0.95, buzz: 0.97 };
export const hatFit = L => HAT_FIT[L.hairStyle] || 1;
const eyeInk = '#2a1d1a';
const lipOf = C => (C.f ? C.lip : null);

/** Ce qui passe DERRIÈRE la tête et le buste : chignon, queue de cheval, nœud du bandana. */
export function headBehind(C, L, N, pitch) {
  const H = headPt(N, pitch); const k = FACE[C.f ? 'f' : 'm'].sc; const h = (x, y) => H(x * k, y * k);
  let s = '';
  if (L.hairStyle === 'bun') s += circ(h(-25, -13), 10.5, C.hair) + S(curve([h(-31, -17), h(-26, -20), h(-20, -17)], false), C.hairS, 1.4, 'opacity=".7"');
  if (L.hairStyle === 'ponytail') {
    // la queue de cheval pend : elle part de la tête puis suit la gravité
    const root = h(-21, -13); const lean = clamp(pitch, -120, 120) * 0.35;
    const pts = [0, 1, 2, 3, 4, 5].map(i => add(root, rot([-Math.sin(i * 0.62) * 9 - i * 0.8, i * 9.5 - (i ? 5 : 0)], lean * (1 - i / 7))));
    const w = [4, 8, 9, 7.5, 5, 1];
    const n = pts.map((_, i) => { const a = pts[Math.min(5, i + 1)]; const b = pts[Math.max(0, i - 1)]; const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [(a[1] - b[1]) / l, -(a[0] - b[0]) / l]; });
    s += P(curve([...pts.map((q, i) => add(q, n[i], w[i])), ...pts.map((q, i) => add(q, n[i], -w[i])).reverse()]), C.hair)
      + [2.5, -3].map(o => S(curve(pts.slice(1, 5).map((q, i) => add(q, n[i + 1], o)), false), C.hairS, 1.5, 'opacity=".7"')).join('')
      + circ(h(-21.5, -12), 4.2, C.trim);
  }
  const it = L.items && L.items.head;
  if (it && it.kind === 'bandana') { const f = hatFit(L); const g = (x, y) => h(x * f, y * f); s += P(curve([g(-20, -9), g(-33, -7), g(-40, 1), g(-34, 2), g(-24, -4)]), it.c) + P(curve([g(-21, -8), g(-31, 1), g(-34, 11), g(-28, 9), g(-20, -2)]), mul(it.c, 0.78)); }
  return s;
}

/** Tête de profil. br = { i: bouche ouverte 0…1, e: lèvres serrées 0…1 } ; shut : yeux fermés. */
export function headSide(C, L, N, pitch, br, shut = false) {
  const F = C.f; const f = FACE[F ? 'f' : 'm']; const H = headPt(N, pitch); const k = f.sc; const h = (x, y) => H(x * k, y * k);
  const M = a => a.map(([x, y]) => h(x, y)); const q = p => add(N, rot(p, pitch)); const nk = F ? 2.8 : 0;
  const hs = L.hairStyle || 'short'; const it = L.items || {};
  // inspire : la mâchoire descend beaucoup ; souffle : lèvres serrées, un peu en avant, à peine entrouvertes
  const o = br.i; const b = br.e; const jy = 5.4 * o + 0.7 * b; const jx = -2.2 * o; const lp = 1.5 * b;
  const U = [f.ul[0] + lp - 0.5 * o, f.ul[1] - 0.7 * o]; const D = [f.ll[0] + jx + lp, f.ll[1] + jy]; const cx = 14.6 + 1.6 * b;
  let s = P(curve([q([-11 + nk, 6]), q([-10 + nk, -8]), H(-18 + nk, 2), H(0, 6), H(6, 14), q([10 - nk, -12]), q([12 - nk, 5])]), C.skin);
  s += P(curve([q([-11 + nk, 6]), q([-10 + nk, -8]), H(-18 + nk, 2), H(-6, 6), q([-3, -10]), q([-3, 6])]), C.skinS);
  s += P(curve([h(-9, 6), h(4, 15), h(11, 19.5 + jy * 0.7), q([9.6 - nk, -10 + jy * 0.35]), q([4, -7 + jy * 0.2]), q([-4, -10])]), C.skinS);
  const low = [D, ...f.chin.map(([x, y], i) => [x + jx * (i < 3 ? 1 : 0.5), y + jy * (i < 3 ? 1 : 0.55)])];
  s += P(curve(M([...f.up, U, ...low, ...f.jaw, [-18, 4], [-21.5, -6], [-16.5, -20]])), C.skin);
  // barbe (sous la bouche, elle suit la mâchoire)
  const fk = it.face && it.face.kind;
  if (fk === 'beard' || fk === 'beardLong') {
    const J = ([x, y]) => [x + (y > 11 ? jx * 0.7 : 0), y + (y > 11 ? jy : 0)];
    const bottom = fk === 'beard' ? [[18.6, 17], [16.5, 22.5], [10, 25], [2, 21]] : [[18.8, 17], [18, 27], [12, 41], [6, 36], [1, 23]];
    s += P(curve(M([[-7.6, -1], [-4, 1.5], [0, 6.5], [6, 9.5], [12.5, 13], [15.6, 14.6], ...bottom, [-4.5, 12.5], [-8.4, 6]].map(J))), C.hair);
    if (fk === 'beardLong') s += [[9, 24], [5, 22]].map(([x, y]) => S(curve(M([[x, y], [x + 1.6, y + 6], [x + 2.4, y + 11]].map(J)), false), C.hairS, 1.3)).join('');
  }
  // bouche
  const dark = '#47151b'; const col = lipOf(C) || C.line;
  if (o > 0.05) {
    s += P(curve(M([[U[0] - 0.3, U[1] + 0.5], [cx + 0.6, U[1] + 1.2], [cx - 0.6, U[1] + 1.6 + jy * 0.42], [cx + 1 + jx * 0.4, D[1] - 0.3], [D[0] - 0.2, D[1] - 0.2]]), true, 0.14), dark);
    if (o > 0.35) s += P(curve(M([[U[0] - 0.8, U[1] + 0.8], [cx + 1.6, U[1] + 1.3], [cx + 1.8, U[1] + 2.5], [U[0] - 1, U[1] + 2.4]]), true, 0.1), '#fff', `opacity="${r(0.9 * o)}"`) + P(curve(M([[D[0] - 1, D[1] - 0.7], [cx + 2.2 + jx * 0.3, D[1] - 1.4], [cx + 1.8 + jx * 0.3, D[1] - 0.3], [D[0] - 1, D[1] - 0.1]])), '#d8606a');
  } else s += S(curve(M([[U[0] - 0.2, (U[1] + D[1]) / 2 + 0.1], [cx + 2.6, (U[1] + D[1]) / 2 + 0.4], [cx + 1, (U[1] + D[1]) / 2 + (b > 0.1 ? 0.4 : -0.1)]]), false), b > 0.1 ? dark : C.line, r(b > 0.1 ? 1 + 0.5 * b : 1.2), b < 0.1 ? 'opacity=".8"' : '');
  if (F) {
    const tight = 1 - 0.3 * b;
    s += P(curve(M([[U[0] - 0.1, U[1] - 1.4], [U[0] + 0.5, U[1] + 0.3], [U[0] - 0.5, U[1] + 0.8], [cx + 1.2, U[1] + 1.5], [cx + 3, U[1] - 0.1]]), true, 0.13), col);
    s += P(curve(M([[D[0] - 0.3, D[1] - 0.5], [D[0] + 0.5, D[1] + 0.5], [D[0] - 0.7, D[1] + 1.7 * tight], [cx + 2.6 + jx * 0.5, D[1] + 1.1], [cx + 1 + jx * 0.4, D[1] - 0.4 - 0.4 * o]]), true, 0.13), col);
  }
  if (fk) s += P(curve(M([[U[0] - 0.4, U[1] - 3.2], [U[0] + 0.7, U[1] - 0.9], [15.5, 9.8], [10.2, 12.4], [12.4, 8.2]]), true, 0.14), C.hair);
  // cheveux
  if (hs === 'curly') s += P(curve(M(HAIR_SIDE.short)), C.hair) + CURLS_SIDE.map(([x, y, w]) => circ(h(x, y), w, C.hair)).join('') + [[4, -28], [-8, -27], [-19, -18], [-20, -5], [-6, -19]].map(([x, y]) => S(curve(M([[x - 3.5, y + 1], [x, y - 3], [x + 3.5, y + 1]]), false), C.hairS, 1.4, 'opacity=".75"')).join('');
  else if (hs === 'scarf') {
    // foulard : il couvre les cheveux, l'oreille et le cou, et laisse le visage dégagé
    s += P(curve([...M([[15.6, -19], [9, -29], [-4, -32.5], [-17, -27], [-25.5, -13], [-24.5, 2], [-20, 14]]), H(-21, 27), q([-15, 4]), q([-6, 8]), q([6, 7]), q([13, 1]), H(8, 26), ...M([[10, 21.5 + jy], [3, 17], [-1.5, 7], [-1, -5], [4, -14], [11, -17.5]])]), C.hair);
    s += S(curve(M([[-3, -29], [-13, -15], [-13, 2], [-6, 16]]), false), C.hairS, 1.8, 'opacity=".7"') + S(curve([...M([[-20, 8]]), q([-9, -4]), q([7, -2])], false), C.hairS, 1.8, 'opacity=".7"');
  } else if (HAIR_SIDE[hs]) s += P(curve(M(HAIR_SIDE[hs]), true, 0.15), C.hair, hs === 'buzz' ? 'opacity=".6"' : '');
  if (hs !== 'scarf') {
    s += P(curve(M([[-9, -5.5], [-5, -7.5], [-1.8, -4], [-3.2, 1.5], [-6, 5.4], [-8.4, 2]])), C.skin) + S(curve(M([[-7, -3.4], [-4.8, -4.6], [-4, -2.2], [-5.6, 1]]), false), C.skinS, 1.1);
    if (F) s += circ(h(-6.4, 6.4), 1.2, '#ffe08a');
  }
  // œil et sourcil
  const up = -0.5 * o; const brow = hs === 'none' || hs === 'scarf' ? C.browAlt : C.hair;
  s += S(curve(M(shut ? [[11.2, -3.6], [13.6, -2.6], [16, -3.6]] : [[14, -5.4], [14.2, -3.8], [14, -2.6]]), false), eyeInk, shut ? 1.5 : 2.1)
    + (F && !shut ? S(curve(M([[13.8, -5.4], [12.8, -5.9], [11.8, -6.8]]), false), eyeInk, 1.1) : '')
    + S(curve(M([[16.8, -9.4 + up], [13.6, -10.2 + up], [10.6, -9.2 + up]]), false), brow, F ? 1.2 : 1.8);
  return s + eyesSide(it.eyes, M, h) + hatSide(L, it.head, h);
}

function eyesSide(e, M, h) {
  if (!e) return '';
  if (e.kind === 'sunglasses') return S(curve(M([[-6, -4.5], [9, -6]]), false), e.c, 2) + P(curve(M([[9, -7.6], [14, -8.8], [18.9, -8], [19.2, -3.4], [15.4, 0.6], [10.8, -0.6]])), e.c) + S(curve(M([[11.6, -5.6], [14, -6.6]]), false), '#fff', 1.2, 'opacity=".5"');
  if (e.kind === 'sportGlasses') return S(curve(M([[-6, -5], [8, -6]]), false), '#1f2328', 2.4) + P(curve(M([[7, -9], [14, -10], [20.6, -9], [20.8, -2.6], [15, 0.6], [8, -1.4]]), true, 0.12), e.c, 'opacity=".92"') + S(curve(M([[10, -6.4], [17, -7.2]]), false), e.c2, 1.6);
  return S(curve(M([[-6, -4.5], [8, -5]]), false), e.c, 1.4) + circ(h(14, -4), 5.8, '#ffffff', `fill-opacity=".14" stroke="${e.c}" stroke-width="1.6"`);
}

function hatSide(L, it, h0) {
  if (!it) return '';
  const f = hatFit(L); const h = (x, y) => h0((x + 3) * f - 3, (y + 8) * f - 8 - (f - 1) * 6); const M = a => a.map(([x, y]) => h(x, y));
  const dome = top => M([[18.6, -14.5], [16.5, -24], [6, top + 1.5], [-6, top], [-18, -27.5], [-25.6, -14], [-24.6, -5], [-12, -8.6], [4, -13]]);
  const k = it.kind;
  if (k === 'band') return (it.glow ? S(curve(M([[18, -14.5], [2, -16.5], [-24, -7]]), false), it.c, 12, 'opacity=".3"') : '') + S(curve(M([[17.8, -14.6], [2, -16.6], [-23.4, -7.4]]), false), it.c, 6.4, 'stroke-linecap="butt"') + S(curve(M([[17.8, -16], [2, -18], [-23.6, -8.8]]), false), '#fff', 1, 'opacity=".25"');
  if (k === 'cap') return P(curve(dome(-34)), it.c) + P(curve(M([[13, -17.5], [28, -16.6], [41, -11.4], [40.4, -8.8], [27, -12], [13, -12.8]])), it.c2) + S(curve(M([[-5, -33.5], [-3, -22], [-6, -10]]), false), it.c2, 1.4) + circ(h(-5, -34), 2, it.c2);
  if (k === 'capBack') return P(curve(M([[-19, -12.5], [-32, -8], [-42, -1], [-41, 2], [-30, -2.4], [-19, -5]])), it.c2) + P(curve(dome(-34)), it.c) + S(curve(M([[-5, -33.5], [-3, -22], [-4, -11]]), false), it.c2, 1.4);
  if (k === 'beanie') return P(curve(dome(-39)), it.c) + [-14, -5, 4].map(x => S(curve(M([[x * 0.7 - 2, -36], [x, -26], [x * 1.05, -18]]), false), it.c2, 1.5)).join('') + S(curve(M([[17.4, -15.4], [2, -17], [-23.6, -7.6]]), false), it.c2, 9);
  if (k === 'bob') return P(curve(dome(-35)), it.c) + P(curve(M([[-34, 0.5], [-25, -9.5], [0, -15.5], [19, -18], [33, -13.4], [32, -10.4], [16, -12], [-4, -9.4], [-32, 3.4]])), it.c2) + S(curve(M([[17, -19], [0, -18.5], [-24, -11.5]]), false), it.c2, 1.4);
  if (k === 'bandana') return P(curve(dome(-32.5)), it.c) + [[8, -21], [-1, -25], [-10, -20], [-18, -14], [2, -17]].map(([x, y]) => circ(h(x, y), 1.9, it.c2)).join('') + S(curve(M([[18, -14.4], [2, -14.4], [-24, -6]]), false), mul(it.c, 0.72), 1.6);
  if (k === 'headphones') return S(curve(M([[-6, -4], [-8, -22], [-5, -33]]), false), it.c, 5.4) + circ(h(-6, -1), 10.6, it.c) + circ(h(-6, -1), 7, mul(it.c, 0.75)) + circ(h(-6, -1), 4.6, it.c2);
  if (k === 'crown') return P(curve(M([[-17, -25], [-19, -42], [-10, -34], [-1, -47], [8, -34.5], [16, -42], [14.6, -24.5], [-1, -28]]), true, 0.02), it.c, `stroke="${it.c2}" stroke-width="1.4" stroke-linejoin="round"`) + [[-10, -30], [-1, -32], [8, -30]].map(([x, y], i) => circ(h(x, y), 2, ['#ef4444', '#38bdf8', '#ef4444'][i])).join('');
  return '';
}

// ---------- face et dos ----------
/** Tête de face (back = false) ou de dos. c = centre du crâne ; neckY = base du cou ; w = demi-largeur du cou. */
export function headFront(C, L, c, neckY, br, back = false, bend = 0) {
  const F = C.f; const H = (x, y) => [c[0] + x, c[1] + y]; const sym = a => curve([...a.map(([x, y]) => H(x, y)), ...a.filter(q => q[0] !== 0).reverse().map(([x, y]) => H(-x, y))]);
  const hs = L.hairStyle || 'short'; const it = L.items || {}; const nw = F ? 8.5 : 10.5; const o = br.i; const e = br.e;
  let s = '';
  const curls = HS => HS.map(([x, y, w]) => circ(H(x, y), w, C.hair)).join('');
  const tailBack = hs === 'ponytail';
  if (!back) {
    if (hs === 'bun') s += circ(H(0, -34), 9.5, C.hair) + S(curve([H(-6, -36), H(0, -39), H(6, -36)], false), C.hairS, 1.4, 'opacity=".7"');
    if (tailBack) s += P(curve([H(14, -18), H(25, -10), H(27, 8), H(23, 26), H(18, 22), H(16, 4)]), C.hair);
    if (it.head && it.head.kind === 'capBack') s += P(curve([H(-18, 0), H(0, 7), H(18, 0), H(14, -8), H(-14, -8)]), it.head.c2);
    if (hs === 'scarf') s += P(sym([[0, -32], [15, -28], [24, -13], [22, 6], [19, 20], [21, 34], [0, 40]]), C.hair);
  }
  // cou
  s += P(curve([[c[0] - nw - 2, neckY], H(-nw, 12), H(nw, 12), [c[0] + nw + 2, neckY]]), C.skin) + (back ? '' : P(curve([[c[0] - nw, neckY - 3], H(-nw, 14), H(0, 22 + 5 * o), H(nw, 14), [c[0] + nw - 3, neckY - 4], [c[0], neckY - 2]]), C.skinS, 'opacity=".8"'));
  const jaw = 5 * o + 0.5 * e;
  const skull = F ? [[0, -27], [12.5, -23], [19, -9], [18, 4], [13.4, 14.5 + jaw * 0.6], [6, 21 + jaw], [0, 22.4 + jaw]] : [[0, -27], [13, -23], [19.6, -9], [18.8, 5], [15, 15.5 + jaw * 0.6], [7.4, 22.4 + jaw], [0, 23.6 + jaw]];
  if (hs !== 'scarf') s += [-1, 1].map(f => P(curve([H(18 * f, -6), H(23.4 * f, -6.6), H(24 * f, 1), H(20.4 * f, 7), H(17.6 * f, 4)]), back ? C.skin : C.skinS) + (F ? circ(H(21 * f, 8), 1.3, '#ffe08a') : '')).join('');
  s += P(sym(skull), C.skin);
  if (back) {
    const cover = [[0, -31], [15, -27], [22, -12], [20.5, 1], [15, 10], [8, 15], [0, 16]];
    if (hs === 'short' || hs === 'curly' || hs === 'ponytail' || hs === 'bun') s += P(sym(cover), C.hair);
    if (hs === 'buzz') s += P(sym(cover.map(([x, y]) => [x * 0.94, y * 0.94])), C.hair, 'opacity=".6"');
    if (hs === 'curly') s += curls([[0, -30, 9], [-12, -27, 9], [12, -27, 9], [-21, -16, 9], [21, -16, 9], [-22, -3, 8.5], [22, -3, 8.5], [-15, 9, 8], [15, 9, 8], [0, 13, 8]]) + [[0, -22], [-12, -14], [12, -14], [0, -6], [-9, 4], [9, 4]].map(([x, y]) => S(curve([H(x - 4, y + 1), H(x, y - 3), H(x + 4, y + 1)], false), C.hairS, 1.4, 'opacity=".75"')).join('');
    if (hs === 'bun') s += circ(H(0, -13), 11.5, C.hair, `stroke="${C.hairS}" stroke-width="1.6"`) + S(curve([H(-7, -16), H(0, -20), H(7, -16)], false), C.hairS, 1.5);
    if (hs === 'scarf') s += P(sym([[0, -32], [15, -28], [23.5, -12], [22, 6], [20, 20], [23, 34], [0, 40]]), C.hair) + S(curve([H(-20, 8), H(0, 17), H(20, 8)], false), C.hairS, 1.8, 'opacity=".7"') + S(curve([H(0, -26), H(-3, -8), H(0, 12)], false), C.hairS, 1.8, 'opacity=".6"');
    if (tailBack) { const z = [[0, -10], [1.5, 2], [2.5, 14], [1.5, 26], [0, 38], [-1, 46]]; const w = [5, 8.5, 9.5, 8, 5.5, 1]; s += P(curve([...z.map((v, i) => H(v[0] + w[i], v[1])), ...z.map((v, i) => H(v[0] - w[i], v[1])).reverse()]), C.hair, 'stroke="#000" stroke-opacity=".3" stroke-width="1"') + [-3, 3].map(d => S(curve(z.slice(1, 5).map(v => H(v[0] + d, v[1])), false), C.hairS, 1.4)).join('') + P(curve([H(-7, -14), H(7, -14), H(7, -8), H(-7, -8)]), C.trim); }
    return s + hatFront(L, it.head, c, true);
  }
  const dy = bend * 6; // penché vers nous : le visage descend un peu
  const fk = it.face && it.face.kind;
  if (fk === 'beard' || fk === 'beardLong') {
    const low = fk === 'beard' ? [[12, 21 + jaw], [6, 26 + jaw], [0, 27 + jaw]] : [[13, 24 + jaw], [8, 36 + jaw], [0, 43 + jaw]];
    s += P(curve([...[[18.6, -2], [18.4, 9], ...low].map(([x, y]) => H(x, y)), ...[...low].filter(q => q[0]).reverse().map(([x, y]) => H(-x, y)), H(-18.4, 9), H(-18.6, -2), H(-14.5, 5), H(-8, 8), H(0, 7.4), H(8, 8), H(14.5, 5)]), C.hair);
  }
  // bouche
  const my = 12.4 + dy; const lip = lipOf(C);
  if (o > 0.05) {
    const ry = 1.2 + 3.7 * o; const cy = my + 2.4 * o;
    s += `<ellipse cx="${r(c[0])}" cy="${r(c[1] + cy)}" rx="${r(4.8 - 0.2 * o)}" ry="${r(ry)}" fill="#47151b"${lip ? ` stroke="${lip}" stroke-width="1.7"` : ''}/>`;
    if (o > 0.35) s += P(curve([H(-4, cy - ry + 1.4), H(0, cy - ry + 0.6), H(4, cy - ry + 1.4), H(3.4, cy - ry + 2.6), H(-3.4, cy - ry + 2.6)], true, 0.1), '#fff', `opacity="${r(0.9 * o)}"`) + `<ellipse cx="${r(c[0])}" cy="${r(c[1] + cy + ry - 1.5)}" rx="3.2" ry="1.3" fill="#d8606a"/>`;
  } else if (e > 0.1) s += `<ellipse cx="${r(c[0])}" cy="${r(c[1] + my)}" rx="${r(4.4 - 1.6 * e)}" ry="${r(1 + 0.8 * e)}" fill="#47151b" stroke="${lip || C.skinS}" stroke-width="1.7"/>`;
  else s += lip ? P(curve([H(-5, my), H(-1.6, my - 1.6), H(0, my - 1), H(1.6, my - 1.6), H(5, my), H(0, my + 2.2)], true, 0.13), lip) : S(curve([H(-5, my - 0.4), H(0, my + 0.6), H(5, my - 0.4)], false), C.line, 1.4, 'opacity=".8"');
  if (fk) s += P(curve([H(-7.6, my - 1.4), H(-3.6, my - 4.6), H(0, my - 3.8), H(3.6, my - 4.6), H(7.6, my - 1.4), H(3, my - 2), H(0, my - 1.8), H(-3, my - 2)], true, 0.14), C.hair);
  // nez, yeux, sourcils
  const ey = -3.6 + dy; const up = -0.5 * o; const brow = hs === 'none' || hs === 'scarf' ? C.browAlt : C.hair;
  s += S(curve([H(0.8, 1 + dy), H(2, 4 + dy), H(-0.6, 4.8 + dy)], false), C.skinS, 1.4);
  s += [-1, 1].map(f => S(`M${r(c[0] + 7.4 * f)} ${r(c[1] + ey - 1.5)}V${r(c[1] + ey + 1.5)}`, eyeInk, 2.4) + (F ? S(`M${r(c[0] + 7.4 * f)} ${r(c[1] + ey - 1.7)}L${r(c[0] + 9.8 * f)} ${r(c[1] + ey - 2.6)}`, eyeInk, 1.1) : '') + S(curve([H(4.8 * f, ey - 6.4 + up), H(7.8 * f, ey - 7 + up), H(11.2 * f, ey - 5.6 + up)], false), brow, F ? 1.3 : 1.9)).join('');
  // cheveux
  const line = { short: [[19.8, -4], [20.8, -14], [14, -26], [0, -31], [-14, -26], [-20.8, -14], [-19.8, -4], [-17, -10], [-11, -16.5], [0, -18.5], [9, -16], [16.6, -11]],
    pulled: [[19.6, -2], [20.8, -13], [14, -25.5], [0, -30.5], [-14, -25.5], [-20.8, -13], [-19.6, -2], [-17.6, -9], [-10, -16], [2, -20.5], [12, -16], [17.6, -9]] };
  if (hs === 'short' || hs === 'curly') s += P(curve(line.short.map(([x, y]) => H(x, y)), true, 0.15), C.hair);
  if (hs === 'buzz') s += P(curve(line.short.map(([x, y]) => H(x * 0.96, y * 0.94)), true, 0.15), C.hair, 'opacity=".6"');
  if (hs === 'ponytail' || hs === 'bun') s += P(curve(line.pulled.map(([x, y]) => H(x, y)), true, 0.15), C.hair) + S(curve([H(2, -21), H(6, -25), H(6, -29)], false), C.hairS, 1.3, 'opacity=".7"');
  if (hs === 'curly') s += curls([[0, -30, 9], [-11, -28, 8.5], [11, -28, 8.5], [-20, -19, 8.5], [20, -19, 8.5], [-23, -8, 7], [23, -8, 7]]) + [[0, -26], [-11, -23], [11, -23]].map(([x, y]) => S(curve([H(x - 3.5, y + 1), H(x, y - 3), H(x + 3.5, y + 1)], false), C.hairS, 1.4, 'opacity=".75"')).join('');
  if (hs === 'scarf') s += P(curve([H(0, -33), H(15, -29), H(24, -13), H(22, 6), H(16, 22), H(0, 29 + jaw), H(-16, 22), H(-22, 6), H(-24, -13), H(-15, -29)]) + curve([H(0, -19), H(-10, -16), H(-15.4, -6), H(-14.6, 6), H(-9.6, 17 + jaw * 0.7), H(0, 21.5 + jaw), H(9.6, 17 + jaw * 0.7), H(14.6, 6), H(15.4, -6), H(10, -16)]), C.hair, 'fill-rule="evenodd"') + S(curve([H(-20, 14), H(0, 27 + jaw), H(18, 18)], false), C.hairS, 1.8, 'opacity=".7"');
  // lunettes
  const g = it.eyes;
  if (g) {
    if (g.kind === 'sunglasses') s += [-1, 1].map(f => P(curve([H(2.2 * f, ey - 3.6), H(8 * f, ey - 4.4), H(13.6 * f, ey - 3.4), H(13 * f, ey + 2), H(8 * f, ey + 4.4), H(3 * f, ey + 2)]), g.c)).join('') + S(`M${r(c[0] - 3)} ${r(c[1] + ey - 2.6)}H${r(c[0] + 3)}`, g.c, 1.8) + S(curve([H(5, ey - 1.6), H(8, ey - 2.4)], false), '#fff', 1.2, 'opacity=".5"');
    else if (g.kind === 'sportGlasses') s += P(curve([H(-17, ey - 4), H(0, ey - 5), H(17, ey - 4), H(16, ey + 2.6), H(7, ey + 4.6), H(0, ey + 2), H(-7, ey + 4.6), H(-16, ey + 2.6)], true, 0.13), g.c, 'opacity=".92"') + S(curve([H(-11, ey - 1.6), H(0, ey - 2.4), H(7, ey - 2)], false), g.c2, 1.6);
    else s += [-1, 1].map(f => circ(H(7.6 * f, ey), 5.6, '#ffffff', `fill-opacity=".14" stroke="${g.c}" stroke-width="1.6"`)).join('') + S(`M${r(c[0] - 2)} ${r(c[1] + ey - 0.6)}H${r(c[0] + 2)}`, g.c, 1.5);
  }
  return s + hatFront(L, it.head, c, false);
}

function hatFront(L, it, c, back) {
  if (!it) return '';
  const f = hatFit(L); const H = (x, y) => [c[0] + x * f, c[1] + (y + 8) * f - 8 - (f - 1) * 4];
  const dome = (top, b = -12.5) => curve([H(0, top), H(13, top + 4), H(21.6, -19), H(22, b + 2), H(12, b - 1), H(0, b - 2), H(-12, b - 1), H(-22, b + 2), H(-21.6, -19), H(-13, top + 4)]);
  const k = it.kind;
  if (k === 'band') { const d = curve([H(-20.6, -12.6), H(0, -16.6), H(20.6, -12.6)], false); return (it.glow ? S(d, it.c, 12, 'opacity=".3"') : '') + S(d, it.c, 6.4, 'stroke-linecap="butt"'); }
  if (k === 'cap') return P(dome(-35), it.c) + (back ? S(curve([H(-9, -13), H(0, -18), H(9, -13)], false), it.c2, 2) : P(curve([H(-19, -15), H(0, -19.6), H(19, -15), H(21, -11.4), H(0, -13.4), H(-21, -11.4)]), it.c2)) + S(`M${H(0, -34).map(r)}L${H(0, -20).map(r)}`, it.c2, 1.3);
  if (k === 'capBack') return P(dome(-35), it.c) + (back ? P(curve([H(-18, -11), H(0, -14), H(18, -11), H(21, 0), H(0, 4), H(-21, 0)]), it.c2) : S(curve([H(-9, -14.6), H(0, -21), H(9, -14.6)], false), it.c2, 2)) + S(`M${H(0, -34).map(r)}L${H(0, -22).map(r)}`, it.c2, 1.3);
  if (k === 'beanie') return P(dome(-40), it.c) + [-11, 0, 11].map(x => S(curve([H(x * 0.6, -37), H(x, -28), H(x * 1.1, -20)], false), it.c2, 1.5)).join('') + S(curve([H(-19, -14.6), H(0, -17.6), H(19, -14.6)], false), it.c2, 9);
  if (k === 'bob') return P(dome(-36), it.c) + P(curve([H(-20, -18), H(0, -21), H(20, -18), H(33, -10), H(31, -8.4), H(0, -13), H(-31, -8.4), H(-33, -10)]), it.c2);
  if (k === 'bandana') return P(dome(-33), it.c) + [[0, -26], [-10, -22], [10, -22], [-16, -16], [16, -16], [0, -18]].map(([x, y]) => circ(H(x, y), 1.9, it.c2)).join('') + (back ? P(curve([H(-3, -12), H(-13, 2), H(-10, 12), H(-4, 4), H(0, -8), H(5, 5), H(12, 11), H(13, 1), H(3, -12)]), mul(it.c, 0.8)) + circ(H(0, -11), 4.4, it.c) : '');
  if (k === 'headphones') return S(curve([H(-24, -2), H(-22, -22), H(0, -35), H(22, -22), H(24, -2)], false), it.c, 5) + [-1, 1].map(q => P(curve([H(20 * q, -11), H(27 * q, -11), H(29.5 * q, -1), H(27 * q, 9), H(20 * q, 9)]), it.c) + S(curve([H(28 * q, -6), H(29.4 * q, -1), H(28 * q, 4)], false), it.c2, 2)).join('');
  if (k === 'crown') return P(curve([H(-17, -22), H(-19, -41), H(-9, -33), H(0, -47), H(9, -33), H(19, -41), H(17, -22), H(0, -25.5)], true, 0.02), it.c, `stroke="${it.c2}" stroke-width="1.4" stroke-linejoin="round"`) + [[-10, -28], [0, -30.5], [10, -28]].map(([x, y], i) => circ(H(x, y), 2, ['#ef4444', '#38bdf8', '#ef4444'][i])).join('');
  return '';
}

// ---------- dessus ----------
/** Tête vue de dessus (le visage regarde vers le haut de l'image quand th = 0). */
export function headTop(C, L, c, th) {
  const H = (x, y) => add(c, rot([x, y], th)); const hs = L.hairStyle || 'short'; const it = L.items && L.items.head;
  const M = a => curve(a.map(([x, y]) => H(x, y)));
  const oval = (k, dy = 0) => M([[0, -25 * k + dy], [13 * k, -20 * k + dy], [19.5 * k, -4 * k + dy], [17.5 * k, 13 * k + dy], [0, 24 * k + dy], [-17.5 * k, 13 * k + dy], [-19.5 * k, -4 * k + dy], [-13 * k, -20 * k + dy]]);
  let s = P(M([[-3.4, -23], [0, -29], [3.4, -23]]), C.skin) + [-1, 1].map(f => P(M([[18 * f, -3], [23 * f, -4], [22.6 * f, 4], [18 * f, 5]]), C.skinS)).join('');
  if (hs === 'ponytail') s += P(M([[-4, 20], [-7, 30], [-4, 42], [0, 47], [4, 42], [7, 30], [4, 20]]), C.hair);
  s += P(oval(1), C.skin);
  if (hs !== 'none') s += P(oval(hs === 'curly' ? 1.08 : hs === 'scarf' ? 1.07 : 1.02, hs === 'scarf' ? 1 : 3), C.hair, hs === 'buzz' ? 'opacity=".6"' : '');
  if (hs === 'curly') s += [0, 45, 90, 135, 180, 225, 270, 315].map(a => circ(add(H(0, 3), rot([0, -19], a + th)), 7.5, C.hair)).join('') + [[0, -8], [-8, 3], [8, 3], [0, 13]].map(([x, y]) => S(curve([H(x - 4, y + 1), H(x, y - 3), H(x + 4, y + 1)], false), C.hairS, 1.4, 'opacity=".75"')).join('');
  if (hs === 'short' || hs === 'ponytail') s += S(curve([H(-9, -12), H(-10, 2), H(-6, 15)], false), C.hairS, 1.5, 'opacity=".55"') + S(curve([H(8, -14), H(10, 0), H(6, 15)], false), C.hairS, 1.5, 'opacity=".55"');
  if (hs === 'bun') s += circ(H(0, 14), 11, C.hair, `stroke="${C.hairS}" stroke-width="1.8"`);
  if (!it) return s;
  const f = hatFit(L); const k = it.kind;
  if (k === 'crown') return s + `<circle cx="${r(H(0, 1)[0])}" cy="${r(H(0, 1)[1])}" r="16" fill="none" stroke="${it.c}" stroke-width="5.5"/>`;
  if (k === 'band') return s + S(oval(0.99 * f, 1), it.c, 5);
  if (k === 'headphones') return s + S(curve([H(-23, 0), H(0, -1), H(23, 0)], false), it.c, 6) + [-1, 1].map(q => P(M([[19 * q, -9], [27 * q, -8], [28 * q, 8], [19 * q, 9]]), it.c)).join('');
  if (k === 'cap') s += P(M([[-15, -18], [-15, -34], [0, -43], [15, -34], [15, -18]]), it.c2);
  if (k === 'capBack') s += P(M([[-15, 18], [-15, 34], [0, 42], [15, 34], [15, 18]]), it.c2);
  if (k === 'bob') s += P(oval(1.5, 1), it.c2);
  if (k === 'bandana') s += P(M([[-3, 22], [-10, 36], [0, 30], [10, 36], [3, 22]]), mul(it.c, 0.8));
  s += P(oval((k === 'beanie' ? 1.1 : 1.05) * f, 1), it.c);
  if (k === 'bandana') s += [[0, -10], [-9, 0], [9, 0], [0, 10]].map(([x, y]) => circ(H(x, y), 2, it.c2)).join('');
  else s += circ(H(0, 1), 2.4, it.c2 || '#fff');
  return s;
}
