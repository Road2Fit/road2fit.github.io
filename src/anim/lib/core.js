// Bibliothèque : abdominaux, obliques, gainage.
import { abWheel, crunch, hangingRaise, plankHold } from '../scenes-core';
import { farmersCarry } from '../scenes-oly';
import { plank, shoulderXFor } from '../scenes-pull';
import { cable, db, handle, line, mat, pad, plate, pt, pulley, rect, shoulderOf } from '../kit';
import { ANKLE_Y, F, FL, G, P, S, band, chain, chainF, cyc, dbH, each, front, gear, hipFor, kb, post, side, still, to, trx } from './base';
import { quad, quadFar } from './hips';

const A = ANKLE_Y;
const C = 160;
const LIE = [190, 191]; // hanche posée au sol, tête à gauche
const SHL = shoulderOf(LIE, 180);
const floor = [mat(84, 190)];

// ---- sur le dos ----
/** Dead bug : bras et jambe opposés s'éloignent, l'un après l'autre. */
function deadBug(follow = []) {
  const up = pt(SHL, 0, -53); const down = pt(SHL, -52, -5); const table = [232, 149]; const out = [271, 180];
  const mk = (h, fh, f, ff) => P(LIE, 180, { hand: h, farHand: fh, foot: f, farFoot: ff, handBend: 1, footBend: -1, farFootBend: -1, toe: -60, farToe: -60 });
  const n = mk(up, up, table, table);
  return side(chain([[n, 0], [mk(down, up, table, out), 1.1], [mk(down, up, table, out), 0.2], [n, 1], [mk(up, down, out, table), 1.1], [mk(up, down, out, table), 0.2], [n, 1]]), { loop: 'cycle', trace: false, hands: follow.length ? 'grip' : 'open', equip: floor, follow });
}
function bicycle() {
  const t = 207; const sh = shoulderOf(LIE, t); const IN = [212, 150]; const OUT = [268, 172];
  const mk = (f, ff) => P(LIE, t, { hand: pt(sh, -12, -8), handBend: 1, neck: 12, round: 14, foot: f, farFoot: ff, footBend: -1, farFootBend: -1, toe: -50, farToe: -50 });
  return side(chain([[mk(IN, OUT), 0], [mk(IN, OUT), 0.15], [mk(OUT, IN), 0.8], [mk(OUT, IN), 0.15], [mk(IN, OUT), 0.8]]), { loop: 'cycle', trace: false, hands: 'open', equip: floor });
}
const vUp = () => side([P(LIE, 180, { leg: [-3, -3], toe: -50, arm: [180, 180] }), P([190, 191], 236, { leg: [-56, -56], toe: -90, arm: [-46, -46], round: 8 })], { trace: 'ankle', hands: 'open', equip: floor });
const teaser = () => side([P([176, 191], 196, { leg: [-40, -40], toe: -36, arm: [-28, -28], neck: 10, round: 6 }), P([176, 191], 240, { leg: [-46, -46], toe: -42, arm: [-34, -34], round: 0 })], { trace: 'shoulder', hands: 'open', equip: floor });
/** Relevé de buste avec haltère(s) : a = main allongé, b = main assis (par rapport à l'épaule). */
function sitUp(follow, a, b, roller) {
  const mk = (t, h, o = {}) => P(LIE, t, { foot: [222, A], footBend: -1, hand: pt(shoulderOf(LIE, t), ...h), handBend: 1, ...o });
  return side([mk(180, a), mk(264, b)], { trace: 'shoulder', equip: [...floor, ...(roller ? [{ k: 'circle', c: [229, 182], r: 6, fill: '#7b8492', stroke: '#6b7280', w: 1 }, line([229, 182], [246, G], 3)] : [])], follow });
}
const declineSit = () => { const s = crunch({ decline: true }); const hip = [190, 110]; const mk = (t, round) => P(hip, t, { round, foot: [238, 126], footBend: -1, toe: -30, hand: pt(shoulderOf(hip, t), -10, -8), handBend: 1 }); return { ...s, keys: [mk(158, 0), mk(254, 6)] }; };
/** Russian twist : assis penché en arrière, les mains passent d'une hanche à l'autre. */
function russian(follow) {
  const hip = [146, 191]; const t = -122; const sh = shoulderOf(hip, t);
  const mk = (x, y, fx, fy) => P(hip, t, { foot: [196, 184], footBend: -1, toe: -20, hand: pt(sh, x, y), farHand: pt(sh, fx, fy), handBend: 1, farHandBend: 1, round: 4 });
  const near = mk(16, 46, 22, 44); const mid = mk(34, 24, 34, 24); const far = mk(46, 18, 44, 22);
  return side(chain([[near, 0], [near, 0.15], [mid, 0.45], [far, 0.35], [far, 0.15], [mid, 0.35], [near, 0.45]]), { loop: 'cycle', trace: false, hands: follow.length ? 'grip' : 'open', equip: [mat(120, 110)], follow });
}
const TOPY = 112;
const rotT = (th, x, y) => { const a = (th * Math.PI) / 180; return [C + x * Math.cos(a) - y * Math.sin(a), TOPY - 4 + x * Math.sin(a) + y * Math.cos(a)]; };
const twistTop = (legs, reach, follow, equip = []) => ({ view: 'top', box: [70, 24, 180, 135], legs, trace: 'wrist', loop: 'pingpong', hands: 'grip', keys: [38, 0, -38].map(th => ({ c: C, hipY: TOPY, twist: th, hand: rotT(th, 4, -reach), handL: rotT(th, -4, -reach), handBend: 1 })), equip, follow });

