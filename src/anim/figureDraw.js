// Dessin du personnage (4.68) : corps détaillé (muscles avec fibres, habits, ombres), tête épurée, respiration.
// Les articulations viennent de skeleton.js (en px de la scène) ; ici on dessine en unités (svg.js, UNIT).
import { P, S, UNIT, add, blend, bone, circ, clamp, curve, deg, esc, len, mix, mixPt, mul, muscle, norm, outline, r, rad, rot, shade, shadow, slice, sub, wAt } from './svg';
import { shapesOf } from './bodyShapes';
import { headBehind, headFront, headSide, headTop } from './headDraw';

const FAR = 0.62;
export const REST = { i: 0, e: 0, lung: 0 };
const isHex = c => typeof c === 'string' && c[0] === '#' && c.length === 7;

/** Toutes les couleurs du personnage, à partir de l'avatar (lookFor). */
export function palette(L) {
  const hair = L.hair || '#4a3426';
  return {
    f: L.body === 'f', skin: L.skin, skinS: mul(L.skin, 0.86, 0.78, 0.73), skinFar: mul(L.skin, 0.725, 0.65, 0.6), skinFarS: mul(L.skin, 0.61, 0.53, 0.48),
    line: mul(L.skin, 0.39, 0.3, 0.26), lip: blend(L.skin, '#b8374c', 0.6), browAlt: mul(L.skin, 0.4, 0.32, 0.28), hair, hairS: blend(mul(hair, 0.66), '#ffffff', hair < '#30' ? 0.22 : 0),
    top: L.shirt, topFar: L.shirtFar, bot: L.shorts, botFar: L.shortsFar, shoe: L.shoe, shoeFar: L.shoeFar, shoeS: isHex(L.shoe) ? mul(L.shoe, 0.78) : L.shoeFar,
    sole: L.sole || '#f1f3f6', soleFar: isHex(L.sole) ? mul(L.sole, 0.6) : '#9aa0ab', trim: L.trim || '#ff5c3a',
  };
}
const handC = (C, L, far) => { const h = L.items && L.items.hands; if (h && h.kind === 'gloves') return far ? mul(h.c, 0.7) : h.c; if (h && h.kind === 'chalk') return far ? '#a8a29c' : '#ece7e1'; return far ? C.skinFar : C.skin; };
const handS = (C, L, far) => { const h = L.items && L.items.hands; if (h && h.kind === 'gloves') return mul(h.c, far ? 0.5 : 0.72); if (h && h.kind === 'chalk') return far ? '#8d8782' : '#cfc8c1'; return far ? C.skinFarS : C.skinS; };
const G0 = 200 / UNIT; // sol

// ================= PROFIL =================
/** Colonne souple entre le bassin et le bas du cou : arch > 0 = dos creusé, < 0 = dos rond. */
function spine(pel, up, L0, arch) {
  const fr = [-up[1], up[0]]; const N = add(pel, up, L0); const c = add(add(pel, up, L0 * 0.55), fr, arch);
  const at = t => {
    const u = clamp(t); const p = [0, 1].map(i => (1 - u) ** 2 * pel[i] + 2 * u * (1 - u) * c[i] + u * u * N[i]);
    const e = norm([0, 1].map(i => 2 * (1 - u) * (c[i] - pel[i]) + 2 * u * (N[i] - c[i])));
    return { p: add(p, e, (t - u) * L0), e };
  };
  return { f: (t, w) => { const { p, e } = at(t); return [p[0] - e[1] * w, p[1] + e[0] * w]; }, N, up, fr };
}

function shoeSide(C, L, ank, pitch, bendToe, far, flip) {
  const ball = [31, 13];
  const q = p => { let v = p; if (p[0] > ball[0]) v = add(ball, rot(sub(p, ball), -bendToe)); return add(ank, rot([v[0] * 0.92, v[1] * 0.82 * flip], pitch)); };
  const up = [[-9, -9], [9, -9], [15, -2], [27, 3], [40, 6], [47, 11], [47, 14], [30, 14], [10, 14], [-12, 14], [-15, 9], [-13, 0]];
  const lift = L.items && L.items.shoes && L.items.shoes.kind === 'lifting' ? L.items.shoes : null;
  const so = lift ? [[-15, 8], [0, 11], [18, 13], [31, 13], [48, 12.5], [48, 16.5], [31, 17.5], [12, 17], [-13, 17.5], [-16, 13]] : [[-15, 11], [0, 12.5], [18, 12], [31, 12], [48, 12], [48, 16.5], [31, 17.5], [12, 17], [-13, 17.5], [-16, 15]];
  return P(curve(up.map(q)), far ? C.shoeFar : C.shoe) + P(curve([[-13, 0], [-4, 2], [4, 10], [20, 12], [10, 14], [-12, 14], [-15, 9]].map(q)), far ? '#070a18' : C.shoeS, far ? 'opacity=".25"' : '') + P(curve(so.map(q), true, 0.12), lift ? (far ? mul(lift.c2, 0.6) : lift.c2) : far ? C.soleFar : C.sole)
    + (lift ? S(curve([q([13, -5]), q([24, 1]), q([25, 12])], false), far ? mul(lift.c2, 0.6) : lift.c2, 6) : '')
    + (far || lift ? '' : [[14, -1, 18, 5], [20, 1, 24, 6.5]].map(([a, b, x, y]) => S(`M${q([a, b]).map(r)}L${q([x, y]).map(r)}`, '#8a90a0', 1.6)).join(''));
}

const SOLE = [[-15, 14], [-13, 17.5], [12, 17], [31, 17.5], [48, 16.5], [48, 12]];
/** Cheville relevée si la chaussure passait sous le sol (pied sur la pointe, orteils au sol). */
function onFloor(ank, [pitch, bend, flip]) {
  let low = 0;
  SOLE.forEach(p => { const v = p[0] > 31 ? add([31, 13], rot(sub(p, [31, 13]), -bend)) : p; low = Math.max(low, rot([v[0] * 0.92, v[1] * 0.82 * flip], pitch)[1]); });
  return ank[1] + low > G0 ? [ank[0], G0 - low] : ank;
}

/** Habit du bas : longueurs couvertes sur la cuisse et le tibia selon le modèle. */
function bottomsOf(kind, TH, SH) {
  if (kind === 'leggings') return { th: slice(TH, -0.12, 1.06, 0.8), sh: slice(SH, -0.06, 0.8, 0.7), hem: 'sh', at: 0.8 };
  if (kind === 'joggers') return { th: slice(TH, -0.12, 1.06, 3.2), sh: slice(SH, -0.06, 0.9, 3.4), hem: 'cuff', at: 0.88 };
  if (kind === 'bike') return { th: slice(TH, -0.12, 0.86, 1), sh: null, hem: 'th', at: 0.83 };
  return { th: slice(TH, -0.12, 0.66, 2.2), sh: null, hem: 'th', at: 0.63 };
}
const across = (f, prof, t, c, w, e = -0.8) => { const [a, b] = wAt(prof, t); return S(curve([f(t, a + e), f(t + 0.02, 0), f(t, -b - e)], false), c, w); };

