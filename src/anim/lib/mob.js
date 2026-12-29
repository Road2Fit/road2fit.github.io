// Bibliothèque : mollets, tibias, mobilité et étirements.
import { calfRaise } from '../scenes-legs';
import { calfBack } from '../scenes-alt';
import { db, line, mat, pad, pt, rect, shoulderOf, wood } from '../kit';
import { ANKLE_Y, F, FL, FOOT, G, HIP, P, S, band, benchAt, chain, chainF, chair, cyc, each, front, fwd, gear, halfKneel, kb, kneelUp, move, plus, post, rad, side, smooth, still, stoolF, swiss, to, trx, wallAt } from './base';
import { quad, quadFar } from './hips';
import { plank, shoulderXFor } from '../scenes-pull';

const A = ANKLE_Y;
const C = 160;
const SH = shoulderOf(HIP, -90);
const st = (o = {}) => P(HIP, -90, { foot: FOOT, footBend: -1, handBend: 1, ...o });
const TAU = Math.PI * 2;
const LIE = [190, 191];
const SHL = shoulderOf(LIE, 180);
const m = (scene, note, o = {}) => S(scene, note, { mob: true, ...o });

// ---- mollets ----
const calf = follow => gear(calfRaise({}), follow);
/** Un ou deux pieds sur le bord d'une marche : le talon descend sous la marche puis remonte. */
function onEdge({ single = false, follow = [], o = {}, equip = [], bent = false }) {
  const mk = (dy, toe) => { const ank = [150 + dy * 0.12, 172 - dy]; const hip = bent ? [ank[0] - 10, ank[1] - 74] : [ank[0], ank[1] - 83]; return P(hip, bent ? -80 : -90, { foot: ank, footBend: -1, toe, handBend: 1, arm: [90, 90], ...(single ? { farFoot: [ank[0] - 26, ank[1] - 26], farToe: 60, farFootBend: -1 } : {}), ...o }); };
  return side([mk(-9, -24), mk(12, 46)], { trace: false, equip: [wood(158, 180, 26, 20), ...equip], follow });
}
const donkey = () => { const mk = (dy, toe) => { const hip = [128 + dy * 0.3, 112 - dy]; const t = -4; return P(hip, t, { foot: [128 + dy * 0.35, A - dy], footBend: -1, toe, hand: [188, 142], handBend: 1 }); }; return side([mk(0, 0), mk(15, 60)], { trace: 'hip', equip: [pad([174, 147], [236, 147], 9), line([180, 152], [180, G], 3), line([226, 152], [226, G], 3)] }); };
const soleus = () => { const mk = (dy, toe) => P([136 + dy * 0.3, 122 - dy], -76, { foot: [150 + dy * 0.35, A - dy], footBend: -1, toe, arm: [90, 90] }); return side([mk(0, 0), mk(14, 58)], { trace: 'hip' }); };
const seatedCalf = () => { const hip = [124, 150]; const mk = (dy, toe) => P(hip, -90, { foot: [166, A - dy], footBend: -1, toe, hand: [158, 140 - dy * 0.8], handBend: 1 }); return side([mk(0, 0), mk(13, 54)], { trace: 'knee', equip: benchAt(96, 146, 158), follow: [{ ...db('knee', 10), dx: -4, dy: -14 }] }); };
function tipHeel() {
  const step = (x1, x2, lift, toe, ftoe) => P([150, 111 - lift], -90, { foot: [150 + x1, A - Math.max(0, lift)], farFoot: [150 + x2, A - Math.max(0, lift)], footBend: -1, farFootBend: -1, toe, farToe: ftoe, arm: [90, 86] });
  const T = 42; const H = -30; const mid = (lift, toe, near) => P([150, 109 - lift], -90, { foot: [150, A - Math.max(0, lift) - (near ? 12 : 0)], farFoot: [150, A - Math.max(0, lift) - (near ? 0 : 12)], footBend: -1, farFootBend: -1, toe, farToe: toe, arm: [90, 86] });
  return side(chain([[step(13, -13, 11, T, T), 0], [mid(11, T, false), 0.4], [step(-13, 13, 11, T, T), 0.4], [mid(11, T, true), 0.4], [step(13, -13, 11, T, T), 0.4], [step(13, -13, 0, H, H), 0.6], [mid(0, H, false), 0.4], [step(-13, 13, 0, H, H), 0.4], [mid(0, H, true), 0.4], [step(13, -13, 0, H, H), 0.4], [step(13, -13, 11, T, T), 0.6]], 120), { loop: 'cycle', trace: false });
}
// ---- tibias ----
const wallTib = () => { const mk = toe => P([140, 114], -90, { foot: [166, A], footBend: -1, toe, arm: [90, 90] }); return side([mk(0), mk(-34)], { trace: false, equip: [wallAt(116)] }); };
const benchTib = () => { const mk = toe => P([150, 147], -96, { foot: [231, 168], footBend: -1, toe, hand: [136, 148], handBend: 1 }); return side([mk(-30), mk(-84)], { trace: false, equip: benchAt(110, 190, 156), follow: [db('toe', 8)] }); };
const floorSit = (toe, o = {}) => { const hip = [130, 190]; return P(hip, -102, { foot: [213, 188], footBend: -1, toe, farFoot: [176, A], farToe: 0, farFootBend: -1, hand: [98, 194], handBend: -1, ...o }); };
const bandTib = () => side([floorSit(-88), floorSit(-34)], { trace: false, equip: [mat(84, 150), ...post(276, 168)], follow: [band([276, 178], { at: 'toe' })] });

