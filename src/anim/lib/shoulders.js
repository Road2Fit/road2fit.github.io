// Bibliothèque : épaules.
import { overheadPress, lateralRaise, rearFly, frontRaise, facePull, uprightRow, externalRotation } from '../scenes-shoulders';
import { handstand } from '../scenes-oly';
import { facePullFront, uprightRowFront } from '../scenes-alt';
import { ball, cable, db, handle, line, mat, pad, plate, plates, pt, pulley, rect, shoulderOf } from '../kit';
import { ANKLE_Y, BENT, F, FL, FOOT, G, HIP, P, S, TBF, TFF, back, band, chain, col, cyc, each, wallAt, footBand, front, fwd, gear, halfKneel, hbar, kb, landmine, plus, post, prone, rad, side, smooth, still, stoolF, to, trx } from './base';

const A = ANKLE_Y;
const SH = shoulderOf(HIP, -90);
const st = (o = {}) => P(HIP, -90, { foot: FOOT, footBend: -1, handBend: 1, ...o });
const farHip = p => ({ ...p, farHand: pt(shoulderOf(p.hip, p.torso), 9, 46) });
const R = 'R';
const seat = o => ({ knee: [182, 150], ...o }); // assis de face
const f = (o, hy = 112) => F(160, hy, o);