function clothLeg(C, L, ft, fs, TH, SH, far) {
  // habit du bas + accessoires de jambe (genouillères, chaussettes, bandes), dans le bon ordre
  const it = L.items || {}; const col = far ? C.botFar : C.bot; const kind = L.bottom || 'shorts'; const b = bottomsOf(kind, TH, SH); let s = '';
  const dim = c => (far && isHex(c) ? mul(c, 0.6) : c);
  if (it.socks) {
    s += P(outline(fs, slice(SH, 0.5, 1, 0.9)), dim(it.socks.c)) + shadow(shade(fs, slice(SH, 0.5, 1, 0.9), 0.3), 0.18);
    if (it.socks.c2) s += [0.56, 0.66].map(t => P(outline(fs, slice(SH, t, t + 0.05, 1.1)), dim(it.socks.c2))).join('');
  } else s += P(outline(fs, slice(SH, 0.84, 1, 0.8)), far ? '#7f848f' : '#e3e6ec');
  const low = !b.sh ? '' : P(outline(fs, b.sh), col) + shadow(shade(fs, b.sh, 0.3), far ? 0.2 : 0.32) + (b.hem === 'cuff' ? P(outline(fs, slice(SH, 0.86, 0.94, 2.6)), col) + shadow(outline(fs, slice(SH, 0.86, 0.94, 2.6)), 0.35) : far ? '' : across(fs, SH, 0.795, C.trim, 2.2, 0.2));
  return { low: s + low, high: () => {
    let h = P(outline(ft, b.th), col) + shadow(shade(ft, b.th, 0.25), far ? 0.22 : 0.34);
    if (!far && b.hem === 'th') h += across(ft, b.th, b.at, C.trim, 2.4);
    const bp = it.bottomPattern;
    if (!far && bp && bp.kind === 'sideStripe') { const e = b.sh ? 1 : b.at; h += S(curve([ft(-0.02, -2), ft(e * 0.5, 0), ft(e, 0)], false), bp.c, 5, 'stroke-linecap="butt"') + (b.sh ? S(curve([fs(0, 0), fs(0.4, -1), fs(b.at, 0)], false), bp.c, 4.6, 'stroke-linecap="butt"') : ''); }
    if (it.knees) { const c = dim(it.knees.c); h += P(outline(ft, slice(TH, 0.8, 1.06, b.sh ? 2.4 : 1.6)), c) + P(outline(fs, slice(SH, -0.06, 0.2, b.sh ? 2.4 : 1.6)), c) + (far ? '' : across(ft, slice(TH, 0.7, 1, 1), 0.82, '#ffffff', 1.4) + across(fs, slice(SH, 0, 0.4, 1), 0.18, '#ffffff', 1.4)); }
    return h;
  } };
}

function legSide(C, L, SHP, hip, knee, ank, foot, far, act) {
  const ft = bone(hip, knee); const fs = bone(knee, ank); const sk = far ? C.skinFar : C.skin; const skS = far ? C.skinFarS : C.skinS; const TH = SHP.thigh; const SH = SHP.shin;
  const cl = clothLeg(C, L, ft, fs, TH, SH, far); const covered = L.bottom === 'leggings' || L.bottom === 'joggers';
  const SK = covered ? slice(SH, 0.72, 1.07) : SH; const TK = slice(TH, 0.5, 1.08);
  let s = P(outline(fs, SK), sk) + P(shade(fs, SK, 0.3), skS, 'opacity=".75"') + shoeSide(C, L, ank, foot[0], foot[1], far, foot[2]) + cl.low;
  if (!covered) s += P(outline(ft, TK), sk) + P(shade(ft, TK, 0.3), skS, 'opacity=".75"');
  if (!far && !covered) s += S(curve([fs(-0.02, 6), fs(0.05, 11), fs(0.11, 7)], false), C.line, 1.2, 'opacity=".35"');
  s += cl.high();
  if (!far) {
    s += muscle([fs(0.07, -5), fs(0.12, -13), fs(0.27, -17.5), fs(0.43, -14.5), fs(0.53, -8), fs(0.4, -4), fs(0.2, -3)], act.calf, [[fs(0.12, -9), fs(0.3, -12), fs(0.48, -9)]]);
    s += muscle([ft(0.02, 14), ft(0.2, 21), ft(0.42, 21), ft(0.68, 16.5), ft(0.86, 12), ft(0.9, 7), ft(0.72, 3), ft(0.4, 1), ft(0.14, 4)], act.quad, [[ft(0.1, 12), ft(0.4, 15), ft(0.82, 10)], [ft(0.12, 8), ft(0.42, 8), ft(0.78, 6)]]);
    s += muscle([ft(0.2, -6), ft(0.3, -17), ft(0.5, -15.5), ft(0.75, -11), ft(0.88, -9), ft(0.8, -5), ft(0.5, -4)], act.ham, [[ft(0.28, -10), ft(0.55, -10), ft(0.82, -7)]]);
  }
  return s;
}

/** Manche, poignets… sur un bras déjà dessiné. fu / ff = repères du bras et de l'avant-bras. */
function sleeve(C, L, fu, SHP, far, part) {
  const top = L.top || 'tee'; const col = far ? C.topFar : C.top; const UA = SHP.uarm;
  if (part === 'u' && top === 'tee') { const p = slice(UA, -0.16, 0.5, 2.2); return P(outline(fu, p), col) + shadow(shade(fu, p, 0.2), far ? 0.18 : 0.26); }
  if (part === 'u' && top === 'long') { const p = slice(UA, -0.16, 1.08, 1.2); return P(outline(fu, p), col) + shadow(shade(fu, p, 0.2), far ? 0.18 : 0.26); }
  if (part === 'f' && top === 'long') { const p = slice(SHP.farm, -0.08, 0.9, 1.3); return P(outline(fu, p), col) + shadow(shade(fu, p, 0.2), far ? 0.18 : 0.26) + across(fu, p, 0.88, '#ffffff', 1.4); }
  return '';
}
function wristGear(L, ff, SHP, far, main) {
  const w = L.items && L.items.wrists; if (!w) return ''; const FA = SHP.farm; const dim = c => (far ? mul(c, 0.65) : c);
  const ring = (a, b, c, e = 1.4) => P(outline(ff, slice(FA, a, b, e)), dim(c));
  if (w.kind === 'watch') return main ? ring(0.84, 0.92, w.c, 1) + circ(ff(0.88, 0), 4.6, w.c, `stroke="#5b6478" stroke-width="1"`) + circ(ff(0.88, 0), 2.9, w.c2) : '';
  if (w.kind === 'bracelets') return ring(0.79, 0.83, w.c) + ring(0.87, 0.91, w.c2);
  return ring(0.74, 0.94, w.c, 1.6) + (w.c2 ? ring(0.82, 0.86, w.c2, 1.8) : '');
}
function strapGear(L, wr, ang, far) {
  const h = L.items && L.items.hands; if (!h || h.kind !== 'straps') return '';
  const f = p => add(wr, rot(p, ang)); const c = far ? mul(h.c, 0.6) : h.c;
  return S(`M${f([-6, -5]).map(r)}L${f([6, -5]).map(r)}`, c, 4.5) + S(curve([f([4, -4]), f([8, 6]), f([5, 17])], false), c, 3.4);
}

/** Pli du coude : 0 = bras tendu, 1 = bien plié. */
const foldOf = (a, b, c) => { const u = norm(sub(b, a)); const v = norm(sub(c, b)); return clamp((0.9 - u[0] * v[0] - u[1] * v[1]) / 0.6); };
const foreEdge = (C, ff, SHP, sk, k, far) => (k < 0.05 ? '' : P(outline(ff, slice(SHP.farm, -0.02, 1, 3)), '#070a18', `opacity="${r((far ? 0.12 : 0.26) * k * 100) / 100}"`) + P(outline(ff, SHP.farm), sk, `stroke="${C.line}" stroke-opacity="${r((far ? 0.3 : 0.7) * k * 100) / 100}" stroke-width="1.6"`));