// ---- hanches ----
const lungeRock = (hip, equip = [], follow = [], o = {}) => side([halfKneel({ hand: pt(shoulderOf([150, 152], -90), 30, 40), handBend: 1, ...o }, [150, 152]), halfKneel({ hand: pt(shoulderOf(hip, -90), 30, 40), handBend: 1, ...o }, hip)], { trace: 'hip', equip: [mat(88, 60), ...equip], follow });
const trxHip = () => side([halfKneel({ hand: pt(shoulderOf([150, 152], -90), 34, -36), handBend: 1 }, [150, 152]), halfKneel({ hand: pt(shoulderOf([166, 155], -96), 28, -45), handBend: 1 }, [166, 155], -96)], { trace: 'hip', equip: [mat(88, 60)], follow: [trx([262, -40])] });
function spider(open) {
  const an = [64, 190]; const p0 = plank(an, [shoulderXFor(an, 144), 144], {}); const H = [shoulderXFor(an, 144) + 1, 196];
  const base = { hand: H, farHand: H, handBend: 1, farHandBend: 1, footBend: -1, farFootBend: -1, farFoot: an, farToe: 75 };
  const pl = P(p0.hip, p0.torso, { ...base, foot: an, toe: 75 });
  const hip = [134, 162]; const t = -18; const lu = P(hip, t, { ...base, foot: [172, A], toe: 0 }); const s = shoulderOf(hip, t);
  if (!open) return side(chain([[pl, 0], [P([130, 150], -8, { ...base, foot: [118, 176], toe: 40 }), 0.45], [lu, 0.45], [lu, 0.9], [P([130, 150], -8, { ...base, foot: [118, 176], toe: 40 }), 0.45], [pl, 0.45], [pl, 0.2]], 100), { loop: 'cycle', trace: false, hands: 'flat' });
  const el = { ...lu, hand: [s[0] - 6, 184] }; const up = { ...lu, hand: pt(s, 2, -53) };
  return side(chain([[lu, 0], [el, 0.7], [el, 0.4], [{ ...lu, hand: pt(s, 46, -8) }, 0.6], [up, 0.6], [up, 0.7], [{ ...lu, hand: pt(s, 46, -8) }, 0.6], [lu, 0.6], [lu, 0.2]], 100), { loop: 'cycle', trace: false });
}
const thomas = () => { const hip = [186, 139]; const s = shoulderOf(hip, 180); const mk = a => P(hip, 180, { leg: [a, a + 66], toe: a + 18, farFoot: [196, 104], farFootBend: -1, farToe: 30, hand: pt(s, 40, -26), handBend: 1 }); return side([mk(4), mk(20)], { trace: 'knee', hands: 'grip', equip: benchAt(92, 198, 150) }); };
/** Assis au sol, genoux qui basculent d'un côté puis de l'autre (de face). s = 1 : vers la droite de l'image. */
function ninety(one) {
  const R = s => (s > 0 ? { knee: [206, 188], foot: [180, 195] } : s < 0 ? { knee: [182, 186], foot: [214, 194] } : { knee: [196, 160], foot: [204, 194] });
  const mirror = q => [2 * C - q[0], q[1]];
  const mk = s => { const r = R(s); const l = one ? { knee: [124, 189], foot: [90, 195] } : (() => { const q = R(-s); return { knee: mirror(q.knee), foot: mirror(q.foot) }; })(); return F(C, 184, { hand: [198, 188], handBend: 1, ...r, kneeL: l.knee, footL: l.foot }); };
  return front(chainF([[mk(1), 0], [mk(1), 0.3], [mk(0), 0.6], [mk(-1), 0.6], [mk(-1), 0.3], [mk(0), 0.6], [mk(1), 0.6]]), { loop: 'cycle', trace: false, hands: 'flat', equip: [mat(74, 172)] });
}
function kneeHug() {
  const S0 = { farFoot: FOOT, farHandBend: 1 }; const down = st({ ...S0, hand: pt(SH, 4, 53) }); const up = st({ ...S0, foot: [180, 120], toe: 40, hand: [186, 92] });
  const upF = st({ foot: FOOT, farFoot: [180, 120], farToe: 40, hand: [186, 92] });
  return side(chain([[down, 0], [up, 0.7], [up, 0.6], [down, 0.6], [upF, 0.7], [upF, 0.6], [down, 0.6]]), { loop: 'cycle', trace: false, hands: 'open' });
}
const hipCircles = () => front(cyc(t => { const a = t * TAU; return F(C + 10 * Math.cos(a), 113 + 3 * Math.sin(a), { foot: [182, A], footL: [138, A], lean: -7 * Math.cos(a), hand: [C + 10 * Math.cos(a) + 26, 106], handL: [C + 10 * Math.cos(a) - 26, 106], handBend: 1 }); }), { loop: 'cycle', trace: false, leans: true });
const groin = () => front([[0, 104, 196], [0.72, 112, 194]].map(([b, , y]) => F(C, 186, { bend: b, foot: [238, 194], hand: [C + 9, b ? y : 188], handBend: 1 })), { trace: false, hands: 'flat', equip: [mat(70, 180)] });
const frog = () => { const H = [176, 196]; const mk = (hip, t) => P(hip, t, { foot: [68, 192], footBend: -1, kneeAt: [110, 193], toe: 160, hand: H, handBend: 1 }); const hk = (deg) => to([110, 193], deg, 42); return side([mk(hk(-84), -8), mk(hk(-128), 6)], { trace: 'hip', hands: 'flat', equip: [mat(50, 146)] }); };
const legSwing = () => side(chain([[st({ hand: pt(SH, 6, 52), farFoot: FOOT, foot: [212, 166], toe: -28, farHand: pt(SH, 24, 26) }), 0], [st({ hand: pt(SH, 6, 52), farFoot: FOOT, foot: [152, 188], toe: 10, farHand: pt(SH, 24, 26) }), 0.35], [st({ hand: pt(SH, 6, 52), farFoot: FOOT, foot: [92, 168], toe: 50, farHand: pt(SH, 24, 26) }), 0.35], [st({ hand: pt(SH, 6, 52), farFoot: FOOT, foot: [152, 188], toe: 10, farHand: pt(SH, 24, 26) }), 0.35], [st({ hand: pt(SH, 6, 52), farFoot: FOOT, foot: [212, 166], toe: -28, farHand: pt(SH, 24, 26) }), 0.35]]), { loop: 'cycle', trace: false, hands: 'open' });
const legSwingSide = () => front([[222, 168], [146, 184]].map(foot => F(C, 112, { foot, footL: [147, A], hand: [C + 24, 74], handBend: 1 })), { trace: 'ankle', back: true, hands: 'open', equip: [rect(50, -20, 220, 220, '#2b3345', 2)] });
const squatStand = () => { const f = { foot: FOOT, footBend: -1, handBend: 1 }; const a = P([140, 113], 44, { ...f, hand: [160, 184] }); const b = P([124, 168], -56, { ...f, hand: [163, 178] }); return side([a, b], { trace: 'hip', hands: 'open' }); };
function hamSweep() {
  const c = { footBend: -1, farFootBend: -1, handBend: 1, farFoot: [140, A] }; const s = P([140, 111], -90, { ...c, foot: [142, A], hand: pt(shoulderOf([140, 111], -90), 2, 53) });
  const f = (hx, hy, t, hip) => P(hip, t, { ...c, foot: [186, A], toe: -34, hand: [hx, hy] });
  return side(chain([[s, 0], [f(140, 150, -52, [132, 116]), 0.7], [f(176, 176, -22, [126, 120]), 0.5], [f(216, 146, -34, [128, 118]), 0.5], [s, 0.8], [s, 0.2]]), { loop: 'cycle', trace: false, hands: 'open' });
}
const trxHam = () => side([P([140, 113], -84, { farFoot: [132, A], foot: [172, A], footBend: -1, toe: -30, hand: pt(shoulderOf([140, 113], -84), 48, -20), handBend: 1 }), P([116, 126], -36, { farFoot: [132, A], foot: [172, A], footBend: -1, toe: -30, hand: pt(shoulderOf([116, 126], -36), 47, -22), handBend: 1 })], { trace: 'hip', follow: [trx([268, -34])] });