// ---- développés debout ----
const press = (follow, a = [13, -6], b = [4, -53], o = {}) => side([st({ hand: pt(SH, ...a), ...o }), st({ hand: pt(SH, ...b), ...o })], { follow });
/** Développé avec un petit élan des jambes. */
function pushPress(follow) {
  const r = st({ hand: pt(SH, 13, -5) }); const d = P([146, 119], -88, { foot: FOOT, footBend: -1, handBend: 1, hand: pt(shoulderOf([146, 119], -88), 13, -5) }); const o = st({ hand: pt(SH, 4, -53) });
  return side(chain([[r, 0], [r, 0.2], [d, 0.35], [r, 0.18], [o, 0.35], [o, 0.35], [r, 0.8]]), { loop: 'cycle', follow });
}
const pressF = (keys, follow, o = {}) => front(keys.map(([x, y, e]) => f({ hand: [160 + x, y], handBend: 1, ...e })), { follow, ...o });
const seatedBar = () => gear(overheadPress({ tool: 'db' }), [plate('wrist', 12)]);
const zPress = () => { const hip = [140, 190]; const sh = shoulderOf(hip, -90); const c = { leg: [0, 0], toe: -70, handBend: 1 }; return side([P(hip, -90, { ...c, hand: pt(sh, 13, -6) }), P(hip, -90, { ...c, hand: pt(sh, 4, -53) })], { equip: [mat(110, 130)], follow: [plate('wrist', 12)] }); };
/** Développé landmine : l'autre bout de la barre pivote au sol, devant. */
function lmPress(one) {
  const hip = [146, 112]; const t = -80; const sh = shoulderOf(hip, t); const c = { foot: [172, A], farFoot: [118, 191], footBend: -1, handBend: 1 };
  const mk = h => { const p = P(hip, t, { ...c, hand: pt(sh, ...h) }); return one ? { ...p, farHand: pt(sh, 10, 46) } : p; };
  return side([mk([17, 2]), mk([41, -32])], { equip: [rect(272, 188, 22, 12, '#334155', 2)], follow: [landmine([284, 192], { ext: 12, r: 11 })] });
}
// ---- élévations ----
const raiseF = (keys, follow, o = {}) => front(keys.map(([arm, e]) => f({ arm, ...e }, o.hy)), { follow, equip: o.equip || [], ...(o.x || {}) });
const seatedF = { hy: 150, equip: stoolF };
const latF = raiseF([[[80, 88]], [[2, 9]]], []);
const oneL = { handL: [134, 112] };
function lateralFront() {
  const d = f({ arm: [80, 88] }); const l = f({ arm: [2, 8] }); const fr = f({ hand: [180, 64], flat: true });
  void fr;
  // vue de profil : bras devant ; le côté se voit en raccourci
  const D = st({ hand: pt(SH, 4, 52) }); const Lt = st({ hand: pt(SH, 6, 2), armFlat: 1 }); const Fr = st({ hand: pt(SH, 53, 0) });
  void d; void l;
  return side(chain([[D, 0], [D, 0.2], [Lt, 0.8], [Lt, 0.15], [Fr, 0.8], [Fr, 0.15], [D, 1]]), { loop: 'cycle', follow: [db('wrist', 8)] });
}
/** Corps penché d'un bloc, une main accrochée à un montant. */
const lean = (follow, equip) => { const POST = 126; const o = rad(-16); const [x, y] = [POST - 160, 66 - 197]; const hold = [160 + x * Math.cos(o) - y * Math.sin(o), 197 + x * Math.sin(o) + y * Math.cos(o)]; return { view: 'front', turn: [16, 160, 0], trace: false, loop: 'pingpong', hands: 'grip', keys: [[74, 84], [2, 8]].map(arm => F(160, 112, { arm, handL: hold, foot: [168, A], footL: [152, A] })), equip: [line([POST, -10], [POST, G], 5), ...equip], follow }; };
/** Allongé sur le côté : bras du dessus. */
function sideLying(turn, equip, box, legs = {}) {
  const mk = h => F(150, 112, { foot: [160, 194], knee: [162, 153], footL: [144, 194], kneeL: [140, 153], arm: [60, -100], handL: h, ...legs });
  return { view: 'front', turn, hands: 'grip', trace: false, loop: 'pingpong', keys: smooth([mk([128, 111]), mk([95, 97]), mk([80, 60])]), box, equip, follow: [{ ...db('wrist', 8), side: 'L' }] };
}
function sidePlankRaise() {
  const m = h => ({ c: 160, hipY: 112, foot: [164, 194], arm: [18, -58], foreK: 0.5, handL: h, handBend: 1 });
  return { view: 'front', turn: [72, 160, -8], box: [140, 20, 224, 189], hands: 'grip', keys: smooth([m([138, 112]), m([106, 98]), m([90, 60])]), trace: false, loop: 'pingpong', equip: [mat(146, 210)], follow: [{ ...db('wrist', 8), side: 'L' }] };
}
/** Charge qui fait le tour de la tête. */
const halo = follow => front(cyc(t => { const a = t * Math.PI * 2; const x = 24 * Math.sin(a); const y = 41 + 27 * Math.cos(a); return f({ hand: [166 + x, y], handL: [154 + x, y], handBend: 1 }); }, 60), { loop: 'cycle', trace: false, follow });
// ---- élastique et poulie ----
const Q = halfKneel({}, [150, 152], -90); const Qs = shoulderOf(Q.hip, -90);
const facePullK = () => side([[50, -16], [12, -12]].map(h => ({ ...Q, hand: pt(Qs, ...h), handBend: 1 })), { equip: [...col(262, 60), mat(92, 40)], follow: [cable([262, 60], 'wrist'), handle('wrist')] });
const facePullS = () => { const hip = [130, 150]; const sh = shoulderOf(hip, -92); const c = { foot: [168, A], footBend: -1, handBend: 1 }; return side([P(hip, -92, { ...c, hand: pt(sh, 53, -6) }), P(hip, -92, { ...c, hand: pt(sh, 12, -12) })], { equip: [...col(262, 80), pad([114, 158], [160, 158], 9), line([124, 163], [124, G], 3), line([150, 163], [150, G], 3)], follow: [cable([262, 80], 'wrist'), handle('wrist')] }); };
const rotation = (keys, follow, equip) => ({ ...externalRotation(), keys: keys.map(k => ({ ...externalRotation().keys[0], ...k })), equip, follow });
const FP_FRONT = [{ key: 'front', label: 'Vue de face', scene: { ...facePullFront(), noLegs: true, box: [90, 10, 140, 107], equip: [], elbows: [3, 26] } }]; // buste seul : coudes hauts et ouverts
const rearCable = () => front([f({ hand: [156, 58], flat: true }), f({ hand: [227, 60], flat: true })], { back: true, equip: [FL(100), line([64, -10], [64, G], 4), line([256, -10], [256, G], 4), pulley([64, 40], 6), pulley([256, 40], 6)], follow: [{ k: 'cable', from: [64, 40], at: 'wrist' }, handle('wrist')] });
// ---- sangles ----
const tb = (a1, h1, a2, h2, o1 = {}, o2 = {}) => side([back(a1, h1, o1), back(a2, h2, o2)], { follow: [TBF] });
const START = [-114, [43, -29]];
const splitFly = () => { const sh1 = to([104, 190], -60, 136); const sh2 = to([104, 190], -52, 136); return side([fwd(-60, [46, 24], { farHand: pt(sh1, 46, 24) }), fwd(-52, [14, -50], { farHand: pt(sh2, 4, 52) })], { follow: [TFF] }); };
function bradford() {
  const a = st({ hand: pt(SH, 13, -8) }); const o = st({ hand: pt(SH, 2, -36) }); const b = st({ hand: pt(SH, -12, -12) });
  return side(chain([[a, 0], [a, 0.15], [o, 0.6], [b, 0.6], [b, 0.15], [o, 0.6], [a, 0.6]]), { loop: 'cycle', follow: [plate('wrist', 12)] });
}
const pr = prone(-38);
// ---- geste d'attaque du volley (4.73) ----
/**
 * Bras levé à 90/90 (5.4, Gabin : « je comprends pas l'exercice en le voyant »). Vue principale de côté, du côté du bras qui travaille : le bras est levé
 * vers nous (raccourci, coude légèrement derrière l'épaule), l'avant-bras passe de l'horizontale vers l'accroche à la verticale autour du coude fixe.
 * 2e vue de dos (ou de face si l'accroche est derrière) : bras à l'horizontale sur le côté, accroche en face de la main.
 */