// ---- à quatre pattes, gainage ----
function birdDog() {
  const base = { leg: undefined, foot: [68, 192], farFoot: quadFar, farToe: 160, toe: 160 };
  const q0 = quad(base); const h0 = q0.hand; const s = shoulderOf(q0.hip, q0.torso);
  const mk = o => quad({ ...base, hand: h0, farHand: h0, farHandBend: 1, ...o });
  const arm = pt(s, 53, -6); const a = mk({ farHand: arm, foot: [28, 142], toe: 176 }); const b = mk({ hand: arm, farFoot: [28, 142], farToe: 176 });
  return side(chain([[mk({}), 0], [a, 0.9], [a, 0.5], [mk({}), 0.9], [b, 0.9], [b, 0.5], [mk({}), 0.9]]), { loop: 'cycle', trace: false, equip: [mat(50, 150)] });
}
/** Marche de l'ours : genoux décollés, main et pied opposés avancent ensemble (deux pas en avant, deux pas en arrière). */
function bearCrawl() {
  const D = 26; const X = 92;
  const mk = (b, nh, fh, nf, ff, l = {}) => P([X + b, 140], 5, { hand: [X + 55 + nh, 196 - (l.nh || 0)], farHand: [X + 55 + fh, 196 - (l.fh || 0)], foot: [X - 34 + nf, 190 - (l.nf || 0)], farFoot: [X - 34 + ff, 190 - (l.ff || 0)], handBend: 1, farHandBend: 1, footBend: -1, farFootBend: -1, toe: 62, farToe: 62 });
  const p0 = mk(0, D / 2, -D / 2, -D / 2, D / 2); const m1 = mk(D / 2, D / 2, D / 2, D / 2, D / 2, { fh: 14, nf: 9 }); const p1 = mk(D, D / 2, D * 1.5, D * 1.5, D / 2);
  const m2 = mk(D * 1.5, D * 1.5, D * 1.5, D * 1.5, D * 1.5, { nh: 14, ff: 9 }); const p2 = mk(D * 2, D * 2.5, D * 1.5, D * 1.5, D * 2.5);
  return side(chain([[p0, 0], [m1, 0.4], [p1, 0.4], [m2, 0.4], [p2, 0.4], [p2, 0.2], [m2, 0.4], [p1, 0.4], [m1, 0.4], [p0, 0.4], [p0, 0.2]], 120), { loop: 'cycle', trace: false, hands: 'flat' });
}
const EL = [196, 191];
/** Planche avant-bras qui avance et recule ; les coudes ne bougent pas. */
function saw(ankleY, amp, strap) {
  const mk = a => { const sh = to(EL, a, 28); const an = [sh[0] - Math.sqrt(134 * 134 - (sh[1] - ankleY) ** 2), ankleY]; return plank(an, sh, { hand: [EL[0] + 26, EL[1] + 1], elbowAt: EL, handBend: 1, toe: strap ? 80 : 75 }); };
  const s = side([mk(-90 + amp), mk(-90 - amp)], { trace: false, hands: 'flat' });
  if (strap) s.follow = [strap];
  return s;
}
const HP = [62, 158]; const HSH = [shoulderXFor(HP, 144), 144]; const HH = [HSH[0] + 1, 196];
const strapF = trx([64, -44], { at: 'ankle' }); const strapFF = trx([64, -44], { at: 'farAnkle' });
const high = (o = {}) => plank(HP, HSH, { hand: HH, handBend: 1, toe: 80, ...o });
const highPlank = () => still(side([high(), high({ round: 1 })], { hands: 'flat', follow: [strapF] }));
const tuckPose = (t, foot, o = {}) => P(hipFor(HSH, t), t, { hand: HH, handBend: 1, foot, footBend: -1, toe: 100, ...o });
const trxTuck = () => side([high({ leg: undefined, foot: HP }), tuckPose(6, [104, 158], { round: 14 })], { trace: 'ankle', hands: 'flat', follow: [strapF] });
const trxPike = () => { const sh = [HSH[0] - 4, 145]; const hip = hipFor(sh, 48); return side([high(), P(hip, 48, { hand: HH, handBend: 1, foot: [hip[0] - 66, hip[1] + 51], footBend: -1, toe: 96 })], { trace: 'hip', hands: 'flat', follow: [strapF] }); };
function trxClimber() {
  const IN = [112, 160]; const hip = high(); const mk = (f, ff) => P(hip.hip, hip.torso, { hand: HH, handBend: 1, foot: f, farFoot: ff, footBend: -1, farFootBend: -1, toe: 90, farToe: 90 });
  return side(chain([[mk(HP, IN), 0], [mk(IN, HP), 0.55], [mk(HP, IN), 0.55]]), { loop: 'cycle', trace: false, hands: 'flat', follow: [strapFF, strapF] });
}
function trxRollout() {
  const s = abWheel(); const K = [120, 192];
  const mk = (th, t, a) => { const hip = to(K, th, 42); const sh = shoulderOf(hip, t); return P(hip, t, { leg: [th + 180, 180], toe: 160, hand: to(sh, a, 53), handBend: 1 }); };
  return side([mk(-84, -74, 12), mk(-46, -40, -34)], { equip: s.equip, follow: [trx([262, -30])] });
}
const sideP = o => ({ c: C, hipY: 112, foot: [164, 194], arm: [18, -58], foreK: 0.5, handL: [90, 48], handBend: 1, ...o });
const trxSide = () => ({ ...plankHold({ side: true }), turn: [84, 160, -35], box: [146, 20, 224, 189], follow: [{ ...trx([172, -40]), at: 'ankle', side: 'R' }] });
const dbSide = () => ({ ...plankHold({ side: true }), hands: 'grip', keys: [sideP({ handL: [86, 58] }), sideP({ hipY: 112.8, handL: [86, 58] })], follow: [{ ...db('wrist', 9), side: 'L' }] });