// ---- colonne ----
const cobra = (t1, t2) => { const hip = [146, 188]; const H = [196, 196]; const mk = (t, n, r) => P(hip, t, { leg: [180, 180], toe: 172, neck: n, round: r, hand: H, handBend: 1 }); return side([mk(t1, -4, 0), mk(t2, -10, -12)], { trace: 'shoulder', hands: 'flat', equip: [mat(48, 180)] }); };
const overhead = () => front([{ arm: [84, 88] }, { arm: [0, -4] }, { arm: [-80, -92] }].map(o => F(C, 112, o)).reduce((k, p) => { k.push(p); k.smooth = true; return k; }, []), { hands: 'open' });
const dg = d => (d * Math.PI) / 180;
const at = (s, L, ang, len, hy, c = C) => { const a = dg(ang - L); return [c + s * 21 + Math.cos(a) * len, hy - 48 + Math.sin(a) * len]; };
const sideStretch = () => front([0, -24].map(L => F(C, 112, { lean: L, foot: [178, A], hand: at(1, L, L ? -128 : -96, 53, 112), handL: [C - 25, 106], handBend: 1 })), { leans: true, trace: false, hands: 'open' });
const mermaid = () => front(smooth([[-28, -140, 128], [0, -92, 104], [28, -50, 52]].map(([L, r, l]) => F(C, 184, { lean: L, knee: [200, 190], foot: [168, 195], kneeL: [142, 190], footL: [108, 195], hand: L > 0 ? at(1, L, 62, 50, 184) : at(1, L, r, 53, 184), handL: L > 0 ? at(-1, L, -40, 53, 184) : at(-1, L, l, 50, 184), handBend: 1 }))), { leans: true, trace: false, hands: 'open', equip: [mat(80, 160)] });
const ballStretch = () => { const mk = (hip, t, r) => { const s = shoulderOf(hip, t); return P(hip, t, { round: r, foot: [222, A], footBend: -1, hand: pt(s, -12, t > 190 ? -12 : -4), handBend: 1, neck: t > 190 ? 6 : -8 }); }; return side([mk([186, 146], 222, 6), mk([186, 142], 176, -16)], { trace: 'shoulder', hands: 'open', equip: [swiss([158, 173], 27)] }); };
const openBook = () => { const mk = (h, tw) => F(150, 112, { twist: tw, foot: [168, 172], knee: [164, 146], footL: [150, 172], kneeL: [142, 146], hand: [167, 90], handL: h, handBend: 1, freeL: true }); return { view: 'front', turn: [90, 150, -28], hands: 'open', trace: false, loop: 'pingpong', keys: smooth([mk([140, 90], 14), mk([96, 82], 0), mk([76, 60], -14)]), box: [146, 60, 196, 150], equip: [mat(150, 190)], follow: [] }; };
const quadRot = () => { const b = { leg: undefined, foot: [68, 192], farFoot: quadFar, farToe: 160, hand: undefined, farHand: quad().hand, farHandBend: 1 }; return side([quad({ ...b, arm: [70, -72], neck: 16 }), quad({ ...b, arm: [-112, 14], neck: -6 }, undefined, -16)], { trace: 'elbow', hands: 'open', farHands: 'flat', equip: [mat(50, 150)] }); };
function needle() {
  const b = { leg: undefined, foot: [68, 192], farFoot: quadFar, farToe: 160, farHandBend: 1 }; const q = quad(b); const H = q.hand; const s = shoulderOf(q.hip, q.torso); const t = 26; const s2 = shoulderOf(q.hip, t);
  const lo = quad({ ...b, hand: [s2[0] - 40, 192], farHand: [H[0] + 14, 196], neck: 10 }, q.hip, t); const mid = quad({ ...b, hand: H, farHand: [H[0] + 14, 196] }); const up = quad({ ...b, hand: pt(s, 4, -52), farHand: [H[0] + 14, 196], neck: -8 }, q.hip, -10);
  return side(chain([[mid, 0], [lo, 0.9], [lo, 0.7], [mid, 0.8], [{ ...mid, hand: pt(s, 48, -4) }, 0.5], [up, 0.5], [up, 0.6], [{ ...mid, hand: pt(s, 48, -4) }, 0.5], [mid, 0.5]], 100), { loop: 'cycle', trace: false, equip: [mat(50, 160)] });
}
const catCamel = () => side([quad({ round: -14, neck: -18 }), quad({ round: 24, neck: 34 }, [110, 151], -6)], { trace: false, hands: 'flat', equip: [mat(50, 150)] });
const pelvis = () => { const hip = [150, 150]; const c = { foot: [186, A], footBend: -1, handBend: 1 }; const mk = (t, r, hx) => P([hx, 150], t, { ...c, round: r, hand: [180, 146] }); return side([mk(-98, 12, 152), mk(-84, -12, 149)], { trace: false, hands: 'open', equip: chair(hip[0] - 18, 158) }); };
const roller = () => { const hip = [190, 190]; const mk = (t, r) => { const s = shoulderOf(hip, t); return P(hip, t, { round: r, foot: [226, A], footBend: -1, hand: pt(s, -10, -10), handBend: 1, neck: t > 200 ? 8 : -6 }); }; return side([mk(214, 8), mk(191, -12)], { trace: 'shoulder', hands: 'open', equip: [mat(84, 170), { k: 'circle', c: [157, 188], r: 11, fill: '#3a4152', stroke: '#12151c', w: 1 }, { k: 'circle', c: [157, 188], r: 5, fill: '#59637a', stroke: '#2c313d', w: 1 }] }); };
const shoulderFlex = () => side([P(LIE, 180, { foot: [222, A], footBend: -1, arm: [-88, -88] }), P(LIE, 180, { foot: [222, A], footBend: -1, arm: [-178, -178] })], { hands: 'open', equip: [mat(84, 160)] });
const seatExt = () => { const mk = (t, r, n) => { const s = shoulderOf([150, 150], t); return P([150, 150], t, { foot: [186, A], footBend: -1, round: r, neck: n, hand: pt(s, -10, -16), handBend: 1 }); }; return side([mk(-86, 6, 8), mk(-102, -14, -10)], { trace: 'elbow', hands: 'open', equip: chair(132, 158) }); };

