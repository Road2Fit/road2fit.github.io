// Bibliothèque : fessiers, ischio-jambiers, adducteurs, mouvements complets (épaulé-développé, arraché haltère…).
import { deadlift, gluteBridge, hipThrust } from '../scenes-legs';
import { backExtension } from '../scenes-pull';
import { cable, db, flatBench, handle, line, mat, pad, plate, plates, pt, pulley, rect, shoulderOf, wood } from '../kit';
import { ANKLE_Y, FOOT, G, HIP, P, S, band, benchAt, chain, each, footBand, gear, hipFor, kb, kneeOf, loop, move, onStep, plus, post, smooth, still, swiss, to, trx } from './base';

const A = ANKLE_Y;
const F = (c, hipY, o = {}) => ({ c, hipY, ...o });
const FL = (w = 120) => rect(160 - w / 2, G - 6, w, 6, '#334155', 2);
const R = 'R';

// ---- charnière de hanche ----
const RDL = deadlift({ kind: 'rdl' });
export const rdl = (follow, o = {}) => ({ ...RDL, follow, ...o });
/** Jambes presque tendues : le buste descend plus bas. */
const stiff = follow => ({ ...RDL, follow, keys: smooth([RDL.keys[0], P([130, 115], -48, { foot: FOOT, footBend: -1, hand: [156, 128], handBend: 1 }), P([124, 117], -14, { foot: FOOT, footBend: -1, hand: [166, 157], handBend: 1 })]) });
const farBack = [96, 188];
/** Un pied en appui léger derrière. */
const kickstand = follow => ({ ...rdl(follow), keys: smooth(RDL.keys.map((p, i) => ({ ...p, farFoot: [118 - i * 2, 187], farToe: 48 }))) });
/** Sur une jambe : le buste et la jambe libre basculent ensemble. */
export function oneLeg(follow, o = {}) {
  const mk = (hip, t, far, hand) => P(hip, t, { foot: FOOT, footBend: -1, farFoot: far, farToe: 60, hand: hand || pt(shoulderOf(hip, t), 0, 53), handBend: 1, ...o.pose });
  return { keys: smooth([mk([150, 112], -90, [142, 190]), mk([145, 113], -48, [98, 176]), mk([140, 115], -10, [59, 102])].map(o.map || (p => p))), trace: 'shoulder', loop: 'pingpong', equip: o.equip || [], follow };
}
const goodMorn = (arm, follow, o = {}) => ({ keys: [P(HIP, -90, { foot: FOOT, footBend: -1, arm }), P([116, 118], -24, { foot: FOOT, footBend: -1, arm: o.arm2 || arm.map(a => a) })], trace: 'shoulder', loop: 'pingpong', equip: o.equip || [], follow });
function pullThrough(follow, equip) {
  return { keys: [P([118, 121], -26, { foot: FOOT, footBend: -1, hand: [127, 139], handBend: 1 }), P([152, 112], -92, { foot: FOOT, footBend: -1, hand: [158, 114], handBend: 1 })], trace: 'hip', loop: 'pingpong', hands: 'grip', equip, follow };
}
function swing() {
  const back = P([116, 126], -28, { foot: FOOT, footBend: -1, hand: [130, 144], handBend: 1 });
  const pass = P([134, 118], -58, { foot: FOOT, footBend: -1, hand: [163, 126], handBend: 1 });
  const up = P([152, 111], -92, { foot: FOOT, footBend: -1, hand: [203, 66], handBend: 1 });
  return { keys: smooth([back, pass, up]), trace: 'wrist', loop: 'pingpong', equip: [], follow: [kb({ along: true })] };
}
const sumoF = (hands, follow, o = {}) => ({ view: 'front', trace: 'wrist', loop: 'pingpong', keys: o.keys || [F(160, 150, { bend: 0.45, foot: [204, A], knee: [207, 156], hand: [160 + hands, o.y || 168], handBend: 1 }), F(160, 117, { foot: [204, A], knee: [189, 153], hand: [160 + hands, 120], handBend: 1 })], equip: [FL(150), ...(o.equip || [])], follow });