// ---- en suspension, en appui ----
const barsEq = [pad([146, 114], [186, 114], 6), line([184, 114], [184, G], 4), line([150, 114], [150, G], 4)];
const onBars = (leg, o = {}) => P([146, 106], -84, { hand: [156, 110], handBend: 1, leg, toe: leg[1] - 50, ...o });
const dipKnee = () => side([onBars([92, 96]), onBars([-4, 92])], { trace: 'knee', hands: 'grip', equip: barsEq });
const dipLegs = () => side([onBars([92, 92]), onBars([-2, -2])], { trace: 'ankle', hands: 'grip', equip: barsEq, follow: [db('ankle', 9)] });

// ---- debout, de face ----
const dg = d => (d * Math.PI) / 180;
/** Point à `len` de l'épaule droite (s = 1) ou gauche (-1), direction RÉELLE (après inclinaison `L` du buste). */
const at = (s, L, ang, len, hy = 112, c = C) => { const a = dg(ang - L); return [c + s * 21 + Math.cos(a) * len, hy - 48 + Math.sin(a) * len]; };
const bend = (L1, L2, follow, o = {}) => front([L1, L2].map(L => F(C, 112, { lean: L, foot: [178, A], hand: at(1, L, 84, 53), handL: [C - 25, 104], handBend: 1 })), { leans: true, trace: false, follow, ...o });
/** Bûcheron de face : les deux mains ensemble. [x, y, twist, xg, yg, lean] */
const chop = (a, b, equip, follow) => front([a, b].map(([x, y, tw, xl, yl, l = 0]) => F(C, 112, { twist: tw, foot: [182, A], hand: [C + x, y], handL: [C + xl, yl], handBend: 1, freeL: true, flat: true, lean: l })), { hands: 'grip', equip: [FL(100), ...equip], follow });
const cR = y => [[line([256, -14], [256, G], 4), pulley([256, y], 6)], [{ k: 'handle', at: 'wrist', side: 'R' }, { ...cable([256, y], 'wrist'), side: 'R' }]];
const HORI = [[46, 72, 30, 34, 76], [-30, 74, -30, -44, 72]];
function windmill(follow) {
  const mk = (c, L, l) => F(c, 112, { lean: L, foot: [190, A], footL: [130, A], hand: at(1, L, -90, 53, 112, c), handL: at(-1, L, l, 53, 112, c), handBend: 1 });
  return front([mk(160, 0, 92), mk(170, -34, 94), mk(174, -62, 82)].reduce((k, p) => { k.push(p); k.smooth = true; return k; }, []), { leans: true, trace: false, follow: follow.map(e => ({ ...e, side: 'R' })) });
}
/** Banc à lombaires à 45°, sur le côté : le buste descend puis remonte. */
const romanSide = () => ({ view: 'front', turn: [48, 160, -14], hands: 'open', trace: false, loop: 'pingpong', leans: true, box: [124, 20, 200, 186], keys: [34, -8].map(L => F(C, 112, { lean: L, foot: [166, A], footL: [154, A], arm: [-24, -158] })), equip: [pad([226, 176], [252, 147], 11), line([238, 164], [222, G], 4), line([150, 197], [246, 197], 5), line([160, 182], [172, 198], 4)], follow: [] });

