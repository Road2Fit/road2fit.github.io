// Bibliothèque : squats, fentes, montées sur caisse, sauts, presses.
import { legPress, squat } from '../scenes-legs';
import { pistolSquat } from '../scenes-oly';
import { cable, db, horn, line, mat, pad, plate, plates, pt, rect, shoulderOf, wood } from '../kit';
import { ANKLE_Y, B, FOOT, G, HIP, P, S, band, benchAt, chain, cyc, each, footBand, gear, highBar, kb, load, loop, loopTrack, move, plus, post, smooth, still, to, trx, kneeOf } from './base';

const A = ANKLE_Y;
const ping = (keys, kind, o = {}) => ({ keys, trace: 'hip', loop: 'pingpong', equip: [], follow: load(kind) || [], ...o });

// ---- squats ----
const DOWN = { bar: [[128, 151], -60], front: [[128, 150], -72], zercher: [[126, 150], -64], db: [[126, 150], -62], over: [[128, 150], -72] };
export function sq(kind, o = {}) {
  const [hip, torso] = o.down || DOWN[kind] || [[128, 150], -76]; const foot = o.foot || FOOT;
  return ping([B(kind, HIP, -90, { foot, ...o.pose }), B(kind, hip, torso, { foot, ...o.pose })], kind, o.scene);
}
const rackPost = [line([96, 30], [96, G], 4), line([96, 30], [108, 30], 3, '#94a3b8')];
const boxBehind = wood(76, 163, 50, 37);
const boxDown = [[108, 150], -56];
// talons sur une cale : le pied penche, les genoux avancent davantage
const heels = { pose: { toe: 22 }, foot: [150, 186], down: [[132, 146], -80], scene: { equip: [wood(140, 191, 22, 9)] } };

// ---- fentes ----
/** Fente avant : départ debout, un pas en avant, descente à la verticale, retour. */
export function fwdLunge(kind, o = {}) {
  const k = [B(kind, [112, 111], -90, { foot: [114, A], farFoot: [110, A] }), B(kind, [128, 114], -90, { foot: [156, 178], farFoot: [112, 193] }), B(kind, [150, 156], -88, { foot: [186, A], farFoot: [112, 190] })];
  return ping(smooth(k.map(o.map || (p => p))), kind, o.scene);
}
/** Fente arrière : le pied avant ne bouge pas, l'autre recule. h : marche sous le pied avant (déficit). */
export function backLunge(kind, o = {}) {
  const k = [B(kind, [176, 111], -90, { foot: [178, A], farFoot: [174, A] }), B(kind, [164, 124], -88, { foot: [178, A], farFoot: [136, 180] }), B(kind, [144, 156], -84, { foot: [178, A], farFoot: [104, 190] })];
  const s = ping(smooth(k.map(o.map || (p => p))), kind, o.scene);
  if (!o.h) return s;
  return plus({ ...s, keys: smooth([move(s.keys[0], 0, -o.h), { ...move(s.keys[1], 0, -o.h) }, { ...move(s.keys[2], 0, -o.h + 5), foot: [178, A - o.h], farFoot: [102, 190] }]) }, [wood(150, G - o.h, 52, o.h)]);
}
/** Fente sur place : les deux pieds restent posés. */
export function split(kind, o = {}) {
  const f = o.foot || [186, A]; const ff = o.far || [112, 190]; const dy = o.dy || 0;
  return ping([B(kind, [150, 118 + dy], -90, { foot: f, farFoot: ff, ...o.pose }), B(kind, [150, 156 + dy], -88, { foot: f, farFoot: ff, ...o.pose })], kind, o.scene);
}
/** Fentes marchées : on avance, la caméra suit (une jambe puis l'autre). */
export function walkLunge(kind, o = {}) {
  const a = B(kind, [150, 156], -88, { foot: [186, A], farFoot: [112, 190] }); const b = B(kind, [150, 156], -88, { foot: [112, 190], farFoot: [186, A] });
  const p1 = B(kind, [150, 112], -90, { foot: [152, A], farFoot: [156, 172] }); const p2 = B(kind, [150, 112], -90, { foot: [156, 172], farFoot: [152, A] });
  const t = o.map || (x => x);
  return { keys: chain([[t(a, 0), 0], [t(a, 0), 0.25], [t(p1, 1), 0.9], [t(b, 2), 0.9], [t(b, 2), 0.25], [t(p2, 1), 0.9], [t(a, 0), 0.9]], 96), trace: false, loop: 'cycle', equip: [], follow: load(kind) || [], ...o.scene };
}
/** Pied arrière sur un banc. */
export function bulgarian(kind, o = {}) {
  const mk = hip => B(kind, hip, -88, { foot: [176, A], farFoot: [62, 138], farToe: 172, ...o.pose });
  return ping([mk([152, 114]), mk([138, 150])], kind, { equip: [...benchAt(40, 80, 148), ...(o.equip || [])], ...o.scene });
}
// ---- montées ----
export function stepKnee(kind, { box = 52, knee = true } = {}) {
  const top = G - box; const y = top - 6;
  const a = B(kind, [164, y - 20], -84, { foot: [190, y], farFoot: [148, 192] });
  const b = B(kind, [188, y - 83], -90, { foot: [190, y], farFoot: knee ? [222, y - 42] : [184, y] });
  return ping(smooth([a, B(kind, [180, y - 56], -80, { foot: [190, y], farFoot: [164, y + 6] }), b]), kind, { equip: [wood(164, top, 70, box)] });
}
function stepDown() {
  const y = G - 34 - 6;
  const mk = (hip, t, far) => P(hip, t, { foot: [128, y], footBend: -1, farFoot: far, arm: [40 + (hip[1] - 77) * -0.6, 20 + (hip[1] - 77) * -0.4], farToe: -10 });
  return { keys: smooth([mk([128, 77], -90, [148, y - 8]), mk([112, 108], -66, [170, 188])]), trace: 'hip', loop: 'pingpong', equip: [wood(96, G - 34, 56, 34)], follow: [] };
}