const ELB90 = pt(SH, -15, 5);
const turn90 = (inv, fn) => { const k = Array.from({ length: 9 }, (_, i) => fn(rad(-3 + 12 * (inv ? 8 - i : i)))); k.smooth = true; return k; };
const prof90 = inv => turn90(inv, a => st({ elbowAt: ELB90, hand: pt(ELB90, Math.cos(a) * 23, Math.cos(a) * 3 - Math.sin(a) * 25), farHand: pt(SH, 8, 50) }));
const wide90 = (inv, fy) => turn90(inv, a => { const y = Math.cos(a) * fy - Math.sin(a); return F(160, 112, { arm: [5, -90], foreK: Math.abs(y) < 0.12 ? -0.12 * Math.sign(y || -1) : -y, freeL: true, handL: [133, 116], handBend: 1 }); });
const rot9090 = (inv, note, equip, follow, equip2, from2) => S(side(prof90(inv), { label: 'Vue de côté', hands: 'grip', box: inv ? [40, 8, 176, 134] : [84, 8, 176, 134], equip, follow }), note, { alts: [{ key: inv ? 'front' : 'back', label: inv ? 'Vue de face' : 'Vue de dos', scene: front(wide90(inv, inv ? 0.5 : -0.3), { elbows: 28, back: !inv, hands: 'grip', box: [84, -14, 160, 122], equip: equip2, follow: follow.map(e => ({ ...e, side: R, ...(e.from ? { from: from2, under: true } : {}) })) }) }] });
/** Lancers à un bras : coude et main par rapport à l'épaule (bras écarté = raccourci), angles du bras libre, position du ballon (nulle = dans la main). */
const ARMS = { up: [[22, -14], [26, -39]], cock: [[-4, -7], [-10, -32]], back: [[-3, -9], [-26, -20]], high: [[10, -25], [18, -49]], hit: [[24, -13], [47, -24]], low: [[22, 16], [43, 31]], down: [[12, 25], [24, 48]], catch: [[22, 8], [46, 0]] };
const throwPose = (torso, arm, farArm, at = null) => { const sh = shoulderOf(HIP, torso); const [e, w] = ARMS[arm].map(q => pt(sh, ...q)); return P(HIP, torso, { foot: [130, A], farFoot: [171, A], footBend: -1, handBend: 1, hand: w, elbowAt: e, farArm, raw: true, barX: at ? at[0] - w[0] : 0, barY: at ? at[1] - w[1] : 0 }); };
const thrown = (keys, equip) => ({ keys: chain(keys.map(([pose, sec]) => [throwPose(...pose), sec])), trace: false, loop: 'cycle', equip, follow: [ball('bar', 8)] });
const spikeThrow = () => thrown([
  [[-88, 'up', [-40, -60]], 0], [[-98, 'cock', [-45, -55]], 0.5], [[-93, 'back', [-15, 20]], 0.2],
  [[-80, 'high', [60, 110]], 0.14], [[-73, 'hit', [80, 60], [218, 96]], 0.09], [[-67, 'low', [90, 60], [246, 188]], 0.16],
  [[-68, 'down', [80, 50], [283, 120]], 0.3], [[-82, 'catch', [40, 0], [238, 74]], 0.35], [[-86, 'catch', [20, -20]], 0.25], [[-88, 'up', [-40, -60]], 0.4],
], [wallAt(294)]);
const reverseThrow = () => thrown([
  [[-72, 'low', [75, 40]], 0], [[-84, 'high', [70, 30]], 0.28], [[-95, 'cock', [60, 20]], 0.14],
  [[-98, 'back', [60, 20], [64, 40]], 0.18], [[-97, 'back', [60, 20], [30, 34]], 0.4], [[-96, 'back', [60, 20]], 0.45],
  [[-90, 'cock', [65, 25]], 0.2], [[-80, 'high', [70, 30]], 0.35], [[-72, 'low', [75, 40]], 0.5], [[-72, 'low', [75, 40]], 0.25],
], []);