// ---- ponts et hip thrusts ----
const FLOOR_SH = [98, 191];
/** Pont de hanches au sol : épaules fixes, a = angle du buste avec le sol. */
export const bridge = (a, foot, o = {}) => P(to(FLOOR_SH, -a, 52), 180 - a, { foot, footBend: -1, arm: [0, 0], neck: a, ...o });
const bridgeS = (keys, follow = [], equip = [], o = {}) => ({ keys, trace: 'hip', loop: 'pingpong', equip, follow, ...o });
const thrust = hipThrust({});
const legOut = far => (p, i) => ({ ...p, farFoot: far[i], farToe: -70 });
const heelsUp = [wood(158, 184, 40, 16)];
const thrustHeels = f => plus(each(thrust, p => ({ ...p, foot: [180, 176], toe: -48 })), [wood(170, 183, 36, 17)], [], { follow: f });
/** Cheville posée sur l'autre genou. */
const fig4 = p => { const k = kneeOf(p.hip, p.foot); return { ...p, foot: [k[0] + 2, k[1] - 7], kneeAt: [(p.hip[0] + k[0]) / 2 + 4, (p.hip[1] + k[1]) / 2 + 3], toe: -20, farFoot: p.foot, farFootBend: -1 }; };

// ---- quadrupédie ----
const QH = [110, 152];
export const quad = (o = {}, hip = QH, t = -8) => P(hip, t, { leg: [90, 180], toe: 160, hand: [shoulderOf(hip, t)[0] + 2, 196], handBend: 1, ...o });
export const quadFar = [68, 192]; // cheville du genou posé au sol

// ---- ischios ----
function nordic(o = {}) {
  const K = [140, 192]; const mk = a => { const hip = to(K, a, 42); const sh = shoulderOf(hip, a); return P(hip, a, { leg: [a + 180, 180], toe: 160, hand: pt(sh, 10, 17), handBend: 1, ...(o.pose ? o.pose(a, sh) : {}) }); };
  return { keys: smooth([mk(-90), mk(-62), mk(o.low || -30)]), trace: 'shoulder', loop: 'pingpong', equip: [mat(84, 176), line([92, 178], [92, G], 4), { k: 'circle', c: [100, 181], r: 6, fill: '#7b8492' }, line([92, 181], [100, 181], 3), ...(o.equip || [])], follow: o.follow || [] };
}
const proneCurl = (follow, equip, floor) => {
  const hip = floor ? [170, 188] : [188, 134]; const c = { torso: 180, ...(floor ? { arm: [172, 200], neck: 0 } : { hand: [96, 140], handBend: -1 }) };
  return { supine: true, keys: [P(hip, 180, { ...c, leg: [0, 0], toe: 70 }), P(hip, 180, { ...c, leg: [0, -92], toe: -25 })], trace: 'ankle', loop: 'pingpong', equip, follow };
};
const reverseHyper = () => ({ supine: true, hands: 'grip', keys: [P([176, 104], 180, { leg: [96, 78], toe: 150, hand: [112, 120], handBend: -1 }), P([176, 104], 180, { leg: [2, 2], toe: 66, hand: [112, 120], handBend: -1 })], trace: 'ankle', loop: 'pingpong', equip: [pad([104, 119], [178, 119], 10), line([116, 124], [116, G], 4), line([168, 124], [168, G], 4), rect(100, G - 6, 84, 6, '#334155', 2)], follow: [] });