// ---- Turkish get-up ----
function getUp(follow) {
  const F1 = [226, A]; const o = { footBend: -1, farFootBend: -1, handBend: 1, farHandBend: 1, farToe: 0 };
  const mk = (hip, t, far, ff, x = {}) => { const sh = shoulderOf(hip, t); return P(hip, t, { ...o, hand: pt(sh, 0, -53), foot: F1, farHand: far, farFoot: ff, ...x }); };
  const lie = mk([186, 191], 180, [168, 194], [268, 188], { farToe: -70 }); const el = mk([186, 191], 214, [134, 194], [268, 188], { farToe: -70 }); const sit = mk([186, 191], 236, [138, 195], [268, 188], { farToe: -70 });
  const br = mk([190, 160], 212, [128, 178], [190, 192], { farToe: 40 }); const br2 = mk([188, 154], 208, [128, 176], [146, 192], { farToe: 160 });
  const hk = mk([184, 152], 268, [180, 146], [142, 192], { farToe: 160 }); const up = mk([224, 111], 270, [228, 106], [226, A], { farToe: 0 });
  const L = [[lie, 0], [lie, 0.3], [el, 0.8], [sit, 0.7], [br, 0.8], [br2, 0.5], [hk, 0.9], [hk, 0.2], [up, 1.1], [up, 0.5], [hk, 1.1], [br2, 0.9], [br, 0.5], [sit, 0.8], [el, 0.7], [lie, 0.8]];
  return side(chain(L, 160), { loop: 'cycle', trace: false, hands: 'grip', equip: [mat(96, 180)], follow });
}
const suitcase = follow => gear(farmersCarry(), follow);
const pallofB = () => front([[14, 74, -14, 74], [2, 66, -2, 66]].map(([x, y, xl, yl], i) => F(C, 112, { foot: [180, A], hand: [C + x * 0.4 + (i ? 2 : 0), y], handL: [C + xl * 0.4, yl], handBend: 1, freeL: true })), { follow: [band([256, 72], { side: 'R' })], equip: post(256, 40) });
const pallofT = () => ({ view: 'top', box: [70, 24, 180, 135], legs: 'standing', trace: 'wrist', loop: 'pingpong', hands: 'grip', keys: [16, 48].map(r => ({ c: C, hipY: TOPY, twist: 0, hand: [C + 3, TOPY - 4 - r], handL: [C - 3, TOPY - 4 - r], handBend: 1 })), equip: [], follow: [band([C + 84, TOPY - 16])] });
void pallofB;