/** Bras de profil. hand : 'open' (main détendue) | 'grip' (poing dessiné à part) | 'flat' (paume posée). */
function armSide(C, L, SHP, sh, el, wr, far, act, hand, sgn, flatDir, flex = 0) {
  const B = SHP.B.arm; const u = norm(sub(wr, el)); const end = hand === 'grip' ? add(wr, u, -11) : wr;
  const fu = bone(sh, el, sgn); const ff = bone(el, end, sgn); const mu = (t, w) => fu(t, w * B); const mf = (t, w) => ff(t, w * B); const sk = far ? C.skinFar : C.skin; const skS = far ? C.skinFarS : C.skinS;
  const o = far ? '' : `stroke="${C.line}" stroke-opacity=".45" stroke-width="1.4"`; const ang = -deg(Math.atan2(u[0], u[1]));
  // 4.68.1 : l'avant-bras passe DEVANT le bras (curl, développé…), détaché par un trait et une ombre d'autant plus nets que le coude est plié
  const under = P(outline(ff, SHP.farm), sk, o) + P(outline(fu, SHP.uarm), sk, o); const fold = foldOf(sh, el, wr);
  let s = foreEdge(C, ff, SHP, sk, fold, far) + P(outline(ff, SHP.farm), sk) + P(shade(ff, SHP.farm, 0.2), skS, 'opacity=".7"');
  if (hand === 'open') {
    const f = p => add(end, rot([p[0] * sgn, p[1]], ang + flex)); // flex : poignet plié (étirements)
    s += P(curve([[-5, -2], [5, -2], [8, 8], [7, 19], [4, 27], [-1, 28], [-4, 20], [-6, 9]].map(f)), handC(C, L, far)) + P(curve([[4, 3], [10, 9], [11, 17], [8, 17], [5, 11]].map(f)), handS(C, L, far));
  } else if (hand === 'flat') {
    const base = clamp(G0 - end[1], 3, 9); const f = p => [end[0] + p[0] * flatDir, end[1] + p[1] - 9 + base];
    s += P(curve([[-7, 2], [-3, -4], [6, -3], [16, 2], [26, 5.5], [27, 8.4], [12, 9], [-5, 9]].map(f)), handC(C, L, far)) + (far ? '' : S(curve([[8, 1], [15, 4.6], [22, 6]].map(f), false), handS(C, L, far), 1.4));
  }
  s += sleeve(C, L, ff, SHP, far, 'f') + wristGear(L, ff, SHP, far, !far);
  s += muscle([mf(0.02, 4), mf(0.18, 10.5), mf(0.42, 9), mf(0.72, 5), mf(0.5, 1), mf(0.2, 1)], far ? 0 : act.farm, [[mf(0.1, 5), mf(0.35, 6), mf(0.62, 3.5)]]);
  const fore = s; s = P(outline(fu, SHP.uarm), sk) + P(shade(fu, SHP.uarm, 0.2), skS, 'opacity=".7"') + sleeve(C, L, fu, SHP, far, 'u');
  if (!far) {
    const k = clamp(len(sub(wr, sh)) / 128, 0.35, 1); const b = 1 + 0.22 * act.bic * (1 - k * 0.5);
    s += muscle([mu(0.3, 4), mu(0.4, 10 * b), mu(0.6, 12.5 * b), mu(0.8, 9), mu(0.94, 5), mu(0.8, 1), mu(0.55, 0)], act.bic, [[mu(0.38, 6), mu(0.6, 8), mu(0.86, 5)]]);
    s += muscle([mu(0.16, -5), mu(0.3, -12.6), mu(0.5, -12.6), mu(0.7, -10.6), mu(0.92, -7), mu(0.84, -2.5), mu(0.5, -1), mu(0.28, -1)], act.tri, [[mu(0.26, -8), mu(0.5, -9), mu(0.8, -6.5)], [mu(0.3, -4), mu(0.55, -4.5), mu(0.78, -4)]]);
    s += muscle([mu(-0.12, 2), mu(-0.06, -11), mu(0.1, -15), mu(0.3, -11), mu(0.5, -1), mu(0.36, 8), mu(0.14, 15), mu(-0.04, 12)], act.delt, [[mu(-0.02, -6), mu(0.2, -8), mu(0.44, -2)], [mu(-0.04, 2), mu(0.2, 2), mu(0.44, 0)], [mu(0, 9), mu(0.2, 9), mu(0.42, 2)]]);
    if (!act.delt) s += S(curve([mu(0.02, 12), mu(0.26, 11), mu(0.46, 2)], false), C.line, 1.2, 'opacity=".3"');
  }
  return under + s + fore + (hand === 'open' ? strapGear(L, end, ang, far) : '');
}
/** Poing fermé autour d'une barre ou d'une poignée (centre = la prise). */
function fistSide(C, L, el, wr, far, sgn) {
  const u = norm(sub(wr, el)); const a = deg(Math.atan2(u[0], -u[1])); const f = p => add(wr, rot([p[0] * sgn, p[1]], a));
  return P(curve([[-9, 13], [-10.5, 4], [-8.6, -5.6], [-1, -10], [7.6, -7.4], [10.4, 0], [8.6, 7.4], [5, 10.4], [4, 14]].map(f)), handC(C, L, far), far ? '' : `stroke="${C.line}" stroke-opacity=".45" stroke-width="1.3"`)
    + (far ? '' : [[2, -9.6, 0, -3.6], [7, -6.8, 3.2, -1.8], [9.8, -0.4, 4.6, 1]].map(([x, y, X, Y]) => S(`M${f([x, y]).map(r)}L${f([X, Y]).map(r)}`, C.line, 1.1, 'opacity=".4"')).join('')) + strapGear(L, f([0, 14]), a + 180, far);
}

function torsoSide(C, L, SHP, sp, act, br) {
  const f0 = sp.f; const f = (t, w) => f0(t, w > 0 ? w * (1 + 0.085 * br.lung * Math.max(0, 1 - ((t - 0.64) / 0.3) ** 2)) : w); const TR = SHP.torso; const top = L.top || 'tee'; const it = L.items || {}; const w = C.f ? 0.8 : 1;
  let s = P(outline(f, slice(TR, -0.15, 0.97)), C.skin);
  if (top === 'bra') {
    s += P(shade(f, slice(TR, 0.1, 0.95), 0.2), C.skinS, 'opacity=".7"') + S(curve([f(0.52, 12), f(0.36, 9), f(0.2, 11)], false), C.skinS, 1.6);
    s += P(curve([f(0.57, wAt(TR, 0.57)[0] + 0.8), f(0.68, wAt(TR, 0.68)[0] + 1.2), f(0.78, wAt(TR, 0.78)[0] + 1), f(0.85, 15), f(0.93, 9), f(0.96, 0), f(0.93, -8), f(0.84, -14), f(0.74, -wAt(TR, 0.74)[1] - 0.8), f(0.57, -wAt(TR, 0.57)[1] - 0.8)], true, 0.12), C.top) + shadow(shade(f, slice(TR, 0.57, 0.76, 0.8), 0.15), 0.26) + across(f, slice(TR, 0.5, 0.7, 1), 0.585, '#ffffff', 1.6);
  } else {
    const T = slice(TR, 0.1, 1); s += P(outline(f, T), C.top) + shadow(shade(f, T, 0.15), 0.28);
  }
  // base du cou fondue dans les épaules
  s += P(curve([f(0.965, 13 * w), f(1.0, 10.5 * w), f(1.05, 9.3 * w), f(1.1, 9 * w), f(1.1, -9.5 * w), f(1.05, -10 * w), f(1.0, -11.5 * w), f(0.965, -15 * w), f(0.95, -2)], true, 0.12), C.skin) + P(curve([f(1.1, -3), f(0.951, -3), f(0.965, -15 * w), f(1.0, -11.5 * w), f(1.05, -10 * w), f(1.1, -9.5 * w)], true, 0.06), C.skinS);
  if (top !== 'bra') s += S(curve([f(0.965, 12 * w), f(0.948, 1), f(0.965, -14 * w)], false), '#fff', 1.8, 'opacity=".35"') + [[0.66, C.f ? 22 : 25, 0.6, 15, 0.62, 7], [0.3, C.f ? 14 : 17, 0.34, 8, 0.3, 0], [0.2, 16, 0.22, 4, 0.18, -10]].map(a => S(curve([f(a[0], a[1]), f(a[2], a[3]), f(a[4], a[5])], false), '#070a18', 1.7, 'opacity=".25"')).join('');
  // short / legging au niveau du bassin
  const e = L.bottom === 'joggers' ? 2.6 : 1.6; const BB = slice(TR, -0.15, 0.13, e);
  s += P(outline(f, BB), C.bot) + shadow(shade(f, BB, 0.1), 0.32) + S(curve([f(0.122, wAt(TR, 0.12)[0] + 1), f(0.11, 0), f(0.122, -wAt(TR, 0.12)[1] - 1)], false), '#fff', 3, 'opacity=".22"');
  // muscles du tronc
  s += muscle([f(0.84, -1), f(0.86, -15), f(0.74, -21), f(0.58, -17.5), f(0.4, -14.5), f(0.24, -13), f(0.34, -7), f(0.5, -1), f(0.68, 5), f(0.79, 5)].map(p => p), act.lat, [[f(0.8, 0), f(0.6, -5), f(0.32, -10)], [f(0.82, -6), f(0.62, -10), f(0.4, -12.5)], [f(0.77, 3), f(0.6, 0), f(0.42, -5)]]);
  s += muscle([f(0.88, 7), f(0.86, 17), f(0.79, wAt(TR, 0.79)[0] - 1.5), f(0.7, wAt(TR, 0.7)[0] - 0.8), f(0.62, wAt(TR, 0.62)[0] - 3), f(0.61, 11), f(0.7, 3), f(0.8, 1)], act.chest, [[f(0.84, 8), f(0.76, 15), f(0.7, 21)], [f(0.8, 5), f(0.7, 12), f(0.65, 18)], [f(0.84, 14), f(0.79, 19)]]);
  const ab = t => wAt(TR, t)[0] - 1.6;
  s += muscle([f(0.57, 9), f(0.57, ab(0.57)), f(0.42, ab(0.42)), f(0.28, ab(0.28)), f(0.13, ab(0.13)), f(0.11, 8), f(0.24, 3), f(0.42, 3)], act.core, [0.47, 0.36, 0.25].map(t => [f(t, 7), f(t + 0.01, ab(t) - 1.5)]));
  // ceinture, banane
  const g = it.waist;
  if (g && g.kind === 'belt') { const Z = slice(TR, 0.1, 0.27, 2.4); s += P(outline(f, Z), g.c) + shadow(shade(f, Z, 0.2), 0.25) + S(curve([f(0.185, wAt(TR, 0.18)[0] + 1), f(0.18, 0), f(0.185, -wAt(TR, 0.18)[1] - 1)], false), '#fff', 1, 'opacity=".2" stroke-dasharray="3 3"') + P(curve([f(0.13, wAt(TR, 0.13)[0] - 4), f(0.13, wAt(TR, 0.13)[0] + 4), f(0.24, wAt(TR, 0.24)[0] + 4), f(0.24, wAt(TR, 0.24)[0] - 4)], true, 0.03), g.c2); }
  if (g && g.kind === 'fanny') s += S(curve([f(0.15, wAt(TR, 0.15)[0]), f(0.14, 0), f(0.15, -wAt(TR, 0.15)[1])], false), g.c2, 3.6) + P(curve([f(0.2, 14), f(0.21, 24), f(0.14, 31), f(0.05, 28), f(0.04, 15)]), g.c) + S(curve([f(0.17, 17), f(0.16, 27)], false), g.c2, 1.6);
  // logo du t-shirt Road2Fit
  const tp = it.topPattern;
  if (tp && tp.kind === 'logo' && top !== 'bra') s += logoMark(f(0.7, 15), 14);
  // cou : serviette, chaîne, sifflet, médaille
  const n = it.neck;
  if (n && n.kind === 'towel') s += S(curve([f(0.62, 21), f(0.8, 20), f(0.96, 9), f(1.0, -5), f(0.88, -20), f(0.66, -23)], false), n.c, 12) + S(curve([f(0.66, 24), f(0.63, 16)], false), n.c2, 2) + S(curve([f(0.7, -27), f(0.69, -17)], false), n.c2, 2);
  else if (n) {
    const chain = n.kind === 'chain'; const cord = chain ? n.c : n.kind === 'medal' ? n.c2 : '#cbd5e1'; const end = f(chain ? 0.84 : 0.74, wAt(TR, chain ? 0.84 : 0.74)[0] + 0.6);
    s += S(curve([f(1.01, -10 * w), f(0.97, 3), f(0.92, 14 * w), end], false), cord, chain ? 2.6 : n.kind === 'medal' ? 3 : 1.8) + (chain ? '' : n.kind === 'medal' ? circ(add(end, [1, 6]), 7, n.c, 'stroke="#a16207" stroke-width="1.4"') : P(curve([add(end, [-4, 1]), add(end, [5, 1]), add(end, [6, 7]), add(end, [-3, 7])], true, 0.1), n.c, `stroke="${n.c2}" stroke-width="1"`));
  }
  return s;
}