// ---- couché sur le côté (vue de face, corps tourné) ----
export const SIDE_TURN = [90, 150, -28];
function clam(follow) {
  const mk = (k, y) => F(150, 112, { knee: [165, 138], foot: [160, 168], kneeL: [k, y], footL: [142, 168], arm: [60, -100], handL: [128, 108], handBend: 1 });
  return { view: 'front', turn: SIDE_TURN, hands: 'open', trace: false, loop: 'pingpong', keys: [mk(141, 138), mk(112, 130)], box: [146, 78, 196, 132], equip: [mat(150, 190)], follow };
}
function copenhagen() {
  const m = hy => F(160, 112, { foot: [190, 180], knee: [184, 146], footL: [150, 194], arm: [18, -58], foreK: 0.5, handL: [132, 118], handBend: 1, lift: hy });
  return { view: 'front', turn: [92, 160, -52], box: [120, 96, 230, 112], hands: 'open', keys: [m(0), m(0.8)], trace: false, loop: 'pingpong', equip: [mat(200, 150), ...benchAt(136, 184, 145)], follow: [], hold: true };
}

// ---- mouvements complets ----
const st = (hand, o = {}) => P(HIP, -90, { foot: FOOT, footBend: -1, handBend: 1, hand, ...o });
const SH = shoulderOf(HIP, -90);
const low = (o = {}) => P([118, 154], -40, { foot: FOOT, footBend: -1, hand: [161, 176], handBend: 1, ...o });
const dip = hand => P([146, 118], -88, { foot: FOOT, footBend: -1, hand, handBend: 1 });
/** Épaulé puis développé, départ au sol. far : l'autre bras (un seul côté travaille). */
export function cleanPress(follow, { far, start } = {}) {
  const f = p => (far ? { ...p, farHand: pt(shoulderOf(p.hip, p.torso), 10, 48) } : p);
  const [a, h, p1, r, o] = [start || low(), st([155, 112]), st(pt(SH, 17, 26)), st(pt(SH, 13, -3)), st(pt(SH, 4, -53))].map(f);
  return { keys: chain([[a, 0], [a, 0.2], [h, 0.55], [p1, 0.22], [f(dip(pt([146, 66], 14, -2))), 0.25], [r, 0.4], [r, 0.2], [o, 0.8], [o, 0.3], [r, 0.8], [p1, 0.35], [h, 0.35], [a, 0.9]], 110), trace: 'wrist', loop: 'cycle', equip: [], follow };
}
function dbSnatch() {
  const f = p => ({ ...p, farHand: pt(shoulderOf(p.hip, p.torso), 20, 40) });
  const [a, h, p1, d, o] = [low({ hand: [156, 180] }), st([157, 108]), st(pt(SH, 18, 8)), P([144, 122], -86, { foot: FOOT, footBend: -1, hand: pt([147.6, 70], 5, -50), handBend: 1 }), st(pt(SH, 4, -53))].map(f);
  return { keys: chain([[a, 0], [a, 0.25], [h, 0.5], [p1, 0.18], [d, 0.25], [o, 0.45], [o, 0.5], [p1, 0.6], [h, 0.35], [a, 0.8]], 100), trace: 'wrist', loop: 'cycle', equip: [], follow: [db('wrist', 9)] };
}
/** Squat puis développé dans le même élan. */
export function thruster(follow, rackAt = [13, -4]) {
  const d = P([128, 150], -72, { foot: FOOT, footBend: -1, handBend: 1 }); const s = shoulderOf(d.hip, d.torso);
  return { keys: smooth([{ ...d, hand: pt(s, ...rackAt) }, st(pt(SH, ...rackAt)), st(pt(SH, 4, -53))]), trace: 'wrist', loop: 'pingpong', equip: [], follow };
}
const HX = 172; const HY = 189;
const crouch = P([124, 152], -24, { foot: [150, A], footBend: -1, hand: [HX, HY], handBend: 1, farHand: [HX, HY] });
const plk = P([112, 155], -17, { foot: [30, 190], footBend: -1, toe: 75, hand: [HX, HY], handBend: 1, farHand: [HX, HY] });
const chest = P([106, 175], -5, { foot: [30, 190], footBend: -1, toe: 75, hand: [HX, HY], handBend: 1, farHand: [HX, HY] });
const both = p => ({ ...p, farHand: p.hand });
/** Les pieds passent en l'air entre accroupi et planche (petit saut). */
const hop = both(P([118, 150], -21, { foot: [92, 176], footBend: -1, toe: 50, hand: [HX, HY], handBend: 1 }));
function manMaker() {
  const row = { ...plk, hand: [142, 146] }; const rowF = { ...plk, farHand: [142, 146] };
  const [h, p1, r, o] = [st([155, 112]), st(pt(SH, 17, 26)), st(pt(SH, 13, -5)), st(pt(SH, 4, -53))].map(both);
  return { keys: chain([[r, 0], [h, 0.6], [crouch, 0.8], [hop, 0.22], [plk, 0.23], [chest, 0.6], [plk, 0.55], [row, 0.5], [plk, 0.4], [rowF, 0.5], [plk, 0.4], [hop, 0.22], [crouch, 0.23], [h, 0.6], [p1, 0.22], [r, 0.3], [o, 0.7], [o, 0.2], [r, 0.6]], 150), trace: false, loop: 'cycle', equip: [], follow: [db('wrist', 8)] };
}
function devilPress() {
  const back = both(P([122, 130], -34, { foot: FOOT, footBend: -1, hand: [138, 150], handBend: 1 })); const pass = both(st([170, 104])); const o = both(st(pt(SH, 4, -53)));
  return { keys: chain([[o, 0], [o, 0.25], [both(st([172, 92])), 0.5], [crouch, 0.8], [hop, 0.22], [plk, 0.23], [chest, 0.5], [plk, 0.5], [hop, 0.22], [crouch, 0.23], [back, 0.4], [pass, 0.4], [o, 0.4]], 130), trace: false, loop: 'cycle', equip: [], follow: [db('wrist', 8)] };
}
const bandAnchor = (x, y) => post(x, y - 20);
const lowPulley = x => [pulley([x, 182], 6), line([x, 40], [x, G], 4), plates(x - 30, 60, 18, 120, 3)];
const TR = x => ({ equip: [], follow: [trx([x, -34], { at: 'ankle' })] });

