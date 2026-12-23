// Bibliothèque de mouvements (4.69) : outils communs aux scènes de src/anim/lib/*.js.
// Chaque exercice = S(scène, note, options) : la note est la 1re ligne de l'installation (ce qui distingue l'exercice de sa famille).
import { SEG, easeInOut, ik, lerpPose, solvePose } from '../skeleton';
import { ANKLE_Y, G, P, db, line, pad, plate, plates, pt, pulley, rect, shoulderOf, wood } from '../kit';
import { flow } from '../flow';

export const rad = d => (d * Math.PI) / 180;
export const HIP = [150, 111];
export const FOOT = [150, ANKLE_Y];
export const S = (scene, note, o = {}) => ({ scene, note, ...o });
/** Point à `len` px dans la direction `deg` (0 = droite, -90 = haut). */
export const to = (p, deg, len) => [p[0] + Math.cos(rad(deg)) * len, p[1] + Math.sin(rad(deg)) * len];
export const hipFor = (sh, torso) => [sh[0] - SEG.torso * Math.cos(rad(torso)), sh[1] - SEG.torso * Math.sin(rad(torso))];

// ---- modifier une scène existante ----
const copyFlags = (a, b) => { if (b.smooth) a.smooth = true; if (b.linear) a.linear = true; if (b.sync) a.sync = b.sync; return a; };
/** Même geste, autre matériel. */
export const gear = (scene, follow, o = {}) => ({ ...scene, follow, ...o });
export const plus = (scene, equip = [], follow = [], o = {}) => ({ ...scene, equip: [...(scene.equip || []), ...equip], follow: [...(scene.follow || []), ...follow], ...o });
export const each = (scene, fn, o = {}) => ({ ...scene, keys: copyFlags(scene.keys.map(fn), scene.keys), ...o });
export const smooth = keys => { keys.smooth = true; return keys; };
export const still = (scene, o = {}) => ({ ...scene, hold: true, trace: false, ...o });
const ABS = ['hip', 'hand', 'foot', 'farHand', 'farFoot', 'kneeAt', 'elbowAt', 'farKneeAt', 'farElbowAt'];
/** Déplace une pose de profil. */
export const move = (p, dx, dy) => { const o = { ...p }; ABS.forEach(k => { if (o[k]) o[k] = [o[k][0] + dx, o[k][1] + dy]; }); return o; };
/** Le même geste debout sur une marche (déficit). */
export const onStep = (scene, h, x = 122, w = 64) => plus(each(scene, p => move(p, 0, -h)), [wood(x, G - h, w, h)]);
/** enchaîne les étapes : [pose, secondes pour y arriver] ; le geste ne s'arrête pas entre deux étapes. */
export const chain = (list, n = 90) => { let t = 0; return flow([[0, list[0][0]], ...list.slice(1).map(([p, d]) => [(t += d), p])], n); };
/** La même chose pour les vues de face (pas de profil à résoudre) : chaque étape accélère puis ralentit. */
export const chainF = (list, n = 80) => {
  const T = [0]; list.slice(1).forEach(([, d]) => T.push(T[T.length - 1] + d)); const end = T[T.length - 1];
  const k = Array.from({ length: n + 1 }, (_, i) => { const t = (end * i) / n; let j = 0; while (j < T.length - 2 && T[j + 1] <= t) j++; return lerpPose(list[j][0], list[j + 1][0], easeInOut(Math.min(1, (t - T[j]) / (T[j + 1] - T[j])))); });
  k.linear = true; return k;
};
/** Geste périodique (marche, course, pédalage) : fn(phase 0→1) → pose. */
export const cyc = (fn, n = 48) => { const k = Array.from({ length: n + 1 }, (_, i) => fn((i % n) / n)); k.linear = true; return k; };
/** Courbe périodique passant par [[phase, valeur], …] (valeurs = nombres). */
export function loopTrack(keys, t) {
  const n = keys.length; let i = 0; while (i < n - 1 && keys[i + 1][0] <= t) i++;
  const at = j => { const k = ((j % n) + n) % n; return [keys[k][0] + Math.floor(j / n), keys[k][1]]; };
  if (t < keys[0][0]) i = -1;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const h = c[0] - b[0]; const x = (t - b[0]) / h;
  const m1 = ((c[1] - a[1]) / (c[0] - a[0])) * h; const m2 = ((d[1] - b[1]) / (d[0] - b[0])) * h; const x2 = x * x; const x3 = x2 * x;
  return b[1] * (2 * x3 - 3 * x2 + 1) + m1 * (x3 - 2 * x2 + x) + c[1] * (3 * x2 - 2 * x3) + m2 * (x3 - x2);
}
export const kneeOf = (hip, foot, bend = -1) => ik(hip, foot, SEG.thigh, SEG.shin, bend).mid;
export const jointsOf = p => solvePose(p);