/** Penché de la tête : le regard reste à peu près à l'horizontale tant que le buste n'est pas couché. */
export const headPitch = (lean, neck) => { const a = Math.abs(lean); const k = lean < 0 ? mix(0.7, 1, clamp((a - 15) / 40)) : mix(0.45, 1, clamp((a - 40) / 50)); return lean * k + neck; };

/**
 * Personnage de profil. j = articulations (solvePose), supine = côté inversé (allongé tête à droite…).
 * → { back, arm, fist } : derrière / corps, bras proche, poing (dessiné par-dessus la poignée).
 */
export function drawSide({ L, j, pose, supine, act, br, hand, farHandMode, farHand, armSign, round = 0, shut, fist }) {
  const C = palette(L); const SHP = shapesOf(L.body); const m = supine ? -1 : 1; const c = p => [(p[0] * m) / UNIT, p[1] / UNIT];
  const wrap = s => (s ? `<g transform="scale(${m * UNIT} ${UNIT})">${s}</g>` : '');
  const hip = c(j.hip); const lift = (pose.lift || 0) / UNIT; const sh = c(j.shoulder); const sh0 = add(sh, [0, lift]);
  const up = norm(sub(sh0, hip)); const lean = deg(Math.atan2(up[0], -up[1])); const L0 = len(sub(sh0, hip)) / 0.875;
  const sp = spine(hip, up, L0, 2 - round); const N = add(sp.N, [0, -lift * 0.12]);
  const pitch = headPitch(lean, (pose.neck || 0) * m + (pose.look || 0));
  const footOf = (a, t, kn, on) => {
    const d = sub(t, a); const p = deg(Math.atan2(d[1], d[0])); const u = norm(sub(a, kn)); const sole = rot([0, 1], p); const flip = sole[0] * u[0] + sole[1] * u[1] < -0.5 ? -1 : 1;
    return [p, on ? clamp(p, 0, 55) : 0, flip];
  };
  const near = t => t[1] > 188 || pose.toeBend;
  const kn = c(j.knee); let an = c(j.ankle); const foot = footOf(an, c(j.toe), kn, near(j.toe)); if (pose.toeBend !== undefined) foot[1] = pose.toeBend; an = onFloor(an, foot);
  let kf; let af; let hf = add(hip, sp.fr, 4); let ff;
  if (j.farKnee) { kf = c(j.farKnee); af = c(j.farAnkle); const t = j.farToe || [j.farAnkle[0] + 11 * m, j.farAnkle[1]]; ff = footOf(af, c(t), kf, near(t)); if (pose.farToeBend !== undefined) ff[1] = pose.farToeBend; af = onFloor(af, ff); } else { const o = [5, -3]; kf = add(kn, o); af = add(an, o); hf = add(hip, o); ff = foot; }
  // bras éloigné
  let eF; let wF; const o = [6, -3]; const shF = add(sh, sp.fr, 5);
  if (j.farElbow) { eF = c(j.farElbow); wF = c(j.farWrist); } else if (farHand) { eF = add(c(farHand.mid), [2, 0]); wF = c(farHand.end); } else { eF = add(c(j.elbow), o); wF = add(c(j.wrist), o); }
  const el = c(j.elbow); const wr = c(j.wrist); const fd = up[0] < -0.35 ? -1 : 1;
  // membres du côté éloigné : à moitié transparents (4.68.1, demande de Gabin), on voit tout de suite ce qui est devant
  const away = g => `<g opacity="${FAR}">${g}</g>`;
  let s = away(armSide(C, L, SHP, shF, eF, wF, true, act, farHandMode, armSign, fd) + (farHandMode === 'grip' ? fistSide(C, L, eF, wF, true, armSign) : ''));
  s += away(legSide(C, L, SHP, hf, kf, af, ff, true, act)) + headBehind(C, L, N, pitch) + headSide(C, L, N, pitch, br, shut) + torsoSide(C, L, SHP, sp, act, br) + legSide(C, L, SHP, hip, kn, an, foot, false, act);
  const f = sp.f; const t = bone(hip, kn);
  s += muscle([f(0.1, -5), f(0.1, -20), f(0.02, -26), f(-0.06, -24), t(0.2, -20), t(0.16, -8), f(0, 0)], act.glute, [[f(0.08, -12), f(0, -17), t(0.14, -14)], [f(0.07, -6), t(0.12, -8)]]);
  return { back: wrap(s), arm: wrap(armSide(C, L, SHP, sh, el, wr, false, act, hand, armSign, fd, hand === 'open' ? pose.flex || 0 : 0)), fist: hand === 'grip' ? wrap(fistSide(C, L, el, wr, false, armSign)) : hand === 'fist' ? wrap(fistSide(C, L, wr, c(fist), false, armSign)) : '' };
}

