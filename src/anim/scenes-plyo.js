// Pliométrie (4.42, refait en 4.68) : sauts et lancers explosifs, de profil. Une étape = [seconde, pose] ; `flow` calcule les images entre les étapes.
// Bras : arm [épaule→coude, coude→poignet] en degrés (90 = pendants, 0 = devant, −90 = en l'air, 150 = en arrière) : ils passent
// TOUJOURS par le bas et l'avant (jamais par l'arrière de la tête). Pieds en l'air : pointes vers le bas (toe).
import { plank, shoulderXFor } from './scenes-pull';
import { ANKLE_Y, G, P, ball, pt, rect, shoulderOf, wood } from './kit';
import { flow } from './flow';

export { boxJump } from './boxJump';

const FOOT = [150, ANKLE_Y];
const stand = (arm = [88, 82], x = 0) => P([150 + x, 111], -90, { foot: [150 + x, ANKLE_Y], footBend: -1, arm });
const crouch = (arm = [152, 158], x = 0) => P([130 + x, 146], -60, { foot: [150 + x, ANKLE_Y], footBend: -1, arm });
// sur la pointe des pieds, corps tendu : dernier contact avec le sol
const push = (arm = [-40, -62], x = 0, lean = -88) => P([158 + x, 104], lean, { foot: [160 + x, 185.8], footBend: -1, toe: 55, arm });
const top = (arm = [-82, -88], x = 0) => P([158 + x, 78], -90, { foot: [156 + x, 162], footBend: -1, toe: 58, arm });
const touch = (arm = [-20, -40], x = 0) => P([157 + x, 104], -84, { foot: [160 + x, 185.8], footBend: -1, toe: 48, arm });
const absorb = (arm = [38, 20], x = 0) => P([134 + x, 140], -64, { foot: [150 + x, ANKLE_Y], footBend: -1, arm });
const jumpKeys = (a, up) => flow([[0, stand(a)], [0.5, stand(a)], [1.25, crouch(a)], [1.35, crouch(a)], [1.62, push(a)], [1.95, up || top(a)], [2.28, touch(a)], [2.6, absorb(a)], [3.4, stand(a)], [4, stand(a)]]);

