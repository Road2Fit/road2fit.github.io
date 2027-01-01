// Bibliothèque : pectoraux et triceps.
import { benchPress, fly, machinePress, pullover, pushUp } from '../scenes-push';
import { plank, shoulderXFor } from '../scenes-pull';
import { overheadExtension, kickback, pushdown, skullCrusher } from '../scenes-arms';
import { cablePressTop } from '../scenes-alt';
import { ball, cable, db, flatBench, handle, inclineBench, line, mat, pad, plate, plates, pt, pulley, rect, shoulderOf, wood } from '../kit';
import { ANKLE_Y, B, F, FL, FOOT, G, HIP, P, S, TBF, TFF, back, band, benchAt, benchSeat, chain, col, each, front, fwd, gear, hbar, highBar, kb, kneelUp, move, plus, side, smooth, still, swiss, to, trx, wallAt } from './base';

const A = ANKLE_Y;
const SH = shoulderOf(HIP, -90);
const st = (hand, o = {}) => P(HIP, -90, { foot: FOOT, footBend: -1, hand, handBend: 1, ...o });
const farRest = p => ({ ...p, farHand: pt(shoulderOf(p.hip, p.torso), 8, 50) });

// ---- couché au sol ----
const floorPress = (follow, o = {}) => {
  const mk = h => P([190, 191], 180, { foot: [226, A], footBend: -1, hand: [138 + h[0], 191 + h[1]], handBend: 1 });
  return side([mk([10, -29]), mk([3, -53])], { follow, ...o });
};
// ---- couché, vue depuis les pieds : largeur et orientation de la prise ----
const lie = (keys, follow, o = {}) => ({ view: 'front', noLegs: true, noHead: true, box: [50, 50, 220, 160], trace: 'wrist', loop: 'pingpong', keys: keys.map(([x, y, l]) => F(160, 149, { bend: 1, hand: [160 + x, y], ...(l ? { handL: l } : {}), handBend: 1 })), equip: [pad([138, 152], [182, 152], 10), line([146, 158], [146, G], 3), line([174, 158], [174, G], 3)], follow, ...o });