// ---- charges et accessoires ----
export const kb = (o = {}) => ({ k: 'kb', at: 'wrist', ...o });
export const band = (from, o = {}) => ({ k: 'band', from, at: 'wrist', ...o });
export const footBand = (o = {}) => ({ k: 'band', fromAt: 'ankle', fdx: 2, fdy: 5, at: 'wrist', ...o });
export const trx = (from, o = {}) => ({ k: 'trx', from, at: 'wrist', ...o });
export const loop = (at = 'knee', o = {}) => ({ k: 'loop', at, ...o });
export const landmine = (pivot, o = {}) => ({ k: 'lm', at: 'wrist', pivot, ...o });
export const dbH = (o = {}) => ({ k: 'db', at: 'wrist', r: 9, h: 90, dy: 2, ...o }); // haltère tenu à la verticale (goblet)
export const swiss = (c, r = 26) => ({ k: 'swiss', c, r });
export const post = (x, top = -10) => [line([x, top], [x, G], 4), rect(x - 12, G - 5, 24, 5, '#334155', 2)];
export const wallAt = x => rect(x, -30, 8, 230, '#4b5563', 2);
export const chair = (x, y = 158, back = true) => [pad([x, y], [x + 34, y], 7), line([x + 3, y + 4], [x + 1, G], 3), line([x + 31, y + 4], [x + 33, G], 3), ...(back ? [line([x - 2, y], [x - 6, y - 44], 3), line([x - 6, y - 40], [x - 5, y - 24], 5)] : [])];
export const tower = (x, y, side = 1) => [line([x, y], [x, G], 4), pulley([x, y], 6), plates(side > 0 ? x + 6 : x - 24, 44, 18, 120, 3), rect(side > 0 ? x - 18 : x - 40, G - 6, 58, 6, '#334155', 2)];
export const highBar = (x = 152, y = -14) => [line([x - 40, y], [x + 40, y], 4), line([x - 40, y], [x - 40, G], 4), line([x + 40, y], [x + 40, G], 4)];
export const benchAt = (x1, x2, y) => [pad([x1, y], [x2, y], 9), line([x1 + 9, y + 5], [x1 + 9, G], 3), line([x2 - 9, y + 5], [x2 - 9, G], 3)];

// ---- façons de tenir la charge, de profil : bras + objet ----
const HOLD = {
  body: sh => ({ hand: pt(sh, 17, 20) }), // mains jointes devant la poitrine
  out: () => ({ arm: [4, 8] }),
  hips: sh => ({ hand: pt(sh, 5, 44) }),
  db: () => ({ arm: [90, 90] }), kb: () => ({ arm: [90, 90] }), hang: () => ({ arm: [90, 90] }),
  bar: () => ({ arm: [118, -70] }), sack: () => ({ arm: [64, -78] }),
  front: () => ({ arm: [10, -140] }),
  zercher: () => ({ arm: [48, -58] }),
  goblet: sh => ({ hand: pt(sh, 14, 14) }), gobletKb: sh => ({ hand: pt(sh, 15, 12) }), plate: sh => ({ hand: pt(sh, 17, 16) }),
  frontDb: sh => ({ hand: pt(sh, 13, -5) }), rackKb: sh => ({ hand: pt(sh, 13, 2) }),
  over: sh => ({ hand: pt(sh, 3, -52) }),
};
const LOAD = {
  body: [], out: [], hips: [], hang: [],
  db: [db('wrist', 8)], kb: [kb()], bar: [{ k: 'plate', at: 'shoulder', r: 12, dx: -3, dy: -4 }], front: [{ k: 'plate', at: 'shoulder', r: 12, dx: 8, dy: 2 }], sack: [{ k: 'sack', end: true, at: 'shoulder', dx: -6, dy: -9 }],
  zercher: [{ k: 'plate', at: 'elbow', r: 13, dx: 5, dy: -4 }],
  goblet: [dbH()], gobletKb: [kb({ bx: 5, by: 9 })], plate: [plate('wrist', 11)], frontDb: [db('wrist', 8)], rackKb: [kb({ bx: -9, by: 4 })], over: [db('wrist', 8)],
};
export const load = kind => LOAD[kind];
/** Pose debout ou accroupie avec la charge tenue comme indiqué. */
export const B = (kind, hip, torso, o = {}) => P(hip, torso, { footBend: -1, handBend: 1, ...HOLD[kind](shoulderOf(hip, torso)), ...o });
/** Corps d'un seul bloc, tendu, qui pivote autour des chevilles (sangles de suspension). a = -90 debout, -118 penché en arrière, -60 en avant. */
export const rigid = (ankle, a, o = {}) => P(to(ankle, a, 84), a, { leg: [a + 180, a + 180], ...o });
/** Debout penché en avant, dos plat (rowings, oiseaux). */
export const BENT = { hip: [114, 121], torso: -32, foot: [146, ANKLE_Y], footBend: -1 };
export { ANKLE_Y, G, P, SEG, flow };