// ================= LOGO, NUMÉRO =================
export function logoMark(p, w) {
  const k = w / 360; const shape = (c, sw) => `<g fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><rect x="128" y="170" width="68" height="172" rx="20"/><rect x="316" y="170" width="68" height="172" rx="20"/><path d="M86 216V296M426 216V296M196 256H316"/></g>`;
  return `<g transform="translate(${r(p[0] - 256 * k)} ${r(p[1] - 256 * k)}) scale(${k.toFixed(4)})" data-logo="r2f">${shape('#c6ff3d', 60)}${shape('#c6ff3d', 26)}${shape('#f4ffd6', 8)}</g>`;
}

// ================= FACE ET DOS =================
function shoeFront(C, L, a, f, back, hang) {
  const z = v => add(a, [v[0] * f, v[1]]); const lift = L.items && L.items.shoes && L.items.shoes.kind === 'lifting' ? L.items.shoes : null; const sole = lift ? lift.c2 : C.sole;
  if (hang === 'heel') { // sur la pointe, vu de dos : le talon monte, la semelle se voit
    const w = Math.max(0, G0 - a[1] - 14);
    return P(curve([[-9, -8], [9, -8], [11, 3], [11.6, 12 + w * 0.6], [10, 13 + w], [-9, 13 + w], [-11, 12 + w * 0.6], [-10.6, 3]].map(z)), C.shoe) + P(curve([[-9.4, 8], [10, 8], [11, 10 + w * 0.6], [9.6, 14 + w], [-8.6, 14 + w], [-10.4, 10 + w * 0.6]].map(z)), sole) + S(curve([[0, -6], [0.4, 5]].map(z), false), C.shoeS, 3);
  }
  if (hang) return P(curve([[-9, -8], [9, -8], [12, 5], [12, 20], [8, 31], [-7, 31], [-11, 20], [-12, 5]].map(z)), C.shoe) + (back ? P(curve([[-8.6, 3], [8.6, 3], [10, 13], [9, 22], [6.6, 29.6], [-5.6, 29.6], [-9, 22], [-10, 13]].map(z)), sole) : S(curve([[-6, 6], [0, 9], [6, 6]].map(z), false), '#8a90a0', 1.6) + S(curve([[-7, 13], [0, 16], [7, 13]].map(z), false), '#8a90a0', 1.6));
  if (back) return P(curve([[-9, -8], [9, -8], [11, 2], [12, 11], [-11, 11], [-10.6, 2]].map(z)), C.shoe) + P(curve([[-12, 8.4], [12.6, 8.4], [13, 14], [-12, 14]].map(z), true, 0.08), sole) + S(curve([[0, -6], [0.4, 6]].map(z), false), C.shoeS, 3);
  return P(curve([[-9, -8], [9, -8], [12.6, 0], [15.6, 10], [-11.6, 10], [-10.6, 0]].map(z)), C.shoe) + P(curve([[-12.4, 8.4], [16.4, 8.4], [16.6, 14], [-12.4, 14]].map(z), true, 0.08), sole) + (lift ? S(curve([[-10, 0], [1, 3], [12, 0]].map(z), false), lift.c2, 5) : [-3, 1.6].map(y => S(curve([[-5, y], [1.6, y + 1.6], [8, y]].map(z), false), '#8a90a0', 1.5)).join(''));
}

function legFront(C, L, SHP, h, k, a, f, back, act, hang, evert = 0) {
  const shoe = shoeFront(C, L, a, f, back, hang); // evert : pied droit incliné (− = plante du pied vers l'extérieur)
  const ft = bone(h, k, f); const fs = bone(k, a, f); const TH = SHP.thighF; const SH = SHP.shinF; const short = len(sub(k, h)) < 62; const cl = clothLeg(C, L, ft, fs, TH, SH, false); const cov = L.bottom === 'leggings' || L.bottom === 'joggers';
  const SK = cov ? slice(SH, 0.72, 1.05) : SH;
  let s = P(outline(fs, SK), C.skin, `stroke="${C.line}" stroke-opacity=".3" stroke-width="1.2"`) + P(shade(fs, SK, 0.3), C.skinS, 'opacity=".7"') + (evert ? `<g transform="rotate(${r(evert)} ${r(a[0])} ${r(a[1])})">${shoe}</g>` : shoe) + cl.low;
  if (!cov) s += P(outline(ft, slice(TH, 0.4, 1.04)), C.skin) + P(shade(ft, slice(TH, 0.4, 1.04), 0.35), C.skinS, 'opacity=".7"');
  if (!cov && !back) s += S(curve([fs(0.02, 7), fs(0.1, 4), fs(0.1, -4), fs(0.02, -7)], false), C.line, 1.3, 'opacity=".35"');
  if (!cov && back) s += S(curve([fs(0.02, 6), fs(0.03, 0), fs(0.02, -6)], false), C.line, 1.3, 'opacity=".35"');
  s += cl.high();
  if (short && !back) { // cuisse vers nous : le genou est devant
    const c = cov ? C.bot : C.skin; s += circ(k, C.f ? 14 : 16, c, `stroke="${C.line}" stroke-opacity=".35" stroke-width="1.3"`) + (cov ? '' : S(curve([add(k, [-7, 4]), add(k, [0, 8]), add(k, [7, 4])], false), C.line, 1.2, 'opacity=".35"'));
    if (L.items && L.items.knees) s += circ(k, C.f ? 14.6 : 16.6, L.items.knees.c);
  }
  const kk = C.f ? 0.9 : 1; const T = (t, w) => ft(t, w * kk); const Sn = (t, w) => fs(t, w * kk);
  if (act.addu) s += muscle([T(0.1, -3), T(0.16, -10), T(0.36, -14.5), T(0.6, -13), T(0.82, -9), T(0.62, -5), T(0.34, -4)], act.addu, [[T(0.18, -6), T(0.42, -9.5), T(0.7, -9)]]);
  if (!back) {
    s += muscle([T(0.14, 8), T(0.3, 16.5), T(0.55, 16), T(0.78, 12), T(0.84, 7), T(0.6, 5), T(0.3, 4)], act.quad, [[T(0.24, 10), T(0.5, 12), T(0.78, 9)]]);
    s += muscle([T(0.08, 3), T(0.2, 5), T(0.5, 5.5), T(0.76, 3.5), T(0.8, 0), T(0.72, -3.5), T(0.45, -6), T(0.2, -5)], act.quad, [[T(0.16, 0), T(0.45, 0), T(0.74, 0)]]);
    s += muscle([T(0.42, -7), T(0.56, -13), T(0.74, -12.4), T(0.88, -8), T(0.8, -4), T(0.6, -5.4)], act.quad, [[T(0.54, -9), T(0.72, -9), T(0.84, -6.4)]]);
    if (act.calf) s += [[1, 14], [-1, 13]].map(([d, w]) => muscle([Sn(0.12, d * (w - 4)), Sn(0.3, d * w), Sn(0.48, d * (w - 2.5)), Sn(0.4, d * 7), Sn(0.22, d * 7)], act.calf * 0.7)).join('');
  } else {
    s += muscle([T(0.18, 2), T(0.26, 13), T(0.5, 13.5), T(0.78, 10), T(0.94, 9), T(0.82, 3), T(0.5, 1)], act.ham, [[T(0.26, 7), T(0.54, 7.6), T(0.86, 7)]]);
    s += muscle([T(0.2, 0), T(0.28, -11), T(0.5, -12), T(0.76, -9.6), T(0.94, -7.4), T(0.8, -3), T(0.5, -1)], act.ham, [[T(0.28, -6), T(0.54, -6.4), T(0.86, -5.6)]]);
    s += muscle([Sn(0.07, 2), Sn(0.14, 10.5), Sn(0.3, 14), Sn(0.45, 11), Sn(0.52, 4), Sn(0.36, 1), Sn(0.18, 1)], act.calf, [[Sn(0.14, 6), Sn(0.3, 8), Sn(0.46, 6)]]);
    s += muscle([Sn(0.08, -1), Sn(0.14, -9.6), Sn(0.32, -13.4), Sn(0.5, -10), Sn(0.57, -3), Sn(0.38, 0), Sn(0.18, 0)], act.calf, [[Sn(0.15, -5), Sn(0.33, -7.6), Sn(0.5, -5.6)]]);
  }
  return s;
}