// ---- pompes vues depuis la tête ----
const pf = (keys, o = {}) => ({ view: 'front', noLegs: true, trace: 'shoulder', loop: 'pingpong', keys, equip: [FL(170)], follow: [], ...o });
const pushF = (g, up = 0) => pf([151, 181].map(h => F(160, h - up, { bend: 1, hand: [160 + g, 196 - up], handBend: -1 })), up ? { equip: [pad([92, 201 - up], [228, 201 - up], 10), line([104, 206 - up], [104, G], 4), line([216, 206 - up], [216, G], 4)] } : {});
const inclinePush = (g, extra = {}) => { const s = pushUp({ handsUp: 40 }); return { ...s, ...extra, keys: s.keys.map(p => ({ ...p, armFlat: g > 40 ? 0.7 : 0 })) }; };
const kneePush = () => {
  const K = [84, 192]; const mk = shY => { const L = 94; const x = K[0] + Math.sqrt(L * L - (shY - K[1]) ** 2); const a = (Math.atan2(shY - K[1], x - K[0]) * 180) / Math.PI; const hip = to(K, a, 42); return P(hip, a, { leg: [a + 180, 205], toe: 200, hand: [K[0] + 80, 196], handBend: 1 }); };
  return side([mk(142), mk(174)], { trace: 'shoulder', equip: [mat(56, 150)] });
};
const deficit = () => { const s = pushUp({}); const x = s.keys[0].hand[0]; const an = [70, 190]; const mk = y => plank(an, [shoulderXFor(an, y), y], { hand: [x, 184], handBend: 1 }); return { ...s, keys: [mk(132), mk(174)], equip: [rect(x - 11, 190, 22, 10, '#64748b', 3)] }; };
const pushPlus = () => { const s = pushUp({}); const up = s.keys[0]; const x = up.hand[0]; const an = [70, 190]; return { ...s, keys: smooth([s.keys[1], plank(an, [shoulderXFor(an, 147), 147], { hand: [x, 196], handBend: 1 }), { ...plank(an, [shoulderXFor(an, 141.5), 141.5], { hand: [x, 196], handBend: 1 }), round: 10 }]) }; };
const ballPush = () => { const s = pushUp({ feetUp: 48 }); return { ...s, equip: [swiss([64, 174], 26)] }; };
const trxAn = x => trx([x, -34], { at: 'ankle' });
const trxPush = (extra = []) => ({ ...pushUp({ feetUp: 34 }), equip: [], follow: [trxAn(66), ...extra] });
function atomic() {
  const s = trxPush(); const [up, down] = s.keys; const x = up.hand[0];
  const tuck = P([x - 42, 124], 12, { foot: [98, 160], footBend: -1, toe: 100, hand: [x, 196], handBend: 1 });
  return { ...s, keys: chain([[up, 0], [down, 0.8], [up, 0.7], [tuck, 0.8], [tuck, 0.2], [up, 0.8]]), loop: 'cycle' };
}
function depthPush() {
  const s = pushUp({ feetUp: 30 }); const [up, down] = s.keys; const x = up.hand[0]; const box = 12; const hi = p => ({ ...move(p, 0, -box), foot: p.foot, leg: undefined });
  void hi;
  const an = [70, 160]; const on = plank(an, [shoulderXFor(an, 132), 132], { hand: [x, 196 - box], handBend: 1 }); const air = plank(an, [shoulderXFor(an, 122), 122], { hand: [x, 168], handBend: 1 });
  return { ...s, keys: chain([[on, 0], [on, 0.4], [air, 0.3], [down, 0.32], [air, 0.35], [on, 0.3]]), loop: 'cycle', equip: [...s.equip, wood(x - 40, G - box, 26, box), wood(x + 14, G - box, 26, box)] };
}
function kbPlyo() {
  const k = d => F(160 + 16 * d, 176, { bend: 1, hand: [160 + (d > 0 ? 58 : 6), d > 0 ? 196 : 178], handL: [160 - (d > 0 ? 6 : 58), d > 0 ? 178 : 196], handBend: -1 });
  const air = F(160, 146, { bend: 1, hand: [190, 178], handL: [130, 178], handBend: -1 });
  return pf(smooth([k(1), air, k(-1)]), { equip: [{ k: 'circle', c: [160, 190], r: 10, fill: '#475569', stroke: '#94a3b8', w: 2 }, line([153, 178], [167, 178], 4), line([153, 178], [154, 184], 3), line([167, 178], [166, 184], 3)] });
}
// ---- poulies : debout ou assis, dos aux poulies ----
const stag = (hand, o = {}) => P([150, 116], -82, { foot: [178, A], farFoot: [116, 192], footBend: -1, hand, handBend: 1, ...o });
const SG = shoulderOf([150, 116], -82);
const cabStand = (from, a, b, o = {}) => side([stag(pt(SG, ...a), o.p0), stag(pt(SG, ...b), o.p1)], { equip: col(from[0], from[1], -1), follow: [cable(from, 'wrist'), handle('wrist')] });
function cabSeat(from, a, b, t = -96, o = {}) {
  const hip = [170, 146]; const sh = shoulderOf(hip, t); const c = { foot: [206, A], footBend: -1, handBend: 1 };
  return side([P(hip, t, { ...c, hand: pt(sh, ...a) }), P(hip, t, { ...c, hand: pt(sh, ...b) })], { equip: [...col(from[0], from[1], -1), ...benchSeat(hip, 180 + t)], follow: [cable(from, 'wrist'), handle('wrist')], ...o });
}
const cabFront = (keys, from, o = {}) => front(keys.map(([x, y, e]) => F(160, o.hy || 112, { hand: [160 + x, y], handBend: 1, ...(o.hy ? { knee: [182, o.hy] } : { foot: [174, A] }), ...e })), { equip: [...(o.hy ? stoolF2 : [FL(100)]), line([64, -10], [64, G], 4), line([256, -10], [256, G], 4), pulley([64, from], 6), pulley([256, from], 6)], follow: [{ k: 'cable', from: [256, from], at: 'wrist', ...(o.R ? { side: 'R' } : {}) }, { ...handle('wrist'), ...(o.R ? { side: 'R' } : {}) }] });
const stoolF2 = [pad([130, 158], [190, 158], 10), line([140, 164], [140, G], 3), line([180, 164], [180, G], 3)];
// ---- sangles ----
const trxPressK = (o0 = {}, o1 = {}) => side([fwd(-60, [46, 24], o0), fwd(-50, [20, 8], o1)], { follow: [TFF] });
const single = p => ({ ...p, farHand: pt(shoulderOf(p.hip, p.torso), 14, 24) });