// ---- vues de face et postures partagées ----
export const F = (c, hipY, o = {}) => ({ c, hipY, ...o });
export const FL = (w = 120) => rect(160 - w / 2, G - 6, w, 6, '#334155', 2);
export const hbar = (o = {}) => ({ k: 'hbar', at: 'wrist', ext: 16, r: 12, ...o });
export const front = (keys, o = {}) => ({ view: 'front', trace: 'wrist', loop: 'pingpong', keys, equip: [FL(100)], follow: [], ...o });
export const side = (keys, o = {}) => ({ trace: 'wrist', loop: 'pingpong', keys, equip: [], follow: [], ...o });
/** Assis de face : siège au centre. */
export const stoolF = [pad([130, 158], [190, 158], 10), line([160, 164], [160, G - 4], 4, '#334155'), rect(110, G - 6, 100, 6, '#334155', 2)];
/** Assis de profil sur un banc à dossier réglable (ang : 90 = droit). */
export const benchSeat = (hip, back = 90, len = 68) => [pad([hip[0] - 14, hip[1] + 7], [hip[0] + 34, hip[1] + 7], 10), ...(back ? [pad([hip[0] - 14, hip[1] + 5], [hip[0] - 14 - Math.cos(rad(back)) * len, hip[1] + 5 - Math.sin(rad(back)) * len], 10)] : []), line([hip[0] - 2, hip[1] + 13], [hip[0] - 2, G], 3), line([hip[0] + 26, hip[1] + 13], [hip[0] + 26, G], 3)];
/** À plat ventre sur un banc incliné (poitrine appuyée), tête en haut à droite. */
export function prone(t = -38, hip = [118, 128]) {
  const sh = shoulderOf(hip, t); const n = [Math.cos(rad(t + 90)), Math.sin(rad(t + 90))];
  const a = [hip[0] + n[0] * 17 - 4, hip[1] + n[1] * 17]; const b = [sh[0] + n[0] * 17, sh[1] + n[1] * 17];
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 5];
  return { hip, t, sh, mk: o => P(hip, t, { foot: [hip[0] - 52, 190], footBend: -1, handBend: 1, ...o }), equip: [pad(a, b, 10), line(mid, [mid[0] - 12, G], 4), line(mid, [mid[0] + 26, G], 4), line([mid[0] - 22, G - 3], [mid[0] + 36, G - 3], 4)] };
}
/** Suspension, face au point d'accroche, corps penché en arrière (a < -90) ; h : main par rapport à l'épaule. */
export const TB = [186, ANKLE_Y];
export const back = (a, h, o = {}) => { const sh = to(TB, a, 136); return rigid(TB, a, { hand: pt(sh, ...h), handBend: 1, toe: -14, ...o }); };
export const TBF = trx([268, -34]);
/** Suspension, dos au point d'accroche, corps penché en avant (a > -90). */
export const TF = [104, 190];
export const fwd = (a, h, o = {}) => { const sh = to(TF, a, 136); return rigid(TF, a, { hand: pt(sh, ...h), handBend: 1, toe: 34, ...o }); };
export const TFF = trx([44, -44]);
/** Tour de poulie dessinée à une hauteur donnée. s = 1 : pile à droite, -1 : pile à gauche. */
export const col = (x, y, s = 1) => [line([x, -14], [x, G], 4), pulley([x, y], 6), plates(s > 0 ? x + 8 : x - 26, 50, 18, 120, 3), rect(s > 0 ? x - 14 : x - 34, G - 6, 48, 6, '#334155', 2)];
/** Socle à genoux (à genoux redressé). */
export const kneelUp = (o = {}, hip = [150, 151], t = -90) => P(hip, t, { leg: [90, 180], toe: 160, ...o });
/** Chevalier servant : genou arrière au sol. */
export const halfKneel = (o = {}, hip = [150, 152], t = -90) => P(hip, t, { foot: [190, ANKLE_Y], footBend: -1, farFoot: [109, 192], farToe: 160, farKneeAt: [hip[0] - 3 + (150 - hip[0]) * 0.6, 193], ...o });