// ---- face : fentes latérales ----
const F = (c, hipY, o = {}) => ({ c, hipY, ...o });
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const HANDF = { body: (c, sy) => ({ hand: [c + 4, sy + 26] }), db: (c, sy) => ({ hand: [c + 26, sy + 56] }), goblet: (c, sy) => ({ hand: [c + 7, sy + 24] }), trx: (c, sy) => ({ hand: [c + 15, sy + 22] }) };
const LOADF = { body: [], db: [db('wrist', 7)], goblet: [{ k: 'db', at: 'wrist', r: 9, h: 90, dx: -7, dy: 2, side: 'R' }], trx: [trx([146, -40], { fix: true })] };
const floorBar = (c = 160, w = 180) => rect(c - w / 2, G - 6, w, 6, '#334155', 2);
/** Fente latérale : un grand pas sur le côté, l'autre jambe reste tendue. */
export function latLunge(kind) {
  const mk = (c, hy, foot, knee, bend) => { const L = [108, A]; return F(c, hy, { bend, foot, footL: L, knee, kneeL: mid([c - 11, hy], L), handBend: 1, ...HANDF[kind](c, hy - 52 * (1 - 0.75 * bend)) }); };
  return { view: 'front', trace: 'shoulder', loop: 'pingpong', keys: smooth([mk(120, 112, [132, A], [132, 153], 0), mk(148, 118, [176, 182], [172, 152], 0.1), mk(184, 151, [208, A], [220, 156], 0.35)]), equip: [], follow: LOADF[kind] };
}
/** Squat cosaque : pieds très écartés, on passe d'un côté à l'autre. */
export function cossack(kind) {
  const R = [210, A]; const L = [110, A];
  const side = d => { const c = 160 + 27 * d; const hy = 153; const b = [d > 0 ? 223 : 97, 157]; const s = d > 0 ? mid([c - 11, hy], L) : mid([c + 11, hy], R); return F(c, hy, { bend: 0.35, foot: R, footL: L, knee: d > 0 ? b : s, kneeL: d > 0 ? s : b, handBend: 1, ...HANDF[kind](c, hy - 52 * 0.74) }); };
  const up = F(160, 123, { bend: 0.05, foot: R, footL: L, knee: mid([171, 123], R), kneeL: mid([149, 123], L), handBend: 1, ...HANDF[kind](160, 73) });
  return { view: 'front', trace: 'shoulder', loop: 'pingpong', keys: [side(1), up, side(-1)], equip: [], follow: LOADF[kind] };
}
/** Fente croisée (révérence), vue de face : la jambe libre passe derrière l'autre. */
export function curtsy(kind, follow) {
  const mk = (c, hy, footL, kneeL, knee, bend) => F(c, hy, { bend, foot: [174, A], footL, knee, kneeL, handBend: 1, ...HANDF[kind](c, hy - 52 * (1 - 0.75 * bend)) });
  return { view: 'front', trace: 'shoulder', loop: 'pingpong', keys: smooth([mk(162, 112, [150, A], [151, 153], [173, 153], 0), mk(166, 126, [172, 184], [160, 160], [178, 156], 0.1), mk(164, 148, [212, 188], [178, 178], [184, 158], 0.2)]), equip: [], follow: follow || LOADF[kind] };
}
/** Marche latérale jambes fléchies avec mini-bande. */
function monster() {
  const mk = (c, r, l) => F(c, 128, { bend: 0.3, foot: [r, A], footL: [l, A], knee: [r + 1, 160], kneeL: [l - 1, 160], hand: [c + 6, 112], handBend: 1 });
  return { view: 'front', trace: false, loop: 'pingpong', keys: [mk(130, 148, 112), mk(146, 190, 112), mk(168, 190, 146), mk(184, 226, 146), mk(208, 226, 190)], equip: [], follow: [loop('knee', { dy: 6 })] };
}
/** Abduction debout, jambe tendue sur le côté. */
export function abduct({ follow = [], equip = [], hands, o = {} } = {}) {
  const mk = (x, y) => F(154, 111, { foot: [x, y], footL: [143, A], hand: hands || [158, 86], handBend: 1, ...o });
  return { view: 'front', trace: 'ankle', loop: 'pingpong', keys: [mk(167, A), mk(222, 168)], equip, follow };
}