export const CHEST = {
  x_floor_press_barbell: S(floorPress([plate('wrist', 14)]), 'Allongé au sol, genoux pliés : les bras touchent le sol en bas, marque un petit arrêt.'),
  x_floor_press_db: S(floorPress([db('wrist', 9)]), 'Allongé au sol, un haltère dans chaque main : les bras touchent le sol en bas.'),
  x_floor_press_kb: S(floorPress([kb({ along: 'rack' })]), 'Allongé au sol, une kettlebell dans chaque main, posée contre l’avant-bras.'),
  x_bench_high_incline: S(benchPress({ ang: 50 }), 'Dossier à 45-60° : plus il est redressé, plus les épaules travaillent.'),
  x_bench_high_incline_neutral: S(benchPress({ tool: 'db', ang: 50 }), 'Dossier à 45-60°, haltères face à face (prise neutre), coudes près du corps.'),
  x_bench_wide: S(lie([[48, 124], [44, 90]], [hbar({ ext: 10 })]), 'Mains nettement plus écartées que les épaules : descends moins bas si l’épaule tire.'),
  x_bench_reverse: S(lie([[27, 124], [26, 86]], [hbar({ ext: 18 })]), 'Paumes vers toi, mains à largeur d’épaules. Fais-toi aider pour décrocher la barre : la prise est moins sûre.'),
  x_bench_neutral_db: S(benchPress({ tool: 'db' }), 'Haltères face à face (paumes l’une vers l’autre), coudes près du corps : plus doux pour les épaules.'),
  x_bench_single_db: S(each(benchPress({ tool: 'db' }), p => ({ ...p, farHand: [168, 124] })), 'Un seul haltère : serre les abdos pour ne pas basculer. L’autre main sur le ventre.'),
  x_bench_kb: S(gear(benchPress({ tool: 'db' }), [kb({ along: 'rack' })]), 'Une kettlebell dans chaque main, posée contre l’avant-bras, poignets droits.'),
  x_bench_kb_incline: S(gear(benchPress({ tool: 'db', ang: 30 }), [kb({ along: 'rack' })]), 'Dossier à 30°, une kettlebell dans chaque main, posée contre l’avant-bras.'),
  x_bench_db_decline: S(benchPress({ tool: 'db', ang: -15 }), 'Banc décliné, pieds bien calés ; fais-toi passer les haltères.'),
  x_bench_smith_decline: S(benchPress({ tool: 'smith', ang: -15 }), 'Banc décliné sous la barre guidée, pieds bien calés.'),
  x_fly_db_decline: S({ ...fly({}), ...declineOf(fly({})) }, 'Banc décliné, pieds bien calés.'),
  x_push_deficit: S(deficit(), 'Mains sur deux poignées ou deux gros haltères : la poitrine descend plus bas que les mains.'),
  x_push_knee: S(kneePush(), 'Genoux au sol, corps aligné des genoux à la tête : la bonne étape avant les pompes classiques.'),
  x_push_wide: S(pushF(46), 'Mains nettement plus larges que les épaules.'),
  x_push_incline_close: S(inclinePush(0), 'Mains rapprochées sur un banc ou une caisse, coudes le long du corps.'),
  x_push_incline_wide: S(pushF(46, 40), 'Mains sur un banc, nettement plus larges que les épaules.'),
  x_push_incline_reverse: S(inclinePush(0), 'Mains sur un banc ou une barre, doigts tournés vers les pieds, coudes serrés.'),
  x_push_db_close: S({ ...pushF(9), equip: [FL(170), { k: 'rect', x: 146, y: 182, w: 28, h: 18, c: '#475569', r: 4 }], keys: pushF(9).keys.map(p => ({ ...p, hipY: p.hipY - 14, hand: [167, 182] })) }, 'Les deux mains sur un gros haltère posé debout, coudes le long du corps.'),
  x_push_plus: S(pushPlus(), 'En haut, bras tendus, pousse encore le sol : les omoplates s’écartent et le haut du dos s’arrondit un peu.'),
  x_push_swiss: S(ballPush(), 'Tibias ou pieds sur un gros ballon : serre les fesses pour ne pas creuser le dos.'),
  x_trx_push: S(trxPush(), 'Pieds dans les sangles, à mi-hauteur de tibia, mains au sol.'),
  x_trx_atomic: S(atomic(), 'Pieds dans les sangles : une pompe, puis les genoux vers la poitrine.'),
  ply_x_push_depth: S(depthPush(), 'Mains sur deux petites marches : laisse-toi tomber entre elles, puis repousse aussitôt pour y revenir. Pour habitués seulement.'),
  ply_x_push_kb: S(kbPlyo(), 'Une main sur une kettlebell : pousse assez fort pour décoller et changer de côté.'),
  ply_x_ball_overhead: S(null, 'Face à un mur solide, à 2 ou 3 m, un pied devant l’autre.'),
  // poulies
  x_cable_press_stand: S(cabStand([64, 66], [16, 6], [54, 4]), 'Dos aux poulies réglées à hauteur de poitrine, un pied devant, un pied derrière.', { alts: [{ key: 'top', label: 'Vue de dessus', scene: cablePressTop() }] }),
  x_cable_press_single: S(each(cabStand([64, 66], [16, 6], [54, 4]), farRest), 'Une seule poignée : le buste ne tourne pas pendant la poussée.', { alts: [{ key: 'top', label: 'Vue de dessus', scene: cablePressTop({ single: true }) }] }),
  x_chest_press_stand: S(standPress(), 'Debout, dos à la machine, poignées à hauteur du milieu de la poitrine. Un pied devant, un pied derrière pour être stable.'),
  x_cable_press_seated: S(cabSeat([64, 96], [16, 4], [54, 2]), 'Banc à dossier droit entre les poulies, réglées à hauteur de poitrine.', { alts: [{ key: 'top', label: 'Vue de dessus', scene: cablePressTop({ seated: true }) }] }),
  x_cable_press_incline: S(cabSeat([64, 176], [14, 0], [36, -40], -112), 'Dossier incliné, poulies basses : pousse vers le haut et l’avant.'),
  x_cable_press_decline: S(cabSeat([64, 20], [16, 10], [42, 34]), 'Poulies hautes : pousse vers le bas et l’avant.'),
  x_cable_fly_mid: S(cabFront([[66, 66], [50, 66, { flat: true }], [8, 68, { flat: true }]].map(k => [k[0], k[1], { flat: true }]), 66), 'Poulies à hauteur de poitrine : les mains se rejoignent devant toi.'),
  x_cable_fly_low: S(cabFront([[56, 106], [10, 58]], 184), 'Poulies basses : les mains montent et se rejoignent à hauteur de poitrine ou des yeux.'),
  x_cable_fly_single: S(cabFront([[66, 62, { flat: true, handL: [134, 104] }], [4, 72, { flat: true, handL: [134, 104] }]], 66, { R: true }), 'Une seule poignée : la main vient devant le milieu de la poitrine, le buste reste de face.'),
  x_cable_fly_bench: S(cabFront([[68, 100, { flat: true }], [8, 104, { flat: true }]], 98, { hy: 150 }), 'Assis entre les poulies, réglées à hauteur de poitrine.'),
  // machines
  x_lever_incline_single: S(each(machinePress({ hammer: true, incline: true }), farRest), 'Un seul bras à la fois, dos bien collé au dossier.'),
  x_lever_lying_press: S({ ...lie([[36, 118], [28, 81]], [{ k: 'lever', pivot: [236, 40], at: 'wrist', w: 7 }, handle('wrist')]), equip: [pad([138, 152], [182, 152], 10), line([146, 158], [146, G], 3), line([174, 158], [174, G], 3), line([236, 40], [236, G], 5), line([84, 40], [84, G], 5), { k: 'circle', c: [246, 66], r: 12, fill: '#475569', stroke: '#94a3b8', w: 2 }, { k: 'circle', c: [74, 66], r: 12, fill: '#475569', stroke: '#94a3b8', w: 2 }] }, null),
  // sangles
  x_trx_chest_press: S(trxPressK(), 'Dos au point d’accroche, corps penché en avant : plus tes pieds sont en arrière, plus c’est dur.'),
  x_trx_chest_press_single: S(each(trxPressK(), single), 'Une seule poignée, pieds écartés pour ne pas tourner.'),
  x_trx_chest_press_leg: S(trxPressK({ farFoot: [70, 160], farToe: 70 }, { farFoot: [74, 158], farToe: 70 }), 'Un pied décollé du sol pendant toute la série.'),
  x_trx_fly: S(side([fwd(-60, [48, 20]), fwd(-50, [12, 2], { armFlat: 0.9 })], { follow: [TFF] }), 'Dos au point d’accroche, coudes presque tendus : les bras s’ouvrent sur les côtés puis se referment.'),
  x_trx_clock_press: S(side([fwd(-60, [46, 24], { farHand: pt(to([104, 190], -60, 136), 46, 24) }), fwd(-50, [20, 8], { farHand: pt(to([104, 190], -50, 136), 48, -14) })], { follow: [TFF] }), 'Un bras plie, l’autre reste tendu sur le côté : change de côté à chaque répétition.'),
};
/** Presse à pectoraux debout : deux bras de machine articulés en haut, disques sur les côtés. */
function standPress() {
  const hip = [146, 112]; const sh = shoulderOf(hip, -84); const px = sh[0] + 35.5; // axe à égale distance du départ et de l'arrivée : le bras de la machine garde sa longueur
  const mk = h => P(hip, -84, { foot: [172, A], farFoot: [118, 190], footBend: -1, hand: pt(sh, ...h), handBend: 1 });
  return side([mk([17, 6]), mk([54, 4])], {
    equip: [line([98, -10], [98, G], 5), line([98, -6], [px, -6], 5), rect(76, G - 6, 70, 6, '#334155', 2), { k: 'circle', c: [98, 40], r: 14, fill: '#475569', stroke: '#94a3b8', w: 2 }],
    follow: [{ k: 'lever', pivot: [px, -6], at: 'wrist', w: 7 }, handle('wrist')],
  });
}
/** Banc décliné repris du développé. */
function declineOf(s) {
  const b = benchPress({ tool: 'db', ang: -15 }); const sh = shoulderOf(b.keys[0].hip, 165);
  return { equip: b.equip, keys: s.keys.map((p, i) => ({ ...p, hip: b.keys[0].hip, torso: 165, foot: b.keys[0].foot, hand: i ? pt(sh, 0, -52) : pt(sh, -10, -13) })) };
}