export const SHOULDERS = {
  x_antigravity_press: S(side([pr.mk({ hand: pt(pr.sh, 13, -2) }), pr.mk({ hand: pt(pr.sh, 48, -22) })], { equip: pr.equip, follow: [db('wrist', 8)] }), null),
  x_band_d2: S(front([f({ hand: [154, 109], ...oneL }), f({ hand: [202, 20], ...oneL })], { equip: [FL(100), ...post(84, 150)], follow: [band([84, 176], { side: R })] }), null),
  x_band_ext_rotation: S(rotation([{ hand: [166, 93], handL: undefined }, { hand: [205, 91], handL: undefined }], [band([160, 93])], []), 'Élastique tenu à deux mains, coudes collés au corps : écarte les mains.'),
  x_band_int_rotation: S(rotation([{ hand: [205, 91] }, { hand: [161, 93] }], [band([262, 93], { side: R })], post(262, 80)), 'Élastique accroché à hauteur de coude, du côté du bras qui travaille.'),
  x_band_ext_rotation_90: rot9090(false, 'Élastique accroché devant toi, à hauteur d’épaule. Le coude ne bouge pas.', post(232, 14), [band([232, 62])], [line([213, 2], [213, 110], 4)], [213, 16]),
  x_cable_ext_rotation_90: rot9090(false, 'Face à la machine, poulie à hauteur d’épaule, poignée simple. Commence très léger. Le coude ne bouge pas.', col(232, 62), [cable([232, 62], 'wrist'), handle('wrist')], [line([213, 2], [213, 110], 3), pulley([213, 16], 5), plates(220, 26, 12, 66, 2)], [213, 16]),
  x_band_int_rotation_90: rot9090(true, 'Élastique accroché derrière toi, à hauteur d’épaule. Le coude ne bouge pas.', post(56, 14), [band([56, 62])], [line([213, 2], [213, 110], 4)], [213, 16]),
  ply_x_spike_throw: S(spikeThrow(), 'Le geste de l’attaque, avec un ballon très léger lancé à pleine vitesse.'),
  ply_x_reverse_throw: S(reverseThrow(), 'Le geste inverse de l’attaque : il apprend à l’épaule à freiner le bras.'),
  x_band_face_pull: S(gear(facePull(), [band([262, 30])], { equip: post(262, 14) }), 'Élastique accroché en hauteur, devant toi.'),
  x_band_lateral_raise: S(gear(latF, [footBand()]), 'Élastique sous les pieds, une extrémité dans chaque main.'),
  x_band_ohp: S(press([footBand()]), 'Élastique sous les pieds, mains à hauteur d’épaules.'),
  x_barbell_front_raise: S(gear(frontRaise(), [plate('wrist', 11)]), 'Barre légère, mains à largeur d’épaules.'),
  x_kb_front_raise: S(gear(frontRaise(), [kb({ along: true })]), 'Une kettlebell tenue à deux mains.'),
  x_plate_front_raise: S(gear(frontRaise(), [plate('wrist', 13)]), 'Un disque tenu à deux mains, comme un volant.'),
  x_cable_front_raise: S(gear(frontRaise(), [cable([66, 188], 'wrist'), handle('wrist')], { equip: col(66, 188, -1) }), 'Dos à la poulie basse, câble entre les jambes ou à côté de toi.'),
  x_incline_front_raise: S(side([90, 46, 2].map(a => P([200, 140], 240, { foot: [240, A], footBend: -1, arm: [a, a] })), { equip: [pad([194, 152], [156, 86], 10), pad([194, 152], [228, 152], 10), line([200, 157], [200, G], 3), line([222, 157], [222, G], 3)], follow: [db('wrist', 8)] }), 'Assis sur un banc incliné : l’épaule part de plus loin, prends plus léger.'),
  x_barbell_rear_row: S(side([[3, 53, 0], [6, 18, 0.75]].map(([x, y, armFlat]) => P(BENT.hip, BENT.torso, { foot: BENT.foot, footBend: -1, hand: pt(shoulderOf(BENT.hip, BENT.torso), x, y), handBend: 1, armFlat })), { follow: [plate('wrist', 12)] }), 'Prise large, coudes ouverts : la barre monte vers le haut de la poitrine.'),
  x_chest_rear_row: S(side([pr.mk({ hand: pt(pr.sh, 2, 53) }), pr.mk({ hand: pt(pr.sh, 6, 20), armFlat: 0.75 })], { equip: pr.equip, follow: [db('wrist', 8)] }), 'Poitrine sur un banc incliné, coudes ouverts à hauteur des épaules.'),
  x_incline_rear_fly: S(side([pr.mk({ hand: pt(pr.sh, 2, 52) }), pr.mk({ hand: pt(pr.sh, 5, 0), armFlat: 1 })], { equip: pr.equip, follow: [db('wrist', 7)] }), 'Poitrine sur un banc incliné : les bras presque tendus s’ouvrent sur les côtés.'),
  x_lying_rear_raise: S({ ...rearFly({}), noLegs: true, box: [50, 40, 220, 165], keys: [F(160, 140, { bend: 1, arm: [86, 94], handL: [134, 152] }), F(160, 140, { bend: 1, arm: [2, 6], handL: [134, 152] })], equip: [pad([136, 154], [184, 154], 10), line([146, 160], [146, G], 3), line([174, 160], [174, G], 3)], follow: [{ ...db('wrist', 8), side: R }] }, 'À plat ventre sur un banc, un seul bras à la fois.'),
  x_seated_rear_fly: S({ ...rearFly({}), keys: [F(160, 150, seat({ bend: 0.85, arm: [84, 94] })), F(160, 150, seat({ bend: 0.85, arm: [2, 8] }))], equip: stoolF }, 'Assis au bord d’un banc, buste penché vers les cuisses.'),
  x_reverse_pec_single: S({ ...rearFly({ machine: true }), keys: rearFly({ machine: true }).keys.map(k => ({ ...k, handL: [136, 146] })), follow: [{ ...handle('wrist'), side: R }] }, 'Un seul bras à la fois, buste bien face au dossier.'),
  x_cable_rear_fly: S(rearCable(), 'Poulies à hauteur d’épaules, câbles croisés : chaque main tient la poulie d’en face.'),
  x_cable_rear_row: S(each(gear(facePull(), [cable([262, 70], 'wrist'), handle('wrist')], { equip: col(262, 70) }), (p, i) => farHip({ ...p, hand: pt(SH, ...(i ? [8, 2] : [53, 4])), armFlat: i ? 0.7 : 0 })), 'Un bras à la fois, coude levé à hauteur d’épaule : tire vers l’extérieur, pas vers la hanche.'),
  x_half_kneeling_face_pull: S(facePullK(), 'Un genou au sol, poulie un peu au-dessus de la tête.', { alts: FP_FRONT }),
  x_seated_face_pull: S(facePullS(), 'Assis face à la poulie, dos droit.', { alts: FP_FRONT }),
  x_behind_neck_press: S(press([plate('wrist', 12)], [-12, -14], [-2, -54]), 'La barre descend derrière la tête : seulement si tes épaules sont très souples et sans douleur.'),
  x_bradford_press: S(bradford(), null),
  x_cable_ohp: S(pressF([[34, 56], [12, 8]], [{ k: 'cable', from: [256, 186], at: 'wrist' }, handle('wrist')], { equip: [FL(100), line([64, -10], [64, G], 4), line([256, -10], [256, G], 4), pulley([64, 186], 6), pulley([256, 186], 6)] }), 'Debout entre deux poulies basses, une poignée dans chaque main.'),
  x_cable_upright_row: S(gear(uprightRow(), [cable([206, 190], 'wrist'), handle('wrist')], { equip: col(206, 190) }), 'Face à la poulie basse, barre ou corde. Coudes jamais plus hauts que les épaules.', { alts: [{ key: 'front', label: 'Vue de face', scene: { ...uprightRowFront({ cable: true }), elbows: 'frontal' } }] }),
  x_db_upright_row: S(raiseF([[[78, 104]], [[4, 122]]], [db('wrist', 8)]), 'Un haltère dans chaque main. Coudes jamais plus hauts que les épaules.'),
  x_db_upright_row_single: S(raiseF([[[78, 104], oneL], [[4, 122], oneL]], [{ ...db('wrist', 8), side: R }]), 'Un seul bras à la fois, l’autre main sur la hanche.'),
  x_cuban_press: S({ ...raiseF([[[80, 90]], [[4, 90]], [[4, -88]], [[-70, -88]]], [db('wrist', 7)]), keys: smooth([[80, 90], [4, 90], [4, -88], [-70, -88]].map(arm => f({ arm }))) }, null),
  x_halo_db: S(halo([{ ...db('wrist', 9), side: R, dx: -6 }]), 'Un haltère tenu à deux mains.'),
  x_halo_kb: S(halo([kb({ side: R, bx: -6, by: -9 })]), 'Une kettlebell tenue par l’anse, à l’envers (boule en haut).'),
  x_db_push_press: S(pushPress([db('wrist', 8)]), 'Un haltère dans chaque main.'),
  x_kb_push_press: S(pushPress([kb({ along: 'rack' })]), 'Une kettlebell dans chaque main, posée contre l’avant-bras.'),
  x_seated_lateral_raise: S(raiseF([[[80, 88], seat()], [[2, 9], seat()]], [db('wrist', 8)], seatedF), 'Assis : impossible de tricher avec les jambes.'),
  x_seated_full_lateral: S({ ...raiseF([[[80, 88], seat()], [[-68, -74], seat()]], [db('wrist', 7)], seatedF) }, 'Les bras montent jusqu’au-dessus de la tête, paumes tournées vers le haut à partir des épaules.'),
  x_db_ohp_stand: S(press([db('wrist', 8)]), 'Debout, abdos et fesses serrés pour ne pas cambrer.'),
  x_db_ohp_neutral: S(press([db('wrist', 8)], [15, -4]), 'Debout, haltères face à face (paumes vers les oreilles) : plus doux pour les épaules.'),
  x_db_ohp_single: S(each(press([db('wrist', 8)]), farHip), 'Un seul haltère : ne penche pas le buste de l’autre côté.'),
  x_db_ohp_alternate: S({ ...pressF([[34, 56], [34, 56]], [db('wrist', 8)]), keys: [f({ hand: [172, 8], handL: [126, 56], handBend: 1 }), f({ hand: [194, 56], handL: [148, 8], handBend: 1 })] }, 'Un bras monte pendant que l’autre redescend.'),
  x_kb_press_seated: S(gear(overheadPress({ tool: 'db' }), [kb({ along: 'rack' })]), 'Assis, une kettlebell dans chaque main, posée contre l’avant-bras.'),
  x_kb_press_two: S(press([kb({ along: 'rack' })]), 'Une kettlebell dans chaque main, posée contre l’avant-bras.'),
  x_kb_press_side: S(pressF([[34, 56, oneL], [36, 12, oneL]], [kb({ side: R, bx: 8, by: 8 })]), 'Un seul bras : la kettlebell part de l’épaule et monte légèrement sur le côté.'),
  x_barbell_ohp_seated: S(seatedBar(), 'Assis, dos contre le dossier, barre à hauteur du menton.'),
  x_smith_ohp_single: S(each(overheadPress({ tool: 'smith' }), farHip), 'Assis ou debout de côté sous la barre guidée, une seule main au milieu de la barre.'),
  x_z_press: S(zPress(), 'Assis au sol, jambes tendues devant toi : sans appui pour le dos, les abdos travaillent beaucoup.'),
  x_landmine_press: S(lmPress(false), 'Un bout de la barre calé au sol, l’autre tenu à deux mains devant la poitrine.'),
  x_landmine_press_single: S(lmPress(true), 'Un bout de la barre calé au sol, l’autre tenu d’une main devant l’épaule.'),
  x_lateral_to_front: S(lateralFront(), null),
  x_leaning_cable_lateral: S(lean([{ k: 'cable', from: [126, 186], at: 'wrist', side: R }, { ...handle('wrist'), side: R }], [pulley([126, 186], 6)]), 'Tiens le montant de la poulie et laisse-toi pencher : l’épaule travaille plus longtemps.'),
  x_leaning_db_lateral: S(lean([{ ...db('wrist', 8), side: R }], []), 'Tiens un montant solide et laisse-toi pencher, bras libre côté extérieur.'),
  x_lying_lateral: S(sideLying([90, 150, -28], [mat(150, 190)], [146, 20, 196, 190]), 'Allongé sur le côté, un haltère léger dans la main du dessus.'),
  x_incline_lateral_single: S(sideLying([50, 120, 0], [pad([180, 176], [256, 112], 10), line([222, 144], [212, G], 4), line([222, 144], [244, G], 4)], undefined), 'Allongé sur le côté contre un banc incliné, un haltère léger dans la main du dessus.'),
  x_side_plank_raise: S(sidePlankRaise(), 'En planche latérale, un haltère léger dans la main du dessus.'),
  x_pullover_front_raise: S(side(smooth([8, -88, -178].map(a => P([190, 191], 180, { foot: [226, A], footBend: -1, arm: [a, a] }))), { equip: [mat(60, 190)], follow: [db('wrist', 9)] }), null),
  x_overhead_hold: S(still(pressF([[16, 9], [16, 9.8]], [db('wrist', 8)])), null),
  x_pike_pushup: S(side([P([140, 122], 45, { foot: [96, 190], footBend: -1, toe: 60, hand: [206, 194], handBend: 1 }), P([147, 126], 50, { foot: [96, 190], footBend: -1, toe: 60, hand: [206, 194], handBend: 1 })], { trace: 'shoulder' }), null),
  x_trx_face_pull: S(tb(...START, -101, [13, -14], {}, { armFlat: 0.55 }), 'Face au point d’accroche : tire les poignées vers le visage, coudes hauts.'),
  x_trx_i: S(tb(...START, -99, [8, -52]), 'Bras tendus : lève-les droit au-dessus de la tête (forme de I).'),
  x_trx_y: S(tb(...START, -99, [6, -44], {}, { armFlat: 0.5 }), 'Bras tendus : lève-les en diagonale (forme de Y).'),
  x_trx_t: S(tb(...START, -99, [4, -2], {}, { armFlat: 1 }), 'Bras presque tendus : ouvre-les sur les côtés à hauteur d’épaules (forme de T).'),
  x_trx_w: S(tb(...START, -100, [6, -12], {}, { armFlat: 0.7 }), 'Coudes pliés à 90° : ouvre les bras et tourne les mains vers le haut (forme de W).'),
  x_trx_scarecrow: S(tb(-110, [28, -4], -103, [3, -28], { armFlat: 0.6 }, { armFlat: 0.6 }), 'Coudes hauts et fixes : seules les mains montent, comme un épouvantail.'),
  x_trx_split_fly: S(splitFly(), 'Dos au point d’accroche : un bras monte, l’autre descend, puis change.'),
  x_trx_inverted_press: S(gear(handstand({}), [trx([150, -80], { at: 'ankle' })], { equip: [] }), 'Pieds dans les sangles, tête en bas, mains au sol. Très difficile : maîtrise d’abord les pompes en équilibre contre un mur.'),
};
void rad; void plus; void lateralRaise; void plates; void hbar;