// ---- épaules, poignets, cou, chevilles ----
const armCircles = () => front(cyc(t => { const a = t * TAU; return F(C, 112, { hand: [C + 70 + 4 * Math.cos(a), 64 + 13 * Math.sin(a)], handBend: 1 }); }), { loop: 'cycle', hands: 'open' });
const passThrough = follow => ({ ...front(smooth([F(C, 112, { hand: [C + 47, 108], handBend: 1 }), F(C, 112, { hand: [C + 71, 60], handBend: 1 }), F(C, 112, { hand: [C + 47, 18], handBend: 1 })]), { follow }) });
const wallOpen = () => { const T = 112; const mk = th => ({ c: C, hipY: T, twist: th, hand: [C + 70, T - 6], handL: [C - 34 - th * 0.25, T + 12], handBend: 1 }); return { view: 'top', box: [70, 24, 180, 135], legs: 'standing', trace: false, loop: 'pingpong', hands: 'open', keys: [mk(0), mk(-32)], equip: [rect(C + 74, 20, 10, 150, '#4b5563', 2)], follow: [] }; };
const trxChest = () => { const p = (a, h) => fwd(a, h, { armFlat: 0.55 }); return side([p(-80, [18, 10]), p(-68, [-16, 4])], { trace: false, follow: [trx([44, -44])] }); };
const rolls = () => front(cyc(t => { const a = t * TAU; return F(C, 150, { lift: 6 + 6 * Math.sin(a), knee: [182, 150], hand: [186, 146], handBend: 1 }); }), { back: true, loop: 'cycle', trace: false, hands: 'open', equip: stoolF });
const wristS = f => { const hip = [150, 150]; const s = shoulderOf(hip, -90); const mk = x => P(hip, -90, { foot: [186, A], footBend: -1, hand: pt(s, 53, 6), handBend: 1, flex: x, farHand: pt(s, 51, f > 0 ? 18 : -6), farHandBend: 1 }); return side([mk(f * 0.1), mk(f * 1.4)], { trace: false, hands: 'open', equip: chair(132, 158) }); };
const chin = () => { const mk = (n, t) => P([150, 150], t, { foot: [186, A], footBend: -1, neck: n, hand: [178, 146], handBend: 1 }); return side([mk(22, -88), mk(-4, -90)], { trace: false, hands: 'open', equip: chair(132, 158) }); };
const neckSide = () => still(front([0, 1].map(d => F(C, 150, { knee: [182, 150], tilt: 17, hand: [C + 3, 61 + d * 0.5], handL: [C - 30, 150], handBend: 1 })), { hands: 'open', equip: stoolF }));
const ankleC = () => side(cyc(t => { const a = t * TAU; return P([150, 150], -94, { foot: [226, 172 + Math.sin(a)], footBend: -1, toe: -52 + 24 * Math.sin(a), farFoot: [184, A], farToe: 0, farFootBend: -1, hand: [140, 156], handBend: -1 }); }), { loop: 'cycle', trace: false, equip: chair(132, 158) });
const evert = () => { const mk = toe => P([150, 150], -92, { foot: [192, 184], footBend: -1, toe, farFoot: [182, A], farToe: 0, farFootBend: -1, hand: [140, 156], handBend: -1 }); return side([mk(-4), mk(-12)], { trace: false, equip: [...chair(132, 158), line([210, 146], [210, G], 4)], follow: [band([210, 180], { at: 'toe' })] }); };
const kneeRom = () => { const mk = l => P([150, 150], -92, { leg: l, toe: l[1] - 80, farFoot: [184, A], farToe: 0, hand: [140, 156], handBend: -1 }); return side([mk([0, 100]), mk([-2, 2])], { trace: 'ankle', equip: chair(132, 158) }); };
const adductorSlide = () => front([[176, 151], [234, 158]].map(([x, hy], i) => F(150, hy, { foot: [i ? 226 : 178, A], footL: [136, 192], kneeL: [136, 192], hand: [176, hy - 8], handL: [124, hy - 8], handBend: 1 })), { trace: 'ankle', equip: [mat(112, 40)], follow: [{ k: 'slider', at: 'ankle', side: 'R' }] });