// ---------------- Triceps ----------------
const sitHip = [170, 144]; const sitSh = shoulderOf(sitHip, -92);
const sit = arm => P(sitHip, -92, { foot: [206, A], footBend: -1, arm });
const farHip = p => ({ ...p, farHand: pt(shoulderOf(p.hip, p.torso), 10, 46) });
const lean = (arm, o = {}) => P([140, 116], -58, { foot: [166, A], farFoot: [108, 192], footBend: -1, arm, ...o });
const trxTri = (kn) => {
  if (kn) { const K = [130, 192]; const mk = (a, arm) => { const hip = to(K, a, 42); return P(hip, a, { leg: [a + 180, 180], toe: 160, arm }); }; return side([mk(-70, [2, 6]), mk(-54, [-14, -140])], { equip: [mat(80, 100)], follow: [trx([40, -20])] }); }
  const mk = (a, arm) => { const p = fwd(a, [0, 0], { hand: undefined, arm }); return p; };
  return side([mk(-62, [-6, -2]), mk(-52, [-20, -140])], { follow: [TFF] });
};
export const TRICEPS = {
  x_band_kickback: S(gear({ ...kickback(), equip: [], farHand: undefined }, [band([232, 186])], { equip: [] }), 'Élastique accroché en bas devant toi, buste penché, coude haut et fixe.'),
  x_cable_kickback_tri: S(gear({ ...kickback(), equip: col(256, 176) }, [cable([256, 176], 'wrist'), handle('wrist')]), 'Poulie basse devant toi, buste penché, coude haut et fixe.'),
  x_cable_oh_bar: S(gear(overheadExtension({ tool: 'cable' }), [cable([70, 188], 'wrist'), { k: 'plate', at: 'wrist', r: 3 }]), 'Dos à la poulie, barre droite tenue au-dessus de la tête, coudes hauts.'),
  x_cable_oh_rope_high: S(side([lean([-30, -170]), lean([-30, -24])], { equip: col(70, 10, -1), follow: [cable([70, 10], 'wrist'), handle('wrist')] }), 'Dos à la poulie haute, buste penché en avant, un pied devant : tends les bras vers l’avant.'),
  x_cable_oh_single: S(each(overheadExtension({ tool: 'cable' }), farHip), 'Une seule poignée, un bras puis l’autre.'),
  x_pushdown_single: S(each(pushdown({}), farHip), 'Une seule main, coude collé au corps.'),
  x_pushdown_reverse: S(pushdown({ rope: false }), 'Barre droite, paumes vers le haut, poignets fermes : prends plus léger.'),
  x_cable_cross_ext: S(front([[8, 44, 66], [0, 1, 1]].slice(0, 1).concat([[0]]).map((_, i) => F(160, 112, { foot: [174, A], arm: i ? [62, 66] : [62, 190], handBend: 1 })), { equip: [FL(100), line([64, -10], [64, G], 4), line([256, -10], [256, G], 4), pulley([64, 30], 6), pulley([256, 30], 6)], follow: [{ k: 'cable', from: [64, 30], at: 'wrist' }, handle('wrist')] }), 'Câbles croisés : chaque main tient la poulie d’en face, bras légèrement écartés du corps, coudes fixes.'),
  x_skull_db: S(gear(skullCrusher(), [db('wrist', 8)]), 'Un haltère dans chaque main, paumes face à face.'),
  x_skull_db_decline: S({ ...skullCrusher(), equip: benchPress({ ang: -15 }).equip.slice(0, 5), keys: [[-84, -90], [-84, 150]].map(arm => P([192, 135], 165, { neck: 14, foot: [236, 180], footBend: -1, arm })), follow: [db('wrist', 8)] }, 'Banc décliné, pieds bien calés, un haltère dans chaque main.'),
  x_oh_ext_seated: S(side([sit([-86, 118]), sit([-90, -90])], { equip: benchSeat(sitHip, 90, 40), follow: [db('wrist', 10)] }), 'Assis, un haltère tenu à deux mains derrière la tête.'),
  x_oh_ext_single: S(side([sit([-86, 118]), sit([-90, -90])].map(p => ({ ...p, farHand: pt(sitSh, 26, 44) })), { equip: benchSeat(sitHip, 0), follow: [db('wrist', 8)] }), 'Un haltère dans une main, l’autre main posée sur la cuisse.'),
  x_jm_press: S(side([P([192, 139], 180, { neck: 14, foot: [226, A], footBend: -1, arm: [-80, -86] }), P([192, 139], 180, { neck: 14, foot: [226, A], footBend: -1, arm: [-42, 196] })], { equip: flatBench(84, 214), follow: [plate('wrist', 12)] }), 'Barre prise serrée : elle descend vers le haut de la poitrine ou le cou, coudes pointés vers l’avant.'),
  x_tate_press: S(lie([[5, 116], [28, 80]], [db('wrist', 8)]).keys && { ...lie([[5, 116], [28, 80]], [db('wrist', 8)]), keys: [F(160, 149, { bend: 1, arm: [-42, 145], handBend: 1 }), F(160, 149, { bend: 1, arm: [-72, -84], handBend: 1 })] }, 'Coudes ouverts vers l’extérieur : les haltères descendent vers le milieu de la poitrine.'),
  x_smith_close: S(benchPress({ tool: 'smith', closeGrip: true }), 'Barre guidée, mains à largeur d’épaules, coudes près du corps.'),
  x_support_hold: S(still({ ...supportHold() }), 'Bras tendus sur les barres parallèles, épaules basses, corps immobile.'),
  x_trx_tri_stand: S(trxTri(false), 'Dos au point d’accroche, corps penché en avant : plie seulement les coudes, les mains passent au-dessus du front.'),
  x_trx_tri_kneel: S(trxTri(true), 'À genoux, dos au point d’accroche : version plus facile.'),
};
function supportHold() {
  const mk = y => P([146, y], -82, { foot: [130, y + 76], footBend: -1, toe: 100, hand: [156, 114], handBend: 1 });
  return { keys: [mk(110), mk(111)], loop: 'pingpong', hands: 'grip', equip: [pad([146, 118], [186, 118], 6), line([184, 118], [184, G], 4), line([150, 118], [150, G], 4)], follow: [] };
}
/** Lancer de ballon à deux mains (4.77) : pieds décalés, ballon armé derrière la tête, lancer, mur, rebond, rattrapé, on remonte. */
CHEST.ply_x_ball_overhead.scene = (() => {
  // hanche, buste, mains par rapport à l'épaule, ballon (rien = dans les mains, sinon sa position à l'écran)
  const on = (hip, torso, h, at = null) => { const w = pt(shoulderOf(hip, torso), ...h); return P(hip, torso, { foot: [172, A], farFoot: [128, A], footBend: -1, hand: w, handBend: 1, barX: at ? at[0] - w[0] : 0, barY: at ? at[1] - w[1] : 0 }); };
  const H = [148, 114];
  return {
    keys: chain([
      [on(H, -90, [8, -50]), 0], [on([146, 117], -106, [-20, -34]), 0.55], [on([146, 117], -107, [-22, -32]), 0.12],
      [on([153, 113], -84, [16, -50]), 0.2], [on([156, 113], -76, [34, -40]), 0.07],
      [on([158, 114], -68, [46, -24], [276, 44]), 0.17], [on([158, 114], -68, [46, 4], [262, 120]), 0.22], [on([156, 114], -74, [46, 14], [240, 190]), 0.16],
      [on([152, 114], -82, [42, 18], [214, 118]), 0.24], [on([150, 114], -86, [38, 18]), 0.18],
      [on(H, -88, [38, -18]), 0.35], [on(H, -90, [8, -50]), 0.45], [on(H, -90, [8, -50]), 0.15],
    ], 120), trace: false, loop: 'cycle', equip: [wallAt(286)], follow: [ball('bar', 10)],
  };
})();
void B; void TBF; void back; void kneelUp; void benchAt; void highBar; void plus; void inclineBench; void pullover; void plates;