export const CORE = {
  x_band_chop: S(chop(...HORI, post(256, 40), [band([256, 72], { side: 'R' })]), 'Élastique accroché à hauteur de poitrine, sur le côté : les bras restent tendus, c’est le buste qui tourne.', { alts: [{ key: 'top', label: 'Vue de dessus', scene: twistTop('standing', 46, [band([C + 84, 60])]) }] }),
  x_cable_chop_horizontal: S(chop(...HORI, ...cR(72)), 'Poulie à hauteur de poitrine, sur le côté : les bras restent tendus, c’est le buste qui tourne.', { alts: [{ key: 'top', label: 'Vue de dessus', scene: twistTop('standing', 46, [handle('wrist'), { k: 'cable', from: [C + 84, 60], at: 'wrist', dash: '2 3' }]) }] }),
  x_cable_chop_low: S(chop([32, 112, 30, 20, 114], [-26, 36, -30, -42, 32], ...cR(186)), 'Poulie basse : monte en diagonale, de la hanche vers l’épaule opposée.'),
  x_trx_rotation: S(front(chainF([[F(C, 112, { lean: -12, twist: 20, foot: [172, A], hand: [C + 28, 52], handL: [C + 16, 54], handBend: 1, freeL: true, flat: true }), 0], [F(C, 112, { lean: -2, twist: -30, foot: [172, A], hand: [C - 30, 60], handL: [C - 44, 62], handBend: 1, freeL: true, flat: true }), 1], [F(C, 112, { lean: -2, twist: -30, foot: [172, A], hand: [C - 30, 60], handL: [C - 44, 62], handBend: 1, freeL: true, flat: true }), 0.2], [F(C, 112, { lean: -12, twist: 20, foot: [172, A], hand: [C + 28, 52], handL: [C + 16, 54], handBend: 1, freeL: true, flat: true }), 1.2]]), { loop: 'cycle', leans: true, trace: false, follow: [trx([262, -40], { fix: true, side: 'R' })] }), null),
  x_bear_crawl: S(bearCrawl(), null),
  x_bicycle_crunch: S(bicycle(), null),
  x_bird_dog: S(birdDog(), null),
  x_dead_bug: S(deadBug(), null),
  x_dead_bug_db: S(deadBug([db('farWrist', 7), db('wrist', 7)]), 'Un haltère léger dans chaque main, bras à la verticale au départ.'),
  x_body_saw: S(saw(190, 22), null),
  x_trx_body_saw: S(saw(168, 30, trx([64, -44], { at: 'ankle' })), 'Pieds dans les sangles, avant-bras au sol : le corps recule puis avance d’un bloc.'),
  x_russian_twist: S(russian([]), null, { alts: [{ key: 'top', label: 'Vue de dessus', scene: twistTop('seated', 34, []) }] }),
  x_russian_twist_db: S(russian([dbH({ h: 0, r: 8 })]), 'Un haltère ou un disque tenu à deux mains.', { alts: [{ key: 'top', label: 'Vue de dessus', scene: twistTop('seated', 34, [dbH({ h: 0, r: 7 })]) }] }),
  x_side_bend_db: S(bend(16, -14, [{ ...db('wrist', 9), side: 'R' }]), null),
  x_side_bend_cable: S(bend(14, -14, [{ ...cable([256, 188], 'wrist'), side: 'R' }, { ...handle('wrist'), side: 'R' }], { equip: [FL(90), line([256, -14], [256, G], 4), pulley([256, 188], 6)] }), 'De profil à la poulie basse, la poignée du côté de la machine.'),
  x_side_bend_roman: S(romanSide(), 'Sur le banc à lombaires, de côté, la hanche contre le coussin.'),
  x_decline_situp: S(declineSit(), 'Banc décliné, pieds calés : monte jusqu’à être assis.'),
  x_decline_crunch_db: S(gear(crunch({ decline: true }), [db('wrist', 9)]), 'Banc décliné, un haltère tenu derrière la tête : coudes ouverts, on ne tire pas sur le cou.'),
  x_situp_db: S(sitUp([db('wrist', 9)], [18, -17], [17, 18]), 'Un haltère serré contre la poitrine.'),
  x_situp_press: S(sitUp([db('wrist', 8)], [6, -30], [2, -53], true), 'Pieds calés, un haltère dans chaque main : pousse au plafond en te relevant.'),
  x_v_up: S(vUp(), null),
  x_teaser: S(teaser(), null),
  x_dip_knee_raise: S(dipKnee(), 'En appui bras tendus sur les barres parallèles.'),
  x_dip_leg_raise_db: S(dipLegs(), 'En appui sur les barres parallèles, un haltère entre les pieds, jambes tendues.'),
  x_hanging_knee_raise: S(hangingRaise({ mode: 'knees' }), 'Suspendu à la barre, genoux pliés : plus facile que les jambes tendues.'),
  x_hand_plank: S(still(side([0, 1].map(d => plank([70, 190], [shoulderXFor([70, 190], 143 + d), 143 + d], { hand: [shoulderXFor([70, 190], 143) + 1, 196], handBend: 1 })), { hands: 'flat' })), 'Bras tendus, mains sous les épaules.'),
  x_rkc_plank: S(plankHold({}), 'Coudes un peu plus en avant et rapprochés ; serre les fessiers, les cuisses et les poings aussi fort que possible. 10 à 20 secondes suffisent.'),
  x_side_plank_db: S(dbSide(), 'Un haltère tenu bras tendu vers le plafond.'),
  x_trx_plank: S(highPlank(), 'Pieds dans les sangles, bras tendus.'),
  x_trx_side_plank: S(trxSide(), 'Pieds dans les sangles, en appui sur un avant-bras.'),
  x_trx_knee_tuck: S(trxTuck(), null),
  x_trx_pike: S(trxPike(), null),
  x_trx_mountain: S(trxClimber(), 'Un pied dans chaque sangle, mains au sol.'),
  x_trx_rollout: S(trxRollout(), 'À genoux, mains dans les sangles : même geste que la roue abdominale.'),
  x_carry_suitcase_db: S(suitcase([db('wrist', 10)]), 'Une SEULE charge, d’un côté : tout l’effort est de rester droit.'),
  x_carry_suitcase_kb: S(suitcase([kb()]), 'Une SEULE kettlebell, d’un côté : tout l’effort est de rester droit.'),
  x_windmill_db: S(windmill([db('wrist', 8)]), 'Un haltère tenu bras tendu au-dessus de la tête.'),
  x_windmill_kb: S(windmill([kb({ along: 'rack' })]), 'Une kettlebell posée contre l’avant-bras, bras tendu.'),
  x_getup_kb: S(getUp([kb({ along: 'rack' })]), 'Apprends-le d’abord sans charge, une chaussure posée sur le poing.'),
  x_getup_db: S(getUp([db('wrist', 8)]), 'Apprends-le d’abord sans charge, une chaussure posée sur le poing.'),
  x_band_pallof: S(chop([12, 74, 0, 4, 76], [6, 64, 0, -2, 65], post(256, 40), [band([256, 72], { side: 'R' })]), 'Élastique accroché à hauteur de poitrine, sur le côté.', { alts: [{ key: 'top', label: 'Vue de dessus', scene: pallofT() }] }),
};
void each; void plate; void rect; void cyc;