export const CALVES = {
  x_calf_soleus: S(soleus(), 'Genoux pliés du début à la fin : c’est le muscle profond du mollet (soléaire) qui travaille.'),
  x_calf_donkey: S(donkey(), 'Buste penché, mains sur un banc, jambes presque tendues.'),
  x_calf_single_db: S(onEdge({ single: true, follow: [db('wrist', 8)] }), 'Un pied au bord d’une marche, un haltère du même côté ; l’autre main peut se tenir.'),
  x_calf_eccentric: S(onEdge({ o: { arm: undefined, hand: [179, 68] }, equip: [line([183, 46], [183, G], 4)] }), 'Avant du pied sur une marche, une main posée pour l’équilibre. Trop facile : descends en 3 à 5 secondes.'),
  x_calf_kb: S(calf([kb()]), 'Une kettlebell dans chaque main.'),
  x_calf_seated_db: S(seatedCalf(), 'Assis, un haltère posé sur chaque cuisse, juste derrière le genou.'),
  x_calf_smith: S(plus(gear(calfRaise({}), [{ k: 'plate', at: 'shoulder', r: 12, dx: -3, dy: -4 }]), [line([150, -20], [150, G], 3)]), 'Barre guidée posée sur les trapèzes.'),
  x_heel_toe_walk: S(tipHeel(), null),
};
export const TIBIALIS = {
  x_tib_wall: S(wallTib(), 'Dos au mur, pieds un pas devant : plus ils sont loin, plus c’est dur.'),
  x_tib_db: S(benchTib(), 'Assis sur un banc, jambes tendues, un haltère léger coincé entre les pieds.'),
  x_tib_band: S(bandTib(), 'Assis au sol, élastique accroché devant, passé sur le dessus du pied : relâche lentement.'),
};
export const ADDUCT = { x_slider_adductor: S(adductorSlide(), null) };
export const MOBILITY = {
  // chevilles
  x_mob_ankle_band: m(lungeRock([166, 155], post(70, 176), [band([70, 188], { at: 'ankle' })]), 'Élastique accroché bas derrière toi, passé sur le devant de la cheville.'),
  x_mob_knee_wall: m(lungeRock([166, 155], [wallAt(218)]), 'Face à un mur : la distance la plus grande où le genou touche encore, talon collé au sol, te sert de repère.'),
  x_mob_ankle_circles: m(ankleC(), null),
  x_mob_ankle_eversion: m(evert(), null),
  // hanches
  x_mob_hip_rock: m(lungeRock([166, 155]), null),
  x_mob_trx_hip: m(trxHip(), 'Mains dans les sangles devant toi : elles t’aident à garder l’équilibre.'),
  x_mob_spiderman: m(spider(false), null),
  x_mob_greatest: m(spider(true), null),
  x_mob_thomas: m(thomas(), null),
  x_mob_9090: m(ninety(false), null),
  x_mob_hip_rotation: m(ninety(true), 'Une jambe allongée sur le côté, l’autre pliée : seul le genou plié bascule.'),
  x_mob_knee_hug: m(kneeHug(), null),
  x_mob_hip_circles: m(hipCircles(), null),
  x_mob_groin: m(groin(), null),
  x_mob_frog: m(frog(), null),
  x_mob_leg_swing: m(legSwing(), 'De profil au mur, une main posée dessus.'),
  x_mob_leg_swing_side: m(legSwingSide(), 'Face au mur, les deux mains posées dessus.'),
  x_mob_squat_stand: m(squatStand(), null),
  x_mob_ham_sweep: m(hamSweep(), null),
  x_mob_trx_ham: m(trxHam(), 'Mains dans les sangles, un talon devant, pointe relevée.'),
  x_mob_knee_rom: m(kneeRom(), null),
  // colonne
  x_mob_cobra: m(cobra(-14, -42), 'Mains un peu en avant des épaules, le bassin reste au sol.'),
  x_mob_press_up: m(cobra(-5, -54), 'Mains sous les épaules, pousse jusqu’à tendre les bras, fesses relâchées.'),
  x_mob_reach_up: m(overhead(), null),
  x_mob_side_stretch: m(sideStretch(), null),
  x_mob_ball_stretch: m(ballStretch(), null),
  x_mob_open_book: m(openBook(), null),
  x_mob_mermaid: m(mermaid(), null),
  x_mob_quad_rotation: m(quadRot(), null),
  x_mob_needle: m(needle(), null),
  x_mob_cat_camel: m(catCamel(), null),
  x_mob_pelvic_tilt: m(pelvis(), null),
  x_mob_roller: m(roller(), null),
  x_mob_seated_ext: m(seatExt(), null),
  // épaules, poignets, cou
  x_mob_arm_circles: m(armCircles(), null),
  x_mob_band_dislocate: m(passThrough([{ k: 'loop', at: 'wrist' }]), 'Élastique tenu large : plus il est tendu, plus c’est facile de garder les bras tendus.'),
  x_mob_stick_dislocate: m(passThrough([{ k: 'hbar', at: 'wrist', ext: 16, plates: false }]), 'Manche à balai tenu très large : rapproche les mains au fil des semaines.'),
  x_mob_wall_open: m(wallOpen(), null),
  x_mob_trx_chest: m(trxChest(), null),
  x_mob_shoulder_flexion: m(shoulderFlex(), null),
  x_mob_shoulder_rolls: m(rolls(), null),
  x_mob_wrist_ext: m(wristS(46), 'Paume vers le bas : l’autre main plie doucement le poignet vers le bas.'),
  x_mob_wrist_flex: m(wristS(-46), 'Paume vers l’avant : l’autre main ramène doucement les doigts vers toi.'),
  x_mob_chin_tuck: m(chin(), null),
  x_mob_neck_side: m(neckSide(), null),
};
void rad; void FL; void kneelUp; void move; void each; void SHL;