// ---- sauts et course sur place ----
/** Foulée : phase du pied (0 = pose devant). big : amplitude ; up : hauteur du talon derrière. */
const RUNX = [[0, 24], [0.16, 2], [0.32, -26], [0.46, -44], [0.6, -30], [0.74, 6], [0.88, 34]];
const RUNY = [[0, 192], [0.16, 194], [0.32, 189], [0.46, 164], [0.6, 150], [0.74, 158], [0.88, 178]];
export function runPose(t, { x = 150, lean = -82, k = 1, hipY = 112 } = {}) {
  const f = p => { const q = ((p % 1) + 1) % 1; return [x + loopTrack(RUNX, q) * k, loopTrack(RUNY, q)]; };
  const arm = p => { const s = Math.cos(2 * Math.PI * p); return [92 + 46 * s, 92 + 46 * s - 88]; };
  const hy = hipY - 3 + 3 * Math.cos(4 * Math.PI * (t - 0.14));
  return P([x, hy], lean, { foot: f(t), farFoot: f(t + 0.5), footBend: -1, arm: arm(t), farArm: arm(t + 0.5), toe: loopTrack([[0, -14], [0.16, 0], [0.32, 40], [0.46, 78], [0.6, 70], [0.74, 30], [0.88, -5]], t), farToe: loopTrack([[0, -14], [0.16, 0], [0.32, 40], [0.46, 78], [0.6, 70], [0.74, 30], [0.88, -5]], (t + 0.5) % 1) });
}
export const run = o => ({ keys: cyc(t => runPose(t, o)), trace: false, loop: 'cycle', equip: [], follow: [] });
function highKnees() {
  const leg = p => { const u = Math.max(0, Math.sin(2 * Math.PI * p)); return [152 + 34 * u, A - 58 * u]; };
  const arm = p => { const s = Math.sin(2 * Math.PI * p); return [92 + 44 * s, 4 + 40 * s]; };
  return { keys: cyc(t => P([150, 110 - 3 * Math.abs(Math.sin(2 * Math.PI * t))], -88, { foot: leg(t), farFoot: leg(t + 0.5), footBend: -1, arm: arm(t), farArm: arm(t + 0.5), toe: 12, farToe: 12 })), trace: false, loop: 'cycle', equip: [], follow: [] };
}
function jumpingJack() {
  const a = { c: 160, hipY: 111, foot: [168, A], arm: [80, 88] }; const m = { c: 160, hipY: 103, foot: [184, 184], arm: [10, 0] }; const b = { c: 160, hipY: 117, foot: [200, A], arm: [-62, -78] };
  return { view: 'front', trace: 'wrist', loop: 'pingpong', keys: smooth([a, m, b]), equip: [], follow: [] };
}
/** Réception de saut : petit saut puis amorti ; deux pieds ou un seul. */
function landing({ one = false, snap = false } = {}) {
  const st = P(HIP, -90, { foot: FOOT, footBend: -1, arm: snap ? [-84, -88] : [60, 40], farFoot: one ? [154, A] : undefined, raw: true });
  const load0 = P([138, 134], -62, { foot: FOOT, footBend: -1, arm: [140, 140], farFoot: one ? [154, A] : undefined, raw: true });
  const air = P([152, 92], -88, { foot: [150, 172], footBend: -1, arm: [10, 0], toe: 50, farFoot: one ? [146, 160] : undefined, farToe: 50, raw: true });
  const land = P([130, 142], -58, { foot: FOOT, footBend: -1, arm: snap ? [146, 150] : [40, 20], farFoot: one ? [120, 172] : undefined, farToe: 40, raw: true });
  const tip = P([152, 106], -90, { foot: [150, 188], footBend: -1, toe: 40, arm: [-84, -88], raw: true });
  return { keys: snap ? chain([[st, 0], [tip, 0.5], [tip, 0.35], [land, 0.32], [land, 1], [st, 0.9]]) : chain([[st, 0], [st, 0.3], [load0, 0.5], [air, 0.32], [land, 0.32], [land, 1], [st, 0.9]]), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}
/** Bond du patineur (de face) : d'une jambe à l'autre. */
function skater() {
  const s = d => { const c = 160 + 46 * d; const on = [c + 10 * d, A]; const kOn = [c + 17 * d, 158]; const off = [c - 24 * d, 184]; const kOff = [c - 4 * d, 164]; return F(c, 136, { bend: 0.4, foot: d > 0 ? on : off, footL: d > 0 ? off : on, knee: d > 0 ? kOn : kOff, kneeL: d > 0 ? kOff : kOn, hand: d > 0 ? [c + 34, 112] : [c + 10, 120], handL: d > 0 ? [c - 10, 120] : [c - 34, 112], handBend: 1 }); };
  const m = F(160, 104, { bend: 0.15, foot: [186, 176], footL: [134, 176], knee: [181, 142], kneeL: [139, 142], hand: [204, 92], handL: [116, 92], handBend: 1 });
  return { view: 'front', trace: 'shoulder', loop: 'pingpong', keys: [s(1), m, s(-1)], equip: [], follow: [] };
}
function sideHop() {
  const s = c => F(c, 116, { foot: [c + 4, A], footL: [c - 14, 170], knee: [c + 10, 155], kneeL: [c - 20, 146], hand: [c + 30, 96], handBend: 1 });
  const m = F(160, 98, { foot: [164, 176], footL: [146, 156], knee: [170, 138], kneeL: [140, 134], hand: [198, 82], handBend: 1 });
  return { view: 'front', trace: 'ankle', loop: 'pingpong', keys: [s(142), m, s(178)], equip: [line([160, 196], [160, 204], 3, '#ffd34d')], follow: [] };
}
const bound = one => ({ keys: cyc(t => { const p = runPose(t, { k: 1.12, lean: -78, hipY: 111 }); if (one) { const q = runPose((t * 1) % 1, { k: 1.05, hipY: 111 }); return { ...q, farFoot: [118 + 34 * Math.sin(2 * Math.PI * t), 158], farToe: 60 }; } return p; }), trace: false, loop: 'cycle', equip: [], follow: [] });
/** Passage pieds arrière : squat thrust. */
function squatThrust() {
  const st = P(HIP, -90, { foot: FOOT, footBend: -1, hand: [153, 112], handBend: 1 }); const low = P([124, 152], -24, { foot: [150, A], footBend: -1, hand: [172, 194], handBend: 1 });
  const pl = P([112, 158], -17, { foot: [30, 190], footBend: -1, toe: 75, hand: [172, 194], handBend: 1 });
  const air = P([118, 150], -21, { foot: [92, 176], footBend: -1, toe: 50, hand: [172, 194], handBend: 1 }); // les pieds passent en l'air
  return { keys: chain([[st, 0], [st, 0.2], [low, 0.55], [air, 0.22], [pl, 0.23], [pl, 0.2], [air, 0.22], [low, 0.23], [st, 0.6]]), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}
/** Départ de sprinteur : de la fente basse au genou levé. */
export function sprintLunge(o = {}) {
  const down = P([148, 150], -56, { foot: [176, A], farFoot: [100, 188], footBend: -1, arm: [40, -46], farArm: [150, 60] });
  const up = P([170, 112], -86, { foot: [174, A], farFoot: [198, 150], footBend: -1, arm: [138, 40], farArm: [44, -50], farToe: 10 });
  return { keys: [down, up], trace: 'hip', loop: 'pingpong', equip: [], follow: [], ...o };
}

// ---- sangles de suspension (point d'accroche en haut devant) ----
const AN = [262, -34];
const strapped = (hip, torso, hand, o) => P(hip, torso, { foot: FOOT, footBend: -1, hand, handBend: 1, ...o });
const trxSquat = (o = {}) => ({ keys: [strapped([148, 112], -92, [190, 92], o.up), strapped([120, 152], -70, [186, 96], o.down)], trace: 'hip', loop: 'pingpong', equip: [], follow: [trx(AN)] });
const kneel = (hip, torso, o = {}) => P(hip, torso, { foot: [hip[0] + 40, A], farFoot: [hip[0] - 40, 192], farFootBend: -1, footBend: -1, farToe: 160, farToeBend: 1, ...o });

// ---- machines ----
const sissyBase = [rect(112, G - 7, 76, 7, '#334155', 3), pad([139, 158], [139, 176], 9), line([136, 178], [136, G - 6], 4), { k: 'circle', c: [160, 184], r: 5, fill: '#7b8492' }, line([166, 186], [172, G - 6], 3)];
const sissy = kind => ping([B(kind, HIP, -90, { foot: [150, 190] }), B(kind, [111, 148], -84, { foot: [150, 190] })], kind, { equip: sissyBase });
function pendulum() {
  const mk = (hip, t) => { const sh = shoulderOf(hip, t); return P(hip, t, { foot: [184, 178], footBend: -1, hand: pt(sh, 14, -2), handBend: 1 }); };
  return { keys: smooth([mk([128, 116], -118), mk([132, 138], -112), mk([146, 160], -102)]), trace: 'hip', loop: 'pingpong', equip: [line([40, -6], [40, G], 5), rect(26, G - 6, 190, 6, '#334155', 2), pad([164, 188], [206, 176], 7), line([188, 184], [188, G - 4], 4)], follow: [{ k: 'lever', pivot: [40, 0], at: 'shoulder', w: 6 }, { k: 'seg', a: 'hip', b: 'shoulder', dx: -11, dy: 4, w: 10 }] };
}
function reverseHack() {
  const mk = (hip, t) => { const sh = shoulderOf(hip, t); return P(hip, t, { foot: [110, 188], footBend: -1, hand: pt(sh, 10, 12), handBend: 1 }); };
  return { keys: [mk([146, 113], -62), mk([112, 146], -46)], trace: 'hip', loop: 'pingpong', equip: [line([146, 196], [226, 46], 4), rect(84, G - 8, 90, 8, '#334155', 2), plates(238, 60, 18, 120, 4)], follow: [{ k: 'padAt', at: 'shoulder', dx: 8, dy: 2, w: 9, h: 34 }] };
}
const singlePress = kind => { const s = legPress({ kind }); return each(s, p => ({ ...p, farFoot: kind === '45' ? [158, 192] : [146, 192] })); };

/** Position basse tenue, coudes à l'intérieur des genoux : on ouvre les hanches (vue de face). */
function prying() {
  const mk = (c, kx) => F(c, 158, { bend: 0.35, foot: [c + 24, A], knee: [c + kx, 158], hand: [c + 7, 142], handBend: 1 });
  const s = (d, r, l) => { const c = 160 + d; return F(c, 158, { bend: 0.35, foot: [186, A], footL: [134, A], knee: [r, 157], kneeL: [l, 157], hand: [c + 7, 142], handL: [c - 7, 142], handBend: 1 }); };
  void mk;
  return { view: 'front', trace: false, loop: 'pingpong', keys: [s(-9, 200, 116), s(9, 204, 120)], equip: [], follow: [kb({ side: 'R', bx: -7, by: 6 })] };
}

export const LEGS = {
  x_pistol_pole: S(plus(each(pistolSquat(), (p, i) => ({ ...p, arm: undefined, hand: i ? [193, 100] : [194, 84], handBend: 1 })), post(196, -6), [], { hands: 'grip' }), 'Tiens un poteau ou un montant devant toi : les mains aident juste ce qu’il faut.'),
  x_band_squat: S(gear(sq('body'), [loop('knee', { dx: -4, dy: -3, ang: 60 })]), 'Mini-bande juste au-dessus des genoux : pousse les genoux vers l’extérieur, contre la bande.'),
  x_banded_barbell_squat: S(plus(sq('bar'), rackPost, [band([150, 196], { at: 'shoulder', dx: -3, dy: -4 })]), 'Élastiques fixés au sol et à la barre : plus tu montes, plus ça résiste. Mets moins lourd que d’habitude sur la barre.'),
  x_box_squat: S(sq('bar', { down: boxDown, scene: { equip: [boxBehind, ...rackPost] } }), 'Caisse derrière toi, à hauteur de genou : assieds-toi dessus en contrôle, sans te laisser tomber ni te relâcher, puis repars.'),
  x_box_squat_body: S(sq('body', { down: [[108, 150], -58], scene: { equip: [boxBehind] } }), 'Caisse ou chaise derrière toi : recule les fesses, effleure l’assise, puis remonte.'),
  x_bulgarian_barbell: S(bulgarian('bar'), 'Barre sur le haut du dos, dessus du pied arrière posé sur le banc.'),
  x_bulgarian_body: S(bulgarian('body'), 'Sans charge, mains devant la poitrine : la bonne version pour apprendre l’équilibre.'),
  x_bulgarian_goblet: S(bulgarian('goblet'), 'Un seul haltère tenu contre la poitrine, à deux mains.'),
  x_bulgarian_smith: S(bulgarian('bar', { equip: [line([124, -20], [124, G], 3), line([172, -20], [172, G], 3)] }), 'Barre guidée sur le haut du dos : avance assez le pied avant pour que le tibia reste presque vertical.'),
  x_bulgarian_kb_pole: S(bulgarian('kb', { pose: { farHand: [194, 88] }, equip: post(196, -6) }), 'Une kettlebell d’un côté, l’autre main sur un poteau pour l’équilibre.'),
  x_barbell_step_knee: S(stepKnee('bar'), 'Barre sur le haut du dos ; en haut, monte le genou libre à hauteur de hanche.'),
  x_front_rack_step_knee: S(stepKnee('front'), 'Barre sur l’avant des épaules, coudes hauts ; en haut, monte le genou libre à hauteur de hanche.'),
  x_step_up_body: S(stepKnee('body', { knee: false }), 'Sans charge : pousse avec la jambe posée sur la caisse, pas avec celle du sol.'),
  x_step_up_knee: S(stepKnee('body'), 'Sans charge ; en haut, monte le genou libre à hauteur de hanche et tiens une seconde.'),
  x_step_down: S(stepDown(), 'Debout sur une marche, une jambe dans le vide.'),
  x_hack_squat_barbell: S({ keys: [P([132, 157], -56, { foot: FOOT, footBend: -1, hand: [140, 164], handBend: 1 }), P([146, 112], -88, { foot: FOOT, footBend: -1, hand: [138, 112], handBend: 1 })], trace: 'wrist', loop: 'pingpong', equip: [], follow: [plate('wrist', 17)] }, 'La barre est DERRIÈRE les jambes : bras tendus, prise paumes vers l’arrière.'),
  x_reverse_lunge_barbell: S(backLunge('bar'), 'Barre sur le haut du dos ; recule un pied, puis repousse avec la jambe avant.'),
  x_walking_lunge_barbell: S(walkLunge('bar'), 'Barre sur le haut du dos ; enchaîne les pas vers l’avant, sans t’arrêter pieds joints si tu es à l’aise.'),
  x_zercher_squat: S(plus(sq('zercher'), rackPost), 'Barre dans le pli des coudes, avant-bras serrés contre la poitrine (mousse ou serviette autour de la barre si ça fait mal).'),
  x_pause_squat: S({ ...plus(sq('bar'), rackPost), keys: chain([[sq('bar').keys[0], 0], [sq('bar').keys[0], 0.3], [sq('bar').keys[1], 1.5], [sq('bar').keys[1], 2], [sq('bar').keys[0], 1]]), loop: 'cycle' }, 'En bas, arrête-toi 2 à 3 secondes, ventre gainé, puis remonte.'),
  x_cossack: S(cossack('body'), 'Pieds très écartés, mains devant la poitrine.'),
  x_cossack_db: S(cossack('goblet'), 'Un haltère tenu contre la poitrine.'),
  x_db_front_squat: S(sq('frontDb'), 'Haltères posés sur l’avant des épaules, coudes devant.'),
  x_db_front_squat_heels: S(sq('frontDb', heels), 'Talons sur une cale de 2 à 5 cm : les genoux avancent plus, les quadriceps travaillent plus.'),
  x_db_squat: S(sq('db'), 'Un haltère dans chaque main, bras le long du corps.'),
  x_db_overhead_squat: S(sq('over', { pose: {} }), 'Haltères au-dessus de la tête, bras tendus : ils restent à la verticale du milieu du pied.'),
  x_db_lateral_lunge: S(latLunge('db'), 'Un haltère dans chaque main ; ils passent de part et d’autre de la jambe fléchie.'),
  x_lateral_lunge: S(latLunge('body'), 'Sans charge, un côté puis l’autre.'),
  x_trx_lateral_lunge: S(latLunge('trx'), 'Sangles à hauteur de poitrine : les mains aident à garder l’équilibre et à remonter.'),
  x_db_reverse_lunge: S(backLunge('db'), 'Un haltère dans chaque main ; recule un pied, puis repousse avec la jambe avant.'),
  x_kb_walking_lunge: S(walkLunge('kb'), 'Une kettlebell dans chaque main, bras tendus.'),
  x_front_foot_elevated: S(split('db', { foot: [186, 180], dy: -8, scene: { equip: [wood(164, 186, 46, 14)] } }), 'Pied avant sur une marche de 10 à 15 cm : tu descends plus bas.'),
  x_plate_lunge: S(fwdLunge('plate'), 'Un disque tenu à deux mains devant la poitrine.'),
  x_split_squat_hold: S(still({ ...split('body'), keys: [split('body').keys[1], move(split('body').keys[1], 0, -1.5)].map((p, i) => (i ? { ...p, foot: [186, A], farFoot: [112, 190] } : p)) }), 'Descends en fente et reste en bas, genou arrière juste au-dessus du sol.'),
  x_lunge_twist: S(walkLunge('body', { map: (p, i) => (i === 1 ? p : { ...p, hand: pt(shoulderOf(p.hip, p.torso), 34 - i * 6, 22), armFlat: 0.6 }) }), 'En bas de chaque pas, tourne le buste du côté de la jambe avant, puis reviens de face.'),
  x_high_knees: S(highKnees(), null),
  x_jumping_jack: S(jumpingJack(), null),
  x_sprinter_lunge: S(sprintLunge(), null),
  x_squat_thrust: S(squatThrust(), null),
  x_squat_calf_raise: S({ keys: smooth([B('out', [128, 150], -76, { foot: FOOT }), B('out', HIP, -90, { foot: FOOT }), B('out', [156, 95], -90, { foot: [156, 178], toe: 62 })]), trace: 'hip', loop: 'pingpong', equip: [], follow: [] }, 'En haut du squat, enchaîne en montant sur la pointe des pieds.'),
  x_single_leg_press_45: S(singlePress('45'), 'Une seule jambe sur la plateforme, l’autre pied au sol. Commence avec moins de la moitié de ta charge habituelle.'),
  x_single_leg_press: S(singlePress('horizontal'), 'Une seule jambe sur la plateforme, l’autre pied au sol.'),
  x_sissy_squat: S(sissy('body'), null),
  x_sissy_squat_db: S(sissy('goblet'), 'Un haltère tenu contre la poitrine.'),
  x_pendulum_squat: S(pendulum(), null),
  x_reverse_hack: S(reverseHack(), null),
  x_smith_front_squat: S(plus(sq('front'), [line([128, -20], [128, G], 3), line([176, -20], [176, G], 3)]), 'Barre guidée posée sur l’avant des épaules, bras croisés ou coudes hauts.'),
  x_smith_lunge: S(split('bar', { scene: { equip: [line([128, -20], [128, G], 3), line([172, -20], [172, G], 3)] } }), 'Barre guidée sur le haut du dos ; les pieds restent en place, tu descends à la verticale.'),
  x_goblet_prying: S(prying(), null),
  x_balance_reach: S({ view: 'front', trace: 'ankle', loop: 'pingpong', keys: [F(160, 118, { foot: [212, 184], footL: [152, A], kneeL: [147, 156], knee: [190, 152], hand: [186, 108], handBend: 1 }), F(158, 122, { foot: [174, 190], footL: [152, A], kneeL: [146, 158], knee: [172, 158], hand: [184, 112], handBend: 1 }), F(156, 120, { foot: [116, 186], footL: [152, A], kneeL: [148, 157], knee: [146, 154], hand: [182, 110], handBend: 1 })], equip: [], follow: [] }, null),
  // sangles
  x_trx_squat: S(trxSquat(), 'Face au point d’accroche, bras tendus : les sangles aident à garder l’équilibre.'),
  x_trx_squat_row: S({ ...trxSquat(), keys: smooth([strapped([120, 152], -70, [186, 96]), strapped([146, 112], -96, [190, 82]), strapped([146, 112], -96, [152, 92])]) }, 'Remonte du squat puis tire les poignées vers les côtes, coudes près du corps.'),
  ply_x_trx_jump_squat: S({ ...trxSquat(), keys: chain([[strapped([120, 152], -70, [186, 96]), 0], [strapped([120, 152], -70, [186, 96]), 0.3], [strapped([148, 92], -90, [188, 84], { foot: [150, 174], toe: 60 }), 0.4], [strapped([134, 140], -76, [186, 94]), 0.35], [strapped([120, 152], -70, [186, 96]), 0.3]]), loop: 'cycle' }, 'Tiens les poignées : elles allègent le saut et la réception.'),
  x_trx_pistol: S({ keys: [strapped([148, 112], -92, [190, 92], { farFoot: [212, 160], farToe: -40 }), strapped([128, 162], -70, [186, 100], { farFoot: [211, 158], farToe: -60 })], trace: 'hip', loop: 'pingpong', equip: [], follow: [trx(AN)] }, 'Tiens les poignées bras tendus : elles aident à descendre sur une seule jambe.'),
  x_trx_reverse_lunge: S(gear(backLunge('body', { map: p => ({ ...p, hand: pt(shoulderOf(p.hip, p.torso), 46, 16) }) }), [trx([292, -34])]), 'Tiens les poignées bras tendus et recule un pied.'),
  x_trx_lunge: S({ keys: [B('body', [158, 112], -88, { foot: [174, A], farFoot: [84, 146], farToe: 150 }), B('body', [142, 152], -82, { foot: [174, A], farFoot: [72, 150], farToe: 160 })], trace: 'hip', loop: 'pingpong', equip: [], follow: [trx([78, -34], { at: 'farAnkle' })] }, 'Pied arrière glissé dans la sangle, à mi-hauteur de tibia.'),
  x_trx_burpee: S({ keys: chain([[B('body', [150, 112], -86, { foot: [160, A], farFoot: [84, 148], farToe: 160 }), 0], [B('body', [150, 112], -86, { foot: [160, A], farFoot: [84, 148], farToe: 160 }), 0.3], [P([124, 146], -18, { foot: [150, A], farFoot: [74, 150], farToe: 170, footBend: -1, hand: [180, 194], handBend: 1 }), 0.8], [P([128, 160], -14, { foot: [48, 158], farFoot: [46, 152], farToe: 170, toe: 170, footBend: -1, hand: [180, 194], handBend: 1 }), 0.6], [P([128, 172], -3, { foot: [48, 160], farFoot: [46, 154], farToe: 170, toe: 170, footBend: -1, hand: [180, 194], handBend: 1 }), 0.6], [P([128, 160], -14, { foot: [48, 158], farFoot: [46, 152], farToe: 170, toe: 170, footBend: -1, hand: [180, 194], handBend: 1 }), 0.5], [P([124, 146], -18, { foot: [150, A], farFoot: [74, 150], farToe: 170, footBend: -1, hand: [180, 194], handBend: 1 }), 0.6], [B('body', [150, 112], -86, { foot: [160, A], farFoot: [84, 148], farToe: 160 }), 0.8]], 100), trace: 'hip', loop: 'cycle', equip: [], follow: [trx([70, -34], { at: 'farAnkle' })] }, null),
  x_trx_crossing_lunge: S({ keys: [strapped([150, 112], -88, [192, 88], { farFoot: [176, 156], farToe: 20 }), strapped([130, 150], -76, [184, 98], { farFoot: [92, 188], farToe: 60 })], trace: 'hip', loop: 'pingpong', equip: [], follow: [trx(AN)] }, 'Tiens les poignées : descends en croisant la jambe libre derrière toi, sans la poser, puis remonte genou devant.'),
  x_trx_sprinter: S({ ...sprintLunge(), keys: [P([140, 152], -48, { foot: [170, A], farFoot: [92, 186], footBend: -1, hand: [172, 126], handBend: 1 }), P([168, 112], -74, { foot: [168, A], farFoot: [196, 152], footBend: -1, hand: [188, 78], handBend: 1, farToe: 10 })], follow: [trx([44, -34])] }, 'Dos au point d’accroche, poignées sous les aisselles, corps penché vers l’avant dans les sangles.'),
  // sauts
  ply_x_two_to_one: S(landing({ one: true }), null),
  ply_x_snap_down: S(landing({ snap: true }), null),
  ply_x_bounds: S(bound(false), null),
  ply_x_single_leg_bound: S(bound(true), null),
  ply_x_skater: S(skater(), null),
  ply_x_side_hop: S(sideHop(), null),
  // fessiers et hanches, debout
  x_band_monster_walk: S(monster(), 'Mini-bande au-dessus des genoux (plus dur : aux chevilles).'),
  x_band_hip_abduction: S(abduct({ hands: [180, 100], follow: [band([60, 190], { at: 'ankle', side: 'R' })], equip: post(60, 120) }), 'Élastique accroché en bas, passé autour de la cheville la plus éloignée du point d’accroche.'),
  x_hip_abduction: S(abduct(), 'Sans charge : appuie-toi à un mur si besoin, le bassin ne penche pas.'),
  x_cable_hip_abduction: S(abduct({ follow: [cable([52, 190], 'ankle')].map(e => ({ ...e, side: 'R' })), equip: [line([52, 40], [52, G], 4), plates(26, 60, 18, 120, 3), { k: 'pulley', c: [52, 190], r: 6 }] }), 'Poulie basse, sangle à la cheville la plus éloignée de la machine.'),
  x_split_squat_barbell: S(split('bar'), 'Barre sur le haut du dos, pieds en place : on descend et on remonte à la verticale.'),
  x_reverse_lunge: S(backLunge('body'), 'Sans charge, une jambe puis l’autre.'),
  x_deficit_reverse_lunge: S(backLunge('body', { h: 16 }), 'Debout sur une marche de 10 à 20 cm : recule le pied jusqu’au sol, tu descends plus bas.'),
  x_db_forward_lunge: S(fwdLunge('db'), 'Un haltère dans chaque main ; un pas en avant, puis repousse pour revenir debout. Alterne les jambes.'),
  x_goblet_forward_lunge: S(fwdLunge('goblet'), 'Un haltère tenu contre la poitrine ; un pas en avant, puis reviens debout.'),
  x_goblet_reverse_lunge: S(backLunge('goblet'), 'Un haltère tenu contre la poitrine ; recule un pied, puis reviens debout.'),
  x_goblet_split_squat: S(split('goblet'), 'Un haltère tenu contre la poitrine ; les pieds restent en place.'),
  x_goblet_curtsy: S(curtsy('goblet'), 'Un haltère tenu contre la poitrine.'),
  x_kb_curtsy: S(curtsy('goblet', [kb({ side: 'R', bx: -7, by: 6 })]), 'Une kettlebell tenue contre la poitrine, par les côtés de l’anse.'),
  x_walking_lunge_body: S(walkLunge('body'), 'Sans charge, mains devant la poitrine.'),
  x_db_sumo_squat: S({ view: 'front', trace: 'wrist', loop: 'pingpong', keys: [F(160, 118, { foot: [204, A], knee: [189, 153], hand: [163, 122], handBend: 1 }), F(160, 150, { bend: 0.2, foot: [204, A], knee: [206, 156], hand: [163, 160], handBend: 1 })], equip: [], follow: [{ k: 'db', at: 'wrist', r: 9, h: 90, dx: -3, dy: 12, side: 'R' }] }, 'Un haltère tenu à la verticale entre les jambes, bras tendus.'),
};
void footBand; void highBar; void mat; void horn; void to; void kneeOf; void kneel; void squat;