export const HIPS = {
  // hip thrusts et ponts
  x_hip_thrust_bstance: S(each(thrust, p => ({ ...p, farFoot: [196, 192], farToe: -45 })), 'Un pied à plat, l’autre plus loin devant, posé sur le talon : presque tout le travail se fait sur la première jambe.'),
  x_hip_thrust_fig4: S(gear(each(thrust, fig4), []), 'Sans charge : cheville posée sur le genou de l’autre jambe, tu pousses avec une seule jambe.'),
  x_hip_thrust_heels: S(thrustHeels([plate('hip', 12)]), 'Talons sur une marche ou des disques : les ischio-jambiers travaillent davantage.'),
  x_hip_thrust_single: S(gear(each(thrust, legOut([[214, 164], [226, 124]])), [db('hip', 9)]), 'Un haltère sur le bassin (ou rien pour commencer), une jambe tendue devant : l’autre fait tout le travail.'),
  x_hip_thrust_kb: S(gear(thrust, [kb({ at: 'hip', bx: 0, by: -14 })]), 'Une kettlebell posée sur le bas du ventre, tenue à deux mains.'),
  x_bridge_band: S(plus(gluteBridge(), [], [loop('knee', { ang: 20 })]), 'Mini-bande au-dessus des genoux : pousse-les vers l’extérieur pendant toute la montée.'),
  x_bridge_barbell: S(plus(each(gluteBridge(), p => ({ ...p, arm: undefined, hand: [p.hip[0] - 7, p.hip[1] - 9], handBend: 1 })), [], [plate('hip', 14)], { hands: 'grip' }), 'Barre posée sur le bassin (mousse conseillée), tenue à deux mains. Épaules au sol, pas de banc.'),
  x_bridge_feet_up: S(bridgeS([bridge(2, [198, 154]), bridge(46, [198, 154])].map(p => ({ ...p, arm: undefined, hand: pt(p.hip, -2, -9), handBend: 1 })), [db('hip', 9)], [wood(182, 160, 46, 40)]), 'Pieds sur une caisse ou un banc, haltère sur le bassin : l’amplitude est plus grande.'),
  x_bridge_single: S(bridgeS([bridge(1, [172, A], { farFoot: [228, 172], farToe: -60 }), bridge(43, [172, A], { farFoot: [202, 104], farToe: -80 })]), 'Une jambe tendue dans l’alignement de la cuisse, l’autre pousse.'),
  x_frog_pump: S(bridgeS([bridge(1, [182, A], { kneeAt: [168, 170], toe: -10 }), bridge(32, [182, A], { kneeAt: [166, 162], toe: -10 })]), 'Plantes de pieds collées l’une contre l’autre, genoux ouverts comme une grenouille.'),
  x_trx_hip_press: S(bridgeS([bridge(2, [196, 154], { toe: -70 }), bridge(46, [194, 154], { toe: -70 })], [trx([196, -34], { at: 'ankle' })]), 'Allongé, talons dans les sangles à mi-hauteur de tibia, genoux pliés.'),
  // charnières
  x_band_good_morning: S(goodMorn([112, -66], [footBand({ at: 'shoulder', dx: -4, dy: -4 })]), 'Élastique sous les pieds et derrière la nuque, posé sur le haut du dos (jamais sur les vertèbres du cou).'),
  x_good_morning_body: S(goodMorn([-20, -150], [], { arm2: [46, -84] }), 'Sans charge, mains derrière la tête : idéal pour apprendre à reculer les fesses.'),
  x_good_morning_db: S(goodMorn([72, -88], [db('wrist', 9)], { arm2: [92, -62] }), 'Un haltère tenu contre le haut de la poitrine, ou posé derrière la nuque.'),
  x_hinge_drill: S(plus(each(goodMorn([118, -88], []), p => ({ ...p, arm: undefined, hand: pt(p.hip, 6, -4), handBend: 1 })), [rect(82, 20, 8, 180, '#4b5563', 2)]), null),
  x_band_pull_through: S(pullThrough([band([46, 176])], bandAnchor(46, 170)), 'Élastique accroché en bas derrière toi, passé entre les jambes, tenu à deux mains.'),
  x_cable_pull_through: S(pullThrough([cable([44, 182], 'wrist'), handle('wrist')], lowPulley(44)), 'Dos à la poulie basse, corde entre les jambes, un ou deux pas vers l’avant pour tendre le câble.'),
  x_band_rdl: S(rdl([footBand()]), 'Élastique sous les pieds, une extrémité dans chaque main : plus tu montes, plus ça tire.'),
  x_kb_rdl: S(rdl([kb()]), 'Une kettlebell dans chaque main (ou une seule à deux mains), devant les cuisses.'),
  x_speed_rdl: S({ ...RDL, keys: chain([[RDL.keys[0], 0], [RDL.keys[0], 0.3], [RDL.keys[1], 0.8], [RDL.keys[2], 0.8], [RDL.keys[1], 0.2], [RDL.keys[0], 0.35]]), loop: 'cycle', follow: [db('wrist', 8)] }, 'Charge légère (40 à 60 % de d’habitude) : descends en contrôle, remonte le plus vite possible.'),
  x_deficit_rdl: S(onStep(gear(RDL, [plate('wrist', 14)]), 16), 'Debout sur une marche ou un disque de 5 à 10 cm : la barre descend plus bas, seulement si le dos reste plat.'),
  x_deficit_rdl_db: S(onStep(rdl([db('wrist', 8)]), 16), 'Debout sur une marche, un haltère dans chaque main : l’étirement est plus grand.'),
  x_kickstand_rdl: S(kickstand([db('wrist', 8)]), 'Un pied à plat, l’autre reculé sur la pointe, juste pour l’équilibre.'),
  x_lever_rdl: S(rdl([{ k: 'lever', pivot: [252, 176], at: 'wrist', w: 7 }, handle('wrist')], { equip: [rect(120, G - 4, 60, 4, '#334155', 2), rect(236, 170, 34, 30, '#334155', 3), ...[line([252, 176], [286, 176], 4)], { k: 'circle', c: [280, 176], r: 13, fill: '#475569', stroke: '#94a3b8', w: 2 }] }), 'Debout sur la plateforme, face au levier ; règle la hauteur de départ pour ne pas arrondir le dos.'),
  x_stiff_leg_barbell: S(stiff([plate('wrist', 14)]), 'Jambes presque tendues : descends jusqu’à sentir l’étirement derrière les cuisses, dos plat.'),
  x_stiff_leg_db: S(stiff([db('wrist', 8)]), 'Un haltère dans chaque main, jambes presque tendues.'),
  x_smith_sumo_rdl: S(sumoF(16, [{ k: 'hbar', at: 'wrist', ext: 34, r: 14 }], { keys: [F(160, 117, { foot: [204, A], knee: [189, 153], hand: [176, 122], handBend: 1 }), F(160, 126, { bend: 0.75, foot: [204, A], knee: [196, 154], hand: [176, 154], handBend: 1 })], equip: [line([104, 0], [104, G], 3), line([216, 0], [216, G], 3)] }), 'Barre guidée, pieds écartés et ouverts, mains entre les jambes.'),
  x_db_cross_rdl: S({ view: 'front', trace: 'wrist', loop: 'pingpong', keys: [F(160, 112, { hand: [184, 118], handL: [134, 100], handBend: 1, foot: [178, A] }), F(160, 120, { bend: 0.75, foot: [178, A], knee: [178, 152], hand: [152, 152], handL: [130, 116], handBend: 1 })], equip: [FL(110)], follow: [{ ...db('wrist', 8), side: R }] }, 'Un seul haltère : descends-le vers le pied opposé, sans tourner le bassin.'),
  x_deadlift_body: S({ ...deadlift({}), keys: deadlift({}).keys.map((p, i) => (i ? p : { ...p, hip: [122, 150], torso: -40 })), follow: [], hands: 'open' }, 'Sans charge : le geste du soulevé de terre pour apprendre à plier les hanches, dos plat.'),
  x_deadlift_db: S({ ...deadlift({ kind: 'trap' }), keys: deadlift({ kind: 'trap' }).keys.map((p, i) => (i ? p : { ...p, hip: [120, 152], torso: -42 })), follow: [db('wrist', 9)] }, 'Un haltère de chaque côté des pieds.'),
  x_deadlift_deficit: S(onStep(deadlift({}), 10), 'Debout sur une plateforme de 2 à 5 cm : la barre part plus bas, garde le dos plat.'),
  x_deadlift_snatch: S({ view: 'front', trace: 'wrist', loop: 'pingpong', keys: [F(160, 140, { bend: 0.75, knee: [182, 153], foot: [178, A], hand: [203, 172], handBend: 1 }), F(160, 112, { knee: [178, 152], foot: [178, A], hand: [203, 98], handBend: 1 })], equip: [FL(150)], follow: [{ k: 'hbar', at: 'wrist', ext: 14, r: 17 }] }, 'Prise très large, comme à l’arraché : le buste descend plus, le haut du dos travaille beaucoup. Prends moins lourd.'),
  x_kb_sumo_deadlift: S(sumoF(3, [kb({ side: R, bx: -3, by: 13, r: 11 })], { y: 164 }), 'Une kettlebell entre les pieds, pieds écartés et ouverts, buste assez droit.'),
  x_kb_swing: S(swing(), null),
  x_sl_rdl: S(oneLeg([], { pose: { armFlat: 0 } }), 'Sans charge : garde le bassin bien à plat, comme si tu portais un plateau sur le bas du dos.'),
  x_sl_rdl_db: S(oneLeg([db('wrist', 8)]), 'Un haltère dans la main du côté de la jambe levée (ou un dans chaque main).'),
  x_sl_rdl_kb_deficit: S(onStep(oneLeg([kb()]), 14), 'Debout sur une marche, une kettlebell à la main : amplitude plus grande.'),
  x_trx_hinge: S({ keys: [P([152, 111], -90, { foot: FOOT, footBend: -1, hand: [200, 76], handBend: 1 }), P([116, 118], -14, { foot: FOOT, footBend: -1, hand: [218, 98], handBend: 1, armFlat: 0 })], trace: 'hip', loop: 'pingpong', equip: [], follow: [trx([256, -34])] }, 'Face au point d’accroche, bras tendus : recule les fesses, les sangles aident à garder l’équilibre.'),
  x_trx_sl_hinge: S(gear(oneLeg([], { map: (p, i) => ({ ...p, hand: [[200, 78], [214, 88], [234, 100]][i] }) }), [trx([276, -34])]), 'Tiens les poignées : elles aident à l’équilibre pendant que tu bascules sur une jambe.'),
  // machines, poulie, banc
  x_cable_bench_kickback: S({ keys: [P([110, 128], -10, { kneeAt: [136, 161], foot: [101, 178], farFoot: [74, 146], farKneeAt: [112, 146], farToe: 160, hand: [164, 144], handBend: 1, toe: 130 }), P([110, 128], -10, { kneeAt: [70, 118], foot: [30, 108], farFoot: [74, 146], farKneeAt: [112, 146], farToe: 160, hand: [164, 144], handBend: 1, toe: 70 })], trace: 'ankle', loop: 'pingpong', equip: [...benchAt(74, 190, 152), pulley([244, 176], 6), plates(250, 50, 18, 130, 3)], follow: [cable([244, 176], 'ankle')] }, 'À quatre pattes sur le banc, sangle à la cheville, câble devant toi : la jambe part tendue vers l’arrière.'),
  x_kickback_machine: S({ hands: 'grip', keys: [P([120, 116], -40, { foot: [140, 176], farFoot: [122, A], hand: [186, 96], handBend: 1 }), P([120, 116], -40, { foot: [44, 144], toe: 60, farFoot: [122, A], hand: [186, 96], handBend: 1 })], trace: 'ankle', loop: 'pingpong', equip: [pad([142, 118], [172, 96], 9, true), line([176, 112], [176, G], 4), line([176, 98], [196, 94], 4), rect(90, G - 6, 130, 6, '#334155', 2), plates(230, 60, 18, 120, 4)], follow: [{ k: 'padAt', at: 'ankle', dx: -4, dy: 6, w: 20, h: 7 }, { k: 'lever', pivot: [158, 128], at: 'ankle', w: 5 }] }, null),
  x_reverse_hyper: S(reverseHyper(), null),
  x_back_ext_single: S(each(backExtension({}), p => ({ ...p, farFoot: to(p.hip, 150, 83), farToe: 60 })), 'Une seule jambe calée sous le boudin, l’autre reste libre, tendue.'),
  // quadrupédie, sol
  x_fire_hydrant: S({ keys: [quad({ leg: undefined, foot: [68, 192], kneeAt: [110, 193] }), quad({ leg: undefined, foot: [74, 158], kneeAt: [116, 161], farFoot: quadFar, farToe: 160, farFootBend: -1, farKneeAt: [110, 193] })], trace: 'knee', loop: 'pingpong', equip: [mat(56, 130)], follow: [] }, null),
  x_quad_hip_ext: S({ keys: [quad({ leg: undefined, foot: [68, 192], farFoot: quadFar, farToe: 160, farKneeAt: [110, 193] }), quad({ leg: undefined, foot: [28, 140], toe: 78, farFoot: quadFar, farToe: 160, farKneeAt: [110, 193] })], trace: 'ankle', loop: 'pingpong', equip: [mat(56, 130)], follow: [] }, null),
  x_clamshell: S(clam([]), null),
  x_clamshell_band: S(clam([loop('knee', { dy: 0 })]), 'Mini-bande au-dessus des genoux.'),
  x_copenhagen: S(copenhagen(), null),
  x_sl_balance: S(still({ view: 'front', loop: 'pingpong', keys: [F(156, 111, { foot: [174, 164], knee: [174, 134], footL: [150, A], arm: [22, 6] }), F(157, 111.4, { foot: [175, 164], knee: [175, 134], footL: [150, A], arm: [18, 3] })], equip: [], follow: [] }), null),
  // ischios
  x_nordic: S(nordic(), null),
  x_nordic_assisted: S(nordic({ low: -14, pose: (a, sh) => ({ hand: a > -40 ? [sh[0] + 14, 194] : pt(sh, 16, 22) }) }), 'Descends le plus lentement possible, rattrape-toi avec les mains au sol puis repousse-toi pour remonter.'),
  x_band_leg_curl: S({ ...proneCurl([band([282, 184], { at: 'ankle' })], [mat(56, 200), ...post(282, 160)], true) }, 'À plat ventre, élastique accroché derrière toi en bas, passé autour des chevilles.'),
  x_db_leg_curl_bench: S(proneCurl([db('ankle', 9)], [pad([98, 148], [214, 148], 9), line([112, 153], [112, G], 3), line([200, 153], [200, G], 3)]), 'À plat ventre sur un banc, haltère serré entre les pieds. Fais-toi aider pour le placer.'),
  x_db_leg_curl_floor: S(proneCurl([db('ankle', 8)], [mat(56, 200)], true), 'À plat ventre au sol, un haltère léger serré entre les pieds.'),
  x_slider_leg_curl: S(bridgeS([bridge(20, [224, 192], { toe: -80 }), bridge(43, [172, 192], { toe: -30 })], [{ k: 'slider', at: 'ankle' }], [], { trace: 'ankle' }), 'Talons sur deux disques glissants (ou chaussettes sur sol lisse), bassin levé tout le long.'),
  x_towel_leg_curl: S(bridgeS([bridge(20, [224, 192], { toe: -80 }), bridge(43, [172, 192], { toe: -30 })], [{ k: 'slider', at: 'ankle' }], [], { trace: 'ankle' }), 'Talons sur une serviette, sur un sol lisse : tire les talons vers toi, bassin levé.'),
  x_swiss_leg_curl: S(bridgeS([bridge(29, [222, 150], { toe: -80 }), bridge(50, [172, 150], { toe: -20 })], [{ k: 'swissF', at: 'ankle', r: 22, dx: 0, dy: 28 }], [], { trace: 'ankle' }), 'Talons sur un gros ballon, bassin levé : fais rouler le ballon vers toi.'),
  x_trx_leg_curl: S(bridgeS([bridge(27, [222, 154], { toe: -80 }), bridge(47, [172, 156], { toe: -30 })], TR(200).follow, [], { trace: 'ankle' }), 'Talons dans les sangles, bassin levé tout le long.'),
  // complets
  x_clean_press_barbell: S(cleanPress([plate('wrist', 17)]), 'Barre au sol : épaulé jusqu’aux épaules, pause, puis développé au-dessus de la tête.'),
  x_clean_press_db_single: S(cleanPress([db('wrist', 9)], { far: true }), 'Un seul haltère : amène-le à l’épaule, puis pousse-le au-dessus de la tête. Un bras puis l’autre.'),
  x_clean_press_kb: S(cleanPress([kb({ along: 'rack' })]), 'Une kettlebell dans chaque main : elles viennent se poser contre les avant-bras, puis tu les pousses au-dessus de la tête.'),
  x_db_snatch: S(dbSnatch(), null),
  x_thruster_barbell: S(thruster([plate('wrist', 14)]), 'Barre sur l’avant des épaules, prise juste plus large que les épaules.'),
  x_thruster_db: S(thruster([db('wrist', 8)]), 'Un haltère dans chaque main, à hauteur d’épaule.'),
  x_thruster_kb: S(thruster([kb({ along: 'rack' })]), 'Une kettlebell dans chaque main, posées contre les avant-bras.'),
  x_man_maker: S(manMaker(), null),
  x_devil_press: S(devilPress(), null),
};
void farBack; void heelsUp; void flatBench; void swiss; void hipFor; void move;