function handFront(C, L, el, wr, f, hand) {
  const u = norm(sub(wr, el)); const a = deg(Math.atan2(u[0], -u[1])); const k = C.f ? 0.86 : 1; const h = p => add(wr, rot([p[0] * f * k, p[1] * k], a)); const col = handC(C, L, false); const cs = handS(C, L, false);
  if (hand === 'grip') return P(curve([[-9, 14], [-12, 4], [-12, -5], [-8.5, -9], [0, -10], [8.5, -9], [12, -5], [11.6, 4], [7, 14]].map(h)), col, `stroke="${C.line}" stroke-opacity=".45" stroke-width="1.3"`) + [-6, 0.5, 7].map(x => S(`M${h([x, -9]).map(r)}L${h([x * 0.9, -1]).map(r)}`, C.line, 1.2, 'opacity=".45"')).join('') + P(curve([[-12, 3], [-8.4, 2], [-3, 7], [-5, 11], [-9.6, 9]].map(h)), cs) + strapGear(L, h([0, 15]), a + 180, false);
  return P(curve([[-5.5, 4], [5.5, 4], [8, -5], [7.6, -15], [4.4, -24], [-1, -25], [-5, -18], [-7, -6]].map(h)), col) + P(curve([[-5, 1], [-10.6, -5], [-11.4, -13], [-8.4, -13.6], [-5, -8]].map(h)), cs);
}
function armFront(C, L, SHP, A, E, W, f, back, act, hand, main, over = true) {
  const B = SHP.B.arm; const u = norm(sub(W, E)); const end = hand === 'grip' && len(sub(W, E)) > 26 ? add(W, u, -11) : W; const fu = bone(A, E, f); const ff = bone(E, end, f); const mu = (t, w) => fu(t, w * B); const mf = (t, w) => ff(t, w * B); const o = `stroke="${C.line}" stroke-opacity=".4" stroke-width="1.3"`;
  const inner = prof => curve([...prof.map(([t, , w]) => ff(t, -w * 0.2)), ...[...prof].reverse().map(([t, , w]) => ff(t, -w))]);
  const under = P(outline(ff, SHP.farm), C.skin, o) + P(outline(fu, SHP.uarm), C.skin, o);
  let s = (over ? foreEdge(C, ff, SHP, C.skin, foldOf(A, E, W), false) : '') + P(outline(ff, SHP.farm), C.skin) + P(inner(SHP.farm), C.skinS, 'opacity=".6"') + sleeve(C, L, ff, SHP, false, 'f') + wristGear(L, ff, SHP, false, main);
  s += muscle([mf(0.02, 3), mf(0.18, 10.5), mf(0.42, 9), mf(0.72, 5), mf(0.5, 0), mf(0.2, -2)], act.farm, [[mf(0.1, 4), mf(0.35, 5), mf(0.62, 3)]]);
  const fore = s; s = P(outline(fu, SHP.uarm), C.skin) + P(shade(fu, SHP.uarm, 0.3), C.skinS, 'opacity=".5"') + sleeve(C, L, fu, SHP, false, 'u');
  const [a, b] = back ? [act.bic * 0.6, act.tri] : [act.bic, act.tri * 0.55];
  if (back) { s += muscle([mu(0.45, 5), mu(0.6, 11.5), mu(0.8, 10), mu(0.98, 6), mu(0.85, 3), mu(0.62, 3)], a); s += muscle([mu(0.2, 5), mu(0.34, 9.6), mu(0.56, 8), mu(0.72, 3), mu(0.92, 0), mu(0.7, -5), mu(0.5, -9), mu(0.3, -9), mu(0.18, -3)], b, [[mu(0.26, 5), mu(0.46, 5.5), mu(0.68, 2)], [mu(0.26, -5), mu(0.48, -5.5), mu(0.7, -2.5)]]); }
  else { s += muscle([mu(0.3, 8), mu(0.5, 10.6), mu(0.7, 9), mu(0.62, 6), mu(0.44, 5)], b); s += muscle([mu(0.26, 1), mu(0.38, 7.4), mu(0.58, 9), mu(0.8, 6), mu(0.96, 1), mu(0.82, -5.6), mu(0.58, -9), mu(0.38, -7)], a, [[mu(0.36, 3), mu(0.6, 4.4), mu(0.86, 1.4)], [mu(0.38, -3), mu(0.6, -4.4), mu(0.84, -2.4)]]); }
  s += muscle([mu(-0.14, 5), mu(0, 14), mu(0.2, 15), mu(0.4, 9), mu(0.52, 2), mu(0.34, -5), mu(0.12, -9), mu(-0.08, -6)], act.delt, [[mu(-0.02, 6), mu(0.2, 8), mu(0.46, 3)], [mu(0, -2), mu(0.2, -1), mu(0.44, 1)]]);
  s += S(curve([mu(0.48, -8), mu(0.66, -4), mu(0.72, 3)], false), C.line, 1.2, 'opacity=".25"');
  return under + (over ? s + fore : fore + s); // over : avant-bras du côté de celui qui regarde
}