/** Squat sauté / saut vertical : swing = élan des bras (en arrière à la flexion, vers l'avant et en l'air au saut). */
export function squatJump({ swing = true, tuck = false } = {}) {
  const tuckTop = P([160, 76], -78, { foot: [172, 124], footBend: -1, toe: 25, arm: [38, 14] });
  const keys = swing
    ? flow([[0, stand()], [0.5, stand()], [1.25, crouch()], [1.35, crouch()], [1.62, push()], [1.95, tuck ? tuckTop : top()], [2.28, touch()], [2.6, absorb()], [3.4, stand()], [4, stand()]])
    : jumpKeys([112, 24]);
  return { keys, trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

/** Sautillements chevilles (pogo) : petits rebonds, genoux presque tendus. */
export function pogo() {
  const low = P([150, 114], -90, { foot: [152, 190], footBend: -1, toe: 24, arm: [82, 44] });
  const high = P([151, 92], -90, { foot: [152, 176], footBend: -1, toe: 56, arm: [76, 34] });
  return { keys: flow([[0, low], [0.5, high], [1, low], [1.5, high], [2, low], [2.5, high], [3, low], [3.5, high], [4, low]], 96), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

/** Saut en contrebas (drop jump) : on fait un pas dans le vide, contact bref, rebond immédiat vers le haut. */
export function dropJump() {
  const h = 40;
  const on = P([92, 71], -90, { foot: [92, G - h - 6], footBend: -1, farFoot: [92, G - h - 6], arm: [88, 82] });
  const step = P([104, 73], -88, { foot: [120, 146], footBend: -1, toe: 10, farFoot: [92, G - h - 6], arm: [100, 92] });
  const fall = P([140, 92], -86, { foot: [150, 172], footBend: -1, toe: 40, farFoot: [144, 170], farToe: 42, arm: [128, 124] });
  const hit = P([148, 124], -72, { foot: [160, 193], footBend: -1, toe: 4, farFoot: [160, 193], farToe: 4, arm: [150, 154] });
  const both = p => ({ ...p, farFoot: p.foot, farToe: p.toe || 0 });
  const end = both(stand(undefined, 10));
  return {
    keys: flow([[0, on], [0.5, on], [0.95, step], [1.3, fall], [1.5, hit], [1.58, hit], [1.78, both(push(undefined, 10))], [2.12, both(top(undefined, 10))], [2.46, both(touch(undefined, 10))], [2.76, both(absorb(undefined, 10))], [3.5, end], [4.2, end]], 90),
    trace: 'hip', loop: 'cycle', equip: [wood(66, G - h, 50, h)], follow: [],
  };
}

/** Saut en longueur pieds joints : élan des bras, envol vers l'avant, réception amortie talons devant. */
export function broadJump() {
  const X = -56;
  const take = P([176 + X, 110], -58, { foot: [160 + X, 185.8], footBend: -1, toe: 58, arm: [-34, -48] });
  const fly = P([216 + X, 92], -74, { foot: [214 + X, 160], footBend: -1, toe: 26, arm: [-46, -56] });
  const reach = P([250 + X, 118], -56, { foot: [278 + X, 186], footBend: -1, toe: -14, arm: [18, 14] });
  const land = P([262 + X, 150], -52, { foot: [284 + X, ANKLE_Y], footBend: -1, arm: [34, 20] });
  const s = stand(undefined, X); const e = stand(undefined, 134 + X);
  return { keys: flow([[0, s], [0.4, s], [1.1, crouch(undefined, X)], [1.2, crouch(undefined, X)], [1.5, take], [1.8, fly], [2.12, reach], [2.4, land], [3.3, e], [4, e]]), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

/** Fentes sautées : fente basse, saut, et on CHANGE de jambe en l'air. Les bras suivent la jambe opposée. */
export function splitJump() {
  const A = [184, ANKLE_Y]; const B = [116, 188]; const f = [40, -10]; const b = [128, 70];
  const low = n => P([150, 150], -86, { foot: n ? A : B, footBend: -1, toe: n ? 0 : 52, farFoot: n ? B : A, farToe: n ? 52 : 0, arm: n ? b : f, farArm: n ? f : b });
  const off = n => P([150, 112], -88, { foot: n ? [174, 187] : [124, 178], footBend: -1, toe: n ? 34 : 58, farFoot: n ? [124, 178] : [174, 187], farToe: n ? 58 : 34, arm: n ? [100, 40] : [70, 10], farArm: n ? [70, 10] : [100, 40] });
  const mid = P([150, 82], -90, { foot: [150, 160], footBend: -1, toe: 50, farFoot: [152, 160], farToe: 50, arm: [84, 24], farArm: [84, 24] });
  return { keys: flow([[0, low(true)], [0.25, off(true)], [0.55, mid], [0.85, off(false)], [1.2, low(false)], [1.35, low(false)], [1.6, off(false)], [1.9, mid], [2.2, off(true)], [2.55, low(true)], [2.7, low(true)]], 96), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

/** Sauts sur une jambe : l'autre jambe repliée derrière ; bras vers l'avant et le haut à la poussée. */
export function singleLegHop() {
  const down = P([140, 134], -66, { foot: FOOT, footBend: -1, farFoot: [116, 162], farToe: 60, arm: [146, 150] });
  const off = P([157, 104], -84, { foot: [160, 185.8], footBend: -1, toe: 55, farFoot: [150, 156], farToe: 60, arm: [0, -40] });
  const up = P([158, 84], -88, { foot: [157, 168], footBend: -1, toe: 58, farFoot: [152, 134], farToe: 60, arm: [-30, -64] });
  const tch = P([156, 105], -80, { foot: [160, 185.8], footBend: -1, toe: 46, farFoot: [134, 152], farToe: 60, arm: [30, 0] });
  return { keys: flow([[0, down], [0.3, off], [0.62, up], [0.94, tch], [1.3, down], [1.4, down]]), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

/** Saut d'attaque (volley) : deux derniers appuis bras en arrière, envol, bras de frappe armé, frappe devant, réception. */
export function approachJump() {
  const X = -34; const o = { footBend: -1 };
  const start = P([116 + X, 113], -84, { ...o, foot: [112 + X, ANKLE_Y], farFoot: [122 + X, ANKLE_Y], arm: [84, 60] });
  const stride = P([134 + X, 118], -74, { ...o, foot: [150 + X, 184], toe: -8, farFoot: [116 + X, 187], farToe: 48, arm: [128, 128] });
  const plant = P([142 + X, 138], -64, { ...o, foot: [166 + X, ANKLE_Y], farFoot: [158 + X, 182], farToe: 10, arm: [156, 162] });
  const low = P([150 + X, 142], -62, { ...o, foot: [166 + X, ANKLE_Y], farFoot: [182 + X, ANKLE_Y], arm: [158, 164] });
  const push2 = P([178 + X, 106], -86, { ...o, foot: [178 + X, 185.8], toe: 55, farFoot: [186 + X, 185.8], farToe: 55, arm: [-20, -60], farArm: [-34, -50] });
  const cock = P([190 + X, 74], -98, { ...o, foot: [176 + X, 152], toe: 60, farFoot: [184 + X, 154], farToe: 60, arm: [-84, -172], farArm: [-62, -66] });
  const hit = P([194 + X, 74], -80, { ...o, foot: [194 + X, 156], toe: 50, farFoot: [198 + X, 156], farToe: 50, arm: [-58, -62], farArm: [44, 96] });
  const tch = P([198 + X, 106], -82, { ...o, foot: [200 + X, 185.8], toe: 46, farFoot: [206 + X, 185.8], farToe: 46, arm: [30, 40], farArm: [60, 60] });
  const land = P([184 + X, 140], -64, { ...o, foot: [190 + X, ANKLE_Y], farFoot: [198 + X, ANKLE_Y], arm: [40, 20] });
  const end = P([194 + X, 112], -90, { ...o, foot: [190 + X, ANKLE_Y], farFoot: [198 + X, ANKLE_Y], arm: [88, 80] });
  return { keys: flow([[0, start], [0.35, start], [0.8, stride], [1.1, plant], [1.35, low], [1.62, push2], [1.92, cock], [2.08, hit], [2.42, tch], [2.75, land], [3.5, end], [4.1, end]], 96), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

/** Saut de contre (volley) : mains devant le visage, petite flexion, bras tendus au-dessus du filet. */
export function blockJump() {
  const a = [-6, -88]; const o = { foot: FOOT, footBend: -1 };
  const ready = P([148, 114], -88, { ...o, arm: a });
  const dip = P([134, 138], -74, { ...o, arm: [8, -84] });
  return {
    keys: flow([[0, ready], [0.5, ready], [1.05, dip], [1.12, dip], [1.4, push([-58, -84])], [1.75, top([-80, -82])], [2.1, touch([-52, -88])], [2.45, P([138, 134], -74, { ...o, arm: a })], [3.2, ready], [3.7, ready]]),
    trace: 'hip', loop: 'cycle', equip: [rect(190, 20, 3, 180, '#475569', 1)], follow: [],
  };
}

/** Pompes claquées : descente, poussée explosive, les mains quittent le sol et claquent. */
export function clapPushUp() {
  const ankle = [70, 190];
  const handX = shoulderXFor(ankle, 142);
  const at = (y, hand) => plank(ankle, [shoulderXFor(ankle, y), y], { hand, handBend: 1 });
  const up = at(143, [handX, 196]);
  return { keys: flow([[0, up], [0.4, up], [1.1, at(172, [handX, 196])], [1.2, at(172, [handX, 196])], [1.5, at(143, [handX, 195])], [1.75, at(126, [handX - 4, 166])], [2, at(143, [handX, 195])], [2.35, at(156, [handX, 196])], [2.9, up], [3.4, up]]), trace: 'shoulder', loop: 'cycle', equip: [], follow: [] };
}

/**
 * Lancer de médecine-ball au sol (4.78, signalé par Gabin : le ballon ne quittait jamais les mains) : ballon au-dessus de la tête, sur la pointe
 * des pieds, jeté fort devant les pieds ; il s'écrase au sol, puis on s'accroupit dos plat pour le ramasser. `b` = centre du ballon.
 */
export function ballSlam() {
  const at = (hip, t, hand, b = hand, o = {}) => P(hip, t, { footBend: -1, handBend: 1, foot: FOOT, hand, barX: b[0] - hand[0], barY: b[1] - hand[1], ...o });
  const floor = [205, 190];
  const hold = at([150, 111], -90, [178, 78]);
  const up = at([157, 104], -94, pt(shoulderOf([157, 104], -94), 0, -52), undefined, { foot: [160, 185.8], toe: 52 });
  const drive = at([147, 119], -64, pt(shoulderOf([147, 119], -64), 50, -10));
  const release = at([137, 134], -40, [205, 138]);
  const after = at([131, 142], -30, [194, 164], floor);
  const grab = at([138, 158], -28, [204, 183], floor);
  return {
    keys: flow([[0, hold], [0.7, up], [0.88, up], [1.12, drive], [1.26, release], [1.36, after], [1.7, after], [2.3, grab], [2.5, grab], [3.3, hold], [3.7, hold]], 120),
    trace: 'bar', loop: 'cycle', hands: 'open', equip: [], follow: [ball('bar', 9)],
  };
}

/** Passe poitrine au médecine-ball contre un mur : ballon contre la poitrine, poussée explosive bras tendus. */
export function chestPass() {
  const sh = shoulderOf([150, 111], -90);
  const at = (x, y, barX = 0, barY = 0) => P([150, 111], -90, { foot: FOOT, footBend: -1, hand: pt(sh, x, y), handBend: 1, barX, barY });
  const a = at(16, 10); const b = at(50, 2);
  return { keys: flow([[0, a], [0.5, a], [0.78, b], [1.0, at(50, 2, 48, -2)], [1.3, at(50, 2, 3, 2)], [1.7, a], [2.2, a]]), trace: 'bar', loop: 'cycle', hands: 'open', equip: [rect(258, -24, 6, 224, '#4b5563', 2)], follow: [ball('bar', 9)] };
}