/** Personnage de face (ou de dos). → { legs, body, head, arms } */
export function drawFront({ L, f, pose, back, act, br, hand, noLegs, shorts, noHead, hang, gripFront, foreOver = true }) {
  const C = palette(L); const SHP = shapesOf(L.body); const B = SHP.B; const K = B.k; const it = L.items || {}; const U = 1 / UNIT; const wrap = s => (s ? `<g transform="scale(${UNIT})">${s}</g>` : '');
  const cx = f.c * U; const lift = (pose.lift || 0) * U; const hipY = f.hy * U; const shY = f.R.shoulder[1] * U; const ny = shY + lift; const tw = f.shHalf / 21; const sft = f.shift * U; const bend = pose.bend || 0;
  const at = v => clamp(v / 116, 0, 1.2); const Y = v => hipY - (v * (hipY - ny)) / 116; const X = (x, v) => cx + x * mix(1, tw, at(v)) + sft * at(v);
  const p = (x, v) => [X(x, v), Y(v)]; const q = (x, dy) => [X(x, 116), shY + dy]; // q : repéré par rapport à la ligne d'épaules
  const both = fn => [1, -1].map(fn).join(''); const mir = a => curve([...a.map(o => p(o[0], o[1])), ...[...a].reverse().filter(o => o[0]).map(o => p(-o[0], o[1]))]);
  const flare = 3 * act.lat + 1.8 * br.lung; const sx = B.shz; const top = L.top || 'tee';
  const legs = noLegs && !shorts ? '' : both(d => { const s = d === 1 ? f.R : f.L; const h = [cx + B.hipJ * d, hipY]; return legFront(C, L, SHP, h, [s.knee[0] * U, s.knee[1] * U], [s.ankle[0] * U, s.ankle[1] * U], d, back, act, hang, d === 1 ? pose.evert || 0 : 0); });
  // buste : contour (épaules comprises), puis haut
  const trunk = [[13, -15], [30, -10], [B.hip, 8], [B.hip2, 26], [B.waist, 42], [B.rib + flare * 0.4, 62], [B.chest + flare, 84]];
  const R = [...trunk.map(o => p(...o)), q(sx + 1, 16), q(sx + 6 * K, 2), q(sx - 1, -12 * K), [X(B.trap, 116), mix(shY - 13 * K, ny - 17, 0.6)], ...(noHead ? [[X(B.neck, 116), ny - 17]] : [[X(B.neck, 116), ny - 24], [X(B.neck2, 116), ny - 34]])];
  const M = a => a.map(o => [2 * (cx + sft * at((hipY - o[1]) / ((hipY - ny) / 116 || 1))) - o[0], o[1]]);
  const full = a => curve([...a, ...M([...a].reverse())]);
  let s = P(full(R), C.skin);
  const side = trunk.slice(2);
  if (top === 'bra') {
    s += both(d => P(curve([p(d * B.hip, 8), p(d * B.hip2, 26), p(d * B.waist, 42), p(d * B.rib, 62), p(d * (B.rib - 9), 58), p(d * (B.waist - 8), 40), p(d * (B.hip2 - 6), 22)]), C.skinS, 'opacity=".55"'));
    if (!back) s += S(curve([p(0, 58), p(0, 40), p(0, 26)], false), C.skinS, 1.6) + both(d => S(curve([p(d * 11, 56), p(d * 12, 40), p(d * 9, 24)], false), C.skinS, 1.5, 'opacity=".8"')) + S(`M${p(0, 22).map(r)}v2.4`, C.line, 2, 'opacity=".5"');
    s += P(curve([p(B.rib - 0.5, 57), p(B.chest + flare * 0.6, 74), p(B.chest + flare, 86), p(27 * K, 97), p(22 * K, 118), p(16 * K, 128), p(14 * K, 118), p(12 * K, back ? 104 : 98), p(0, back ? 98 : 92), p(-12 * K, back ? 104 : 98), p(-14 * K, 118), p(-16 * K, 128), p(-22 * K, 118), p(-27 * K, 97), p(-B.chest - flare, 86), p(-B.chest - flare * 0.6, 74), p(-B.rib + 0.5, 57)], true, 0.13), C.top) + S(curve([p(B.rib - 1, 60), p(0, 58), p(-B.rib + 1, 60)], false), '#fff', 1.8, 'opacity=".35"');
  } else {
    const nk = back ? [[8, 130], [0, 127]] : [[9.4, 122], [0, top === 'tank' ? 108 : 116]];
    const edge = top === 'tank' ? [p(B.chest + flare, 82), p(32 * K, 96), p(23 * K, 118), p(16 * K, 134)] : [p(B.chest + flare, 82), q(sx + 1, 14), q(sx + 6.6 * K, 1), q(sx - 1, -12.8 * K), [X(B.trap, 116), mix(shY - 13.6 * K, ny - 17.6, 0.6)], p(16 * K, 137)];
    const a = [...side.slice(0, -1).map(o => p(...o)), ...edge, ...nk.map(o => p(o[0] * (o[0] ? K : 1), o[1]))];
    s += P(curve([...a, ...M([...a].reverse()).slice(1)]), C.top);
    s += shadow(curve([p(-B.hip, 8), p(-B.hip2, 26), p(-B.waist, 42), p(-B.rib - flare * 0.4, 62), p(-B.chest - flare, 82), p(-28 * K, 72), p(-17 * K, 42), p(-18 * K, 14)]), 0.25);
    s += S(curve([p(16 * K, 134), ...nk.map(o => p(o[0] * K, o[1])), p(-nk[0][0] * K, nk[0][1]), p(-16 * K, 134)], false), '#fff', 1.8, 'opacity=".35"');
    if (!back) s += both(d => S(curve([p(d * 5, 68), p(d * 18, 65), p(d * (B.chest - 6), 72)], false), '#070a18', 1.7, 'opacity=".28"') + S(curve([p(d * (B.waist - 2), 44), p(d * 14, 36), p(d * 5, 39)], false), '#070a18', 1.6, 'opacity=".22"'));
  }
  // numéro, logo
  const tp = it.topPattern;
  if (tp && tp.kind === 'logo' && top !== 'bra') s += logoMark(p(0, back ? 74 : 84), back ? 42 : 28);
  if (tp && tp.kind === 'number' && top !== 'bra') { const t = L.number || '23'; const c = p(0, back ? 58 : 54); s += `<text x="${r(c[0])}" y="${r(c[1])}" font-size="${r((back ? 34 : 24) * (Array.from(t).length > 2 ? 0.75 : 1))}" font-weight="900" text-anchor="middle" fill="${L.numberInk || '#f8fafc'}" font-family="sans-serif">${esc(t)}</text>`; }
  // muscles
  if (back) {
    s += both(d => {
      const sc = [X(d * K * mix(24, 18, clamp(act.lat + act.trap)), 95), ny + 21 - lift * 0.75]; const ro = mix(-30, -8, clamp(act.lat)); const sq = a => curve(a.map(v => { const w = rot(v, ro); return [sc[0] + w[0] * d * K, sc[1] + w[1]]; }), false);
      return muscle([p(3 * d, 20), p(15 * d * K, 34), p(26 * d * K, 48), p((B.rib + 1.5 + flare * 0.5) * d, 68), p((B.chest + flare - 0.5) * d, 86), q(sx * d, 15), q((sx - 5) * d, 9), p(27 * d * K, 92), p(14 * d * K, 83), p(3 * d, 72)], act.lat, [[p(5 * d, 27), p(22 * d * K, 54), p(36 * d * K, 84), q((sx - 1) * d, 12)], [p(4 * d, 44), p(18 * d * K, 66), p(33 * d * K, 88), q((sx - 3) * d, 11)], [p(4 * d, 68), p(18 * d * K, 78), p(33 * d * K, 91)]])
        + muscle([p(d, 130), p(10 * d * K, 133), p(21 * d * K, 127), q(33 * d * K, -7), p(24 * d * K, 111), p(11 * d * K, 95), p(1.5 * d, 64)], act.trap, [[p(2 * d, 122), p(15 * d * K, 122), q(28 * d * K, -5)], [p(2 * d, 104), p(12 * d * K, 112), q(24 * d * K, 1)], [p(2 * d, 82), p(9 * d * K, 100), p(19 * d * K, 112)]])
        + S(sq([[-8, -14], [-7, 6], [0, 19], [8, 6], [14, -8]]), '#070a18', 1.7, 'opacity=".32"');
    }) + S(`M${p(0, 122).map(r)}L${p(0, 16).map(r)}`, '#070a18', 2, 'opacity=".35"');
  } else {
    s += both(d => muscle([p(3 * d, 94), p(16 * d * K, 100), q((sx - 8) * d, 3), q((sx - 4) * d, 14), p((B.chest - 3) * d, 76), p(17 * d * K, 67), p(4 * d, 71)], act.chest, [[p(5 * d, 90), p(20 * d * K, 94), q((sx - 9) * d, 8)], [p(5 * d, 83), p(20 * d * K, 85), q((sx - 7) * d, 14)], [p(6 * d, 76), p(18 * d * K, 75), p((B.chest - 8) * d, 80)]])
      + (act.lat ? muscle([p((B.waist + 1) * d, 50), p((B.rib + flare * 0.4) * d, 64), p((B.chest + flare - 0.5) * d, 82), p((B.chest - 5) * d, 78), p((B.rib - 5) * d, 62)], act.lat * 0.6) : '')
      + (act.core ? [[62, 50], [48, 37], [35, 24]].map(([a, b]) => muscle([p(2 * d, a), p(9 * d * K, a + 0.6), p(12.6 * d * K, (a + b) / 2), p(9 * d * K, b), p(2 * d, b + 0.4)], act.core)).join('') + muscle([p(15 * d * K, 58), p((B.rib - 4) * d, 60), p((B.waist - 2) * d, 42), p((B.hip2 - 4) * d, 24), p(15 * d * K, 18), p(16 * d * K, 38)], act.core * 0.75, [[p(17 * d * K, 52), p((B.waist - 5) * d, 44)], [p(18 * d * K, 40), p((B.waist - 5) * d, 32)]]) : ''));
  }
  // bas : hanches
  if (!noLegs || shorts) {
    const e = L.bottom === 'joggers' ? 5 : L.bottom === 'shorts' || !L.bottom ? 3 : 1; const W = [[13, -17], [30, -14], [B.hip + e, 4], [B.hip + e * 0.5, 16], [0, 12]];
    s += P(mir(W), C.bot) + S(curve([p(B.hip + 0.6, 15), p(0, 11), p(-B.hip - 0.6, 15)], false), '#fff', 3, 'opacity=".22"') + S(`M${p(0, 7).map(r)}L${p(0, -13).map(r)}`, '#070a18', 2, 'opacity=".4"');
    if (act.gmed) s += both(d => muscle([p((B.hip2 - 1) * d, 24), p((B.hip + e - 1) * d, 10), p((B.hip + e - 1) * d, -4), p((B.hip - 8) * d, -5), p((B.hip - 13) * d, 8), p((B.hip2 - 9) * d, 21)], act.gmed, [[p((B.hip2 - 4) * d, 19), p((B.hip - 3) * d, 8), p((B.hip - 3) * d, -1)]]));
    if (back) s += both(d => S(curve([p(4 * d, -14), p(16 * d, -19), p((B.hip - 5) * d, -12)], false), '#070a18', 1.8, 'opacity=".35"') + muscle([p(2 * d, 7), p(16 * d, 11), p((B.hip - 1) * d, 2), p((B.hip - 2) * d, -12), p(17 * d, -19), p(3 * d, -14)], act.glute, [[p(5 * d, 4), p(17 * d, -2), p((B.hip - 5) * d, -8)], [p(5 * d, -4), p(15 * d, -10), p(24 * d, -14)]]));
  }
  const g = it.waist;
  if (g && g.kind === 'belt') s += P(curve([p(B.hip2 + 2.6, 14), p(B.hip2 + 1, 24), p(B.waist + 2.4, 34), p(0, 32), p(-B.waist - 2.4, 34), p(-B.hip2 - 1, 24), p(-B.hip2 - 2.6, 14), p(0, 11)], true, 0.1), g.c) + (back ? '' : P(curve([p(-7, 30), p(7, 30), p(7, 14), p(-7, 14)], true, 0.03), 'none', `stroke="${g.c2}" stroke-width="3"`) + S(`M${p(0, 22).map(r)}h7`, g.c2, 2.4));
  if (g && g.kind === 'fanny') s += S(curve([p(B.hip2 + 2, 20), p(0, 15), p(-B.hip2 - 2, 20)], false), g.c2, 3.6) + (back ? '' : P(curve([p(-14, 20), p(14, 20), p(16, 11), p(9, 2), p(-9, 2), p(-16, 11)]), g.c) + S(curve([p(-10, 15), p(10, 15)], false), g.c2, 1.6));
  const n = it.neck; let neck = '';
  if (n && n.kind === 'towel') neck = both(d => S(curve([p(9 * d, 135), p(20 * d * K, 122), p(22 * d * K, back ? 117 : 100), p(22 * d * K, back ? 114 : 64)], false), n.c, 12, 'stroke-linecap="butt"') + (back ? '' : S(`M${p(22 * d * K - 6, 69).map(r)}h12`, n.c2, 2))) + (back ? S(curve([p(-14, 133), p(0, 128), p(14, 133)], false), n.c, 12) : '');
  else if (n) { const ch = n.kind === 'chain'; const co = ch ? n.c : n.kind === 'medal' ? n.c2 : '#cbd5e1'; const low = back ? 126 : ch ? 104 : 88; const e = p(0, low); neck = S(curve([p(-11 * K, 134), p(-7 * K, back ? 129 : mix(134, low, 0.6)), e, p(7 * K, back ? 129 : mix(134, low, 0.6)), p(11 * K, 134)], false), co, ch ? 2.6 : n.kind === 'medal' ? 3 : 1.8) + (back || ch ? '' : n.kind === 'medal' ? circ(add(e, [0, 7]), 8, n.c, 'stroke="#a16207" stroke-width="1.5"') : P(curve([add(e, [-4, 0]), add(e, [5, 0]), add(e, [5, 6]), add(e, [-4, 6])], true, 0.1), n.c, `stroke="${n.c2}" stroke-width="1"`)); }
  // tête
  const hc = [f.headC[0] * U, f.headC[1] * U - 3 * (1 - bend)];
  const head = noHead ? '' : headFront(C, L, hc, ny - 12, br, back, bend);
  // bras : les épaules du personnage sont un peu plus étroites que le squelette
  const arm = d => {
    const a = d === 1 ? f.R : f.L; const S0 = [a.shoulder[0] * U, a.shoulder[1] * U]; const A = [X(sx * d, 116), S0[1]]; const dx = A[0] - S0[0];
    const E = [a.elbow[0] * U + dx * 0.6, a.elbow[1] * U]; const W = [a.wrist[0] * U + (hand === 'grip' || gripFront ? 0 : dx * 0.3), a.wrist[1] * U];
    return { a: armFront(C, L, SHP, A, E, W, d, back, act, hand, d === 1, foreOver), h: handFront(C, L, E, W, d, hand) };
  };
  const R1 = arm(1); const L1 = arm(-1);
  return { legs: wrap(legs), body: wrap(s + neck), head: wrap(head), arms: wrap(R1.a + L1.a), hands: wrap(R1.h + L1.h) };
}

// ================= DESSUS =================
export function drawTop({ L, t, th, legs, act, br, hand }) {
  const C = palette(L); const SHP = shapesOf(L.body); const K = SHP.B.k; const U = 1 / UNIT; const c = p => [p[0] * U, p[1] * U]; const it = L.items || {}; const wrap = s => `<g transform="scale(${UNIT})">${s}</g>`;
  const cx = t.c * U; const hy = t.y * U; const s0 = c(t.s0); const S1 = (x, y) => add(s0, rot([x, y], th)); const top = L.top || 'tee'; let s = '';
  if (legs === 'seated') s += [-1, 1].map(d => { const h = [cx + 17 * d, hy + 8]; const k = [cx + 25 * d, hy - 88]; const f = bone(h, k, -d); const p = slice(SHP.thighF, -0.12, 1.04); const long = L.bottom === 'leggings' || L.bottom === 'joggers'; return P(curve([[k[0] - 11, k[1] - 2], [k[0] + 11, k[1] - 2], [k[0] + 11, k[1] - 26], [k[0] + 5, k[1] - 34], [k[0] - 5, k[1] - 34], [k[0] - 11, k[1] - 26]]), C.shoe) + P(outline(f, p), C.skin) + P(outline(f, slice(SHP.thighF, -0.12, long ? 1.04 : L.bottom === 'bike' ? 0.86 : 0.66, 2)), C.bot) + shadow(shade(f, slice(SHP.thighF, -0.12, 0.66, 2), 0.3), 0.3); }).join('');
  else if (legs === 'standing') s += [-1, 1].map(d => { const a = [cx + 34 * d, hy + 4]; const z = v => add(a, rot([v[0], v[1]], 6 * d)); return P(curve([[-11, 14], [11, 14], [13, -6], [12, -24], [5, -33], [-5, -33], [-12, -24], [-13, -6]].map(z)), C.shoe) + [-20, -13, -6].map(y => S(`M${z([-6, y]).map(r)}L${z([6, y]).map(r)}`, '#8a90a0', 1.6)).join(''); }).join('');
  s += P(curve([[cx - 34, hy + 2], [cx - 26, hy - 16], [cx, hy - 20], [cx + 26, hy - 16], [cx + 34, hy + 2], [cx + 26, hy + 22], [cx, hy + 27], [cx - 26, hy + 22]]), C.bot);
  // buste vu du dessus : ovale des épaules qui tourne
  const w = 1 + 0.05 * br.lung; const tor = [[-47 * K, 2], [-38 * K, -15 * w], [-16, -21 * w], [0, -20 * w], [16, -21 * w], [38 * K, -15 * w], [47 * K, 2], [36 * K, 17], [14, 21], [0, 19], [-14, 21], [-36 * K, 17]];
  s += P(curve(tor.map(o => S1(...o))), C.skin) + P(curve((top === 'tank' || top === 'bra' ? tor.map(([x, y]) => [x * 0.84, y]) : tor).map(o => S1(...o))), C.top) + shadow(curve([[-36 * K, 17], [-14, 21], [0, 19], [14, 21], [36 * K, 17], [20, 10], [-20, 10]].map(o => S1(...o))), 0.28);
  const m = Math.max(act.lat, act.trap); const back2 = d => [[4 * d, 14], [15 * d, 19], [34 * d * K, 15], [36 * d * K, 8], [18 * d, 8], [5 * d, 8]];
  if (m) s += [-1, 1].map(d => muscle(back2(d).map(o => S1(...o)), m)).join('');
  if (act.chest) s += [-1, 1].map(d => muscle([[3 * d, -18], [16 * d, -20], [33 * d * K, -14], [30 * d * K, -8], [14 * d, -11], [3 * d, -11]].map(o => S1(...o)), act.chest)).join('');
  if (act.core) s += [-1, 1].map(d => muscle([[cx + 22 * d, hy - 17], [cx + 31 * d, hy - 8], [cx + 31 * d, hy + 10], [cx + 23 * d, hy + 2]].map(o => o), act.core) + S(curve([[cx + 14 * d, hy - 19], S1(20 * d, -15)], false), '#ff6a3d', 4, `opacity="${r(act.core * 0.5)}"`)).join('');
  const arm = (a, d) => { const A0 = c(a.shoulder); const A = add(A0, norm(sub(s0, A0)), 6); const E = c(a.elbow); const W = c(a.wrist); return armFront(C, L, SHP, A, E, W, d, false, { ...act, tri: act.tri / 0.55 }, hand, d === 1) + handFront(C, L, E, W, d, hand); };
  s += arm(t.R, 1) + arm(t.L, -1);
  if (it.neck && it.neck.kind === 'towel') s += S(curve([S1(-24, -16), S1(-18, 14), S1(0, 20), S1(18, 14), S1(24, -16)], false), it.neck.c, 11);
  s += headTop(C, L, add(s0, rot([0, -5], th)), th);
  return wrap(s);
}
void rad; void mixPt;
