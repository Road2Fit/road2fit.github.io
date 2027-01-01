// Bibliothèque : dos, trapèzes, lombaires.
import { backExtension, barbellRow, dbRow, plank, pulldown, pullUp, seatedRow, shoulderXFor, shrugs } from '../scenes-pull';
import { pulldownBack, pullUpBack, seatedRowBack } from '../scenes-alt';
import { pullover } from '../scenes-push';
import { deadlift } from '../scenes-legs';
import { cable, db, flatBench, handle, line, mat, pad, plate, pt, pulley, rect, shoulderOf } from '../kit';
import { ANKLE_Y, BENT, F, FL, FOOT, G, HIP, P, S, TBF, back, band, benchAt, chain, col, each, footBand, front, gear, hbar, highBar, kb, kneelUp, landmine, onStep, plus, post, prone, side, smooth, still, stoolF, trx } from './base';

const A = ANKLE_Y;
const SH = shoulderOf(HIP, -90);
const st = (o = {}) => P(HIP, -90, { foot: FOOT, footBend: -1, handBend: 1, ...o });
const farHip = p => ({ ...p, farHand: pt(shoulderOf(p.hip, p.torso), 9, 46) });
const farKnee = p => { const s = shoulderOf(p.hip, p.torso); return { ...p, farHand: pt(s, -18, 44) }; };
const TROLLEY = [cable([262, 104], 'wrist'), handle('wrist')];

// ---- rowings buste penché ----
/** a = main en bas, b = main en haut (par rapport à l'épaule). */
const row = (follow, b = [-4, 30], o = {}) => { const hip = o.hip || BENT.hip; const t = o.t === undefined ? BENT.torso : o.t; const sh = shoulderOf(hip, t); const mk = h => P(hip, t, { foot: BENT.foot, footBend: -1, handBend: 1, hand: pt(sh, ...h), ...(o.pose || {}) }); return side([mk(o.a || [3, 53]), mk(b)], { equip: o.equip || [], follow }); };
const seal = follow => { const hip = [122, 110]; const sh = shoulderOf(hip, 0); const mk = h => P(hip, 0, { leg: [180, 180], toe: 160, hand: pt(sh, ...h), handBend: 1, neck: -6 }); return side([mk([2, 53]), mk([-8, 24])], { equip: benchAt(56, 184, 126), follow }); };
const pr = prone(-38);
const chestRow = (follow, equip = []) => side([pr.mk({ hand: pt(pr.sh, 2, 53) }), pr.mk({ hand: pt(pr.sh, -12, 26) })], { equip: [...pr.equip, ...equip], follow });
function gorilla() {
  const hip = [112, 140]; const sh = shoulderOf(hip, -12); const down = pt(sh, 0, 47); const up = pt(sh, -10, 18); const mk = (h, f) => P(hip, -12, { foot: [140, A], footBend: -1, handBend: 1, hand: h, farHand: f });
  return side(chain([[mk(down, down), 0], [mk(up, down), 0.7], [mk(up, down), 0.15], [mk(down, down), 0.8], [mk(down, up), 0.7], [mk(down, up), 0.15], [mk(down, down), 0.8]]), { loop: 'cycle', follow: [kb({ at: 'farWrist', r: 8, by: 11 }), kb({ r: 8, by: 11 })] });
}
function renegade() {
  const an = [70, 190]; const sh = [shoulderXFor(an, 130), 130]; const h = [sh[0] + 2, 182]; const up = pt(sh, -12, 20); const mk = (a, b) => plank(an, sh, { hand: a, farHand: b, handBend: 1 });
  return side(chain([[mk(h, h), 0], [mk(up, h), 0.7], [mk(up, h), 0.15], [mk(h, h), 0.8], [mk(h, up), 0.7], [mk(h, up), 0.15], [mk(h, h), 0.8]]), { loop: 'cycle', follow: [kb({ at: 'farWrist', r: 7, by: 9 }), kb({ r: 7, by: 9 })] });
}
// ---- rowings debout / assis, câble ou élastique ----
const standRow = (follow, equip, b = [10, 34]) => side([st({ hand: pt(SH, 52, 12) }), st({ hand: pt(SH, ...b) })], { equip, follow });
function highRowBench() {
  const hip = [120, 150]; const t = -66; const sh = shoulderOf(hip, t); const mk = h => P(hip, t, { foot: [156, A], footBend: -1, handBend: 1, hand: pt(sh, ...h), farHand: pt(sh, 24, 34) });
  return side([mk([42, -32]), mk([4, 26])], { equip: [pad([106, 158], [138, 158], 9), line([122, 163], [122, G], 4), pad([142, 156], [162, 106], 10), line([152, 134], [168, G], 4), ...col(262, 10)], follow: [cable([262, 10], 'wrist'), handle('wrist')] });
}
// ---- élastique : tirages verticaux ----
const floorSit = h => { const hip = [136, 190]; const sh = shoulderOf(hip, -92); return P(hip, -92, { leg: [0, 0], toe: -70, handBend: 1, hand: pt(sh, ...h) }); };
const kneel = h => { const p = kneelUp(); return { ...p, hand: pt(shoulderOf(p.hip, p.torso), ...h), handBend: 1 }; };
const straightDown = (hip, t, a, b, follow, equip) => side([P(hip, t, { foot: FOOT, footBend: -1, arm: [a, a] }), P(hip, t, { foot: FOOT, footBend: -1, arm: [b, b] })], { equip, follow });
// ---- tractions ----
const PU = pullUp({});
const footAssisted = () => { const mk = (hip, t) => P(hip, t, { foot: [200, A], footBend: -1, hand: [152, 82], handBend: 1 }); return { ...side(smooth([mk([148, 187], -90), mk([147, 172], -94), mk([146, 146], -98)]), { trace: 'shoulder', hands: 'grip', equip: highBar(152, 82) }) }; };
// disque accroché à une ceinture, devant les cuisses
const BELT = [{ k: 'band', fromAt: 'hip', fdx: 7, fdy: -4, at: 'hip', dx: 14, dy: 32, w: 1.8, c: '#aab2c2' }, { k: 'plate', at: 'hip', dx: 14, dy: 32, r: 11 }];
const topHold = () => { const top = PU.keys[PU.keys.length - 1]; return still({ ...PU, keys: [top, { ...top }] }); };
// ---- sangles ----
const START = [43, -29];
const trxRow = (o = p => p) => side([o(back(-120, START)), o(back(-104, [6, 32]))], { follow: [TBF] });
const trxInv = () => side([back(-146, [6, -52]), back(-131, [2, -21])], { trace: 'shoulder', follow: [trx([88, -44])] });
const power = () => side([back(-118, START, { farHand: pt(shoulderOf([186 - 39.4, 194 - 74.2], -118), -30, 40) }), back(-98, [8, 24], { farHand: pt(shoulderOf([186 - 11.7, 194 - 83.2], -98), 30, -42) })], { follow: [TBF] });
// ---- enroulés vertébraux ----
function jefferson(follow) {
  const mk = (hip, t, round, neck) => P(hip, t, { foot: FOOT, footBend: -1, round, neck, hand: pt(shoulderOf(hip, t), 1, 53), handBend: 1 });
  return onStep(side(smooth([mk(HIP, -90, 0, 0), mk([146, 111], -62, 14, 34), mk([138, 112], -20, 20, 44), mk([133, 113], 14, 20, 40)]), { trace: 'shoulder', follow }), 14);
}
// ---- trapèzes ----
const shrugSide = follow => side([st({ arm: [90, 90] }), st({ arm: [90, 90], lift: 11 })], { trace: 'shoulder', follow });
const shrugF = (follow, o = {}) => ({ ...shrugs({}), follow, ...o });
function rackPull() {
  const d = deadlift({}); const mk = (hip, t) => P(hip, t, { foot: FOOT, footBend: -1, handRel: [3, 53], handBend: 1 });
  return { ...d, keys: [{ ...mk([128, 121], -42) }, d.keys[d.keys.length - 1]], equip: [line([172, 172], [172, G], 4), line([146, 172], [186, 172], 4), rect(150, G - 5, 60, 5, '#334155', 2)] };
}
const proneYT = () => {
  const mk = (hand, armFlat, t = -8) => P([146, 188], t, { leg: [180, 180], toe: 172, neck: -4, hand, handBend: 1, armFlat }); const s = shoulderOf([146, 188], -8);
  return side(chain([[mk(pt(s, 44, 8), 0.4, -4), 0], [mk(pt(s, 42, -8), 0.4), 0.6], [mk(pt(s, 42, -8), 0.4), 0.3], [mk(pt(s, 3, -4), 1), 0.7], [mk(pt(s, 3, -4), 1), 0.3], [mk(pt(s, 44, 8), 0.4, -4), 0.9]]), { loop: 'cycle', trace: false, hands: 'open', equip: [mat(40, 230)] });
};

export const BACK = {
  x_row_underhand: S(row([plate('wrist', 13)], [-10, 32]), 'Paumes vers l’avant, mains à largeur d’épaules : tire vers le nombril.'),
  x_row_yates: S(row([plate('wrist', 13)], [-8, 36], { hip: [128, 116], t: -58 }), 'Buste moins penché (environ 45 à 60°), paumes vers l’avant.'),
  x_row_pendlay: S(row([plate('wrist', 17)], [-2, 24], { hip: [106, 138], t: -8, a: [3, 52] }), 'Buste à l’horizontale ; la barre se repose au sol entre chaque répétition.'),
  x_row_smith: S(plus(barbellRow({}), [line([164, -20], [164, G], 3)]), 'Barre guidée : place tes pieds sous la barre, buste penché.'),
  x_row_bench_stand: S(onStep(barbellRow({}), 26, 96, 84), 'Debout sur un banc stable ou une caisse : la barre peut descendre plus bas.'),
  x_row_seal: S(seal([plate('wrist', 12)]), 'À plat ventre sur un banc surélevé : le bas du dos ne travaille pas.'),
  x_row_db_bent: S(row([db('wrist', 8)], [-12, 28]), 'Buste penché, un haltère dans chaque main, paumes face à face.'),
  x_row_db_chest: S(chestRow([db('wrist', 8)]), 'Poitrine sur un banc incliné, un haltère dans chaque main.'),
  x_row_tbar_chest: S(chestRow([{ k: 'lever', pivot: [70, 184], at: 'wrist', w: 5 }, plate('wrist', 11)], [rect(56, 184, 26, 16, '#334155', 3)]), 'Machine avec appui pour la poitrine : garde-la collée au coussin.'),
  x_row_landmine_single: S(row([landmine([24, 192], { ext: 12, r: 12 })], [-10, 30], { pose: { farHand: [146, 140] }, equip: [rect(12, 188, 22, 12, '#334155', 2)] }), 'Un bout de la barre calé au sol derrière toi, l’autre tenu d’une main.'),
  x_row_meadows: S(row([plate('wrist', 12)], [-10, 26], { t: -24, hip: [114, 122], pose: { foot: [150, A], farFoot: [96, 191], farHand: [156, 142] } }), 'De côté par rapport à la barre calée au sol : tire le bout de la barre d’une main, l’autre avant-bras sur la cuisse.'),
  x_row_backpack: S(row([{ k: 'pack', at: 'wrist' }], [-6, 26]), 'Un sac à dos rempli de livres ou de bouteilles, tenu par les bretelles.'),
  x_row_kb: S(row([kb()], [-12, 28]), 'Une kettlebell dans chaque main.'),
  x_row_kb_single: S(row([kb()], [-12, 26], { pose: { farHand: [146, 142] } }), 'Une kettlebell, l’autre main en appui sur la cuisse.'),
  x_row_kb_bench: S(gear(dbRow(), [kb()]), 'Une main en appui sur le banc, dos plat.'),
  x_row_gorilla: S(gorilla(), null),
  x_row_renegade: S(renegade(), null),
  x_row_cable_stand: S(standRow(TROLLEY, col(262, 104)), 'Debout face à la poulie réglée à hauteur du ventre, genoux souples.'),
  x_row_cable_single: S(each(standRow(TROLLEY, col(262, 104)), farHip), 'Une seule poignée, paume vers l’intérieur ; le buste ne tourne pas.'),
  x_row_cable_seated_single: S(each(seatedRow({}), farHip), 'Assis à la poulie basse, une seule poignée.'),
  x_row_cable_high_single: S(highRowBench(), 'Poitrine contre un banc incliné, poulie haute, un bras à la fois.'),
  x_row_seated_wide: S(each(seatedRow({}), (p, i) => (i ? { ...p, armFlat: 0.55, hand: pt(shoulderOf(p.hip, p.torso), 10, 22) } : p)), 'Barre large : tire vers le bas de la poitrine, coudes ouverts.', { alts: [{ key: 'back', label: 'Vue de dos', scene: { ...seatedRowBack({ wide: true }), elbows: 'frontal' } }] }),
  x_row_machine_under: S(seatedRow({ machine: true }), 'Paumes vers le haut, coudes le long du corps.'),
  x_row_band: S(standRow([band([262, 92])], post(262, 74)), 'Élastique accroché à hauteur du ventre, un ou deux pas en arrière pour le tendre.'),
  x_row_towel: S(side([back(-116, [51, 14]), back(-101, [16, 30])], { equip: [rect(262, 0, 10, 200, '#4b5563', 2), { k: 'circle', c: [260, 104], r: 4, fill: '#94a3b8' }], follow: [{ k: 'towel', from: [260, 104], at: 'wrist' }] }), 'Une serviette passée autour des deux poignées d’une porte solide et FERMÉE (elle doit s’ouvrir de l’autre côté).'),
  // tirages
  x_pulldown_wide: S(pulldown({}), 'Mains nettement plus larges que les épaules.', { alts: [{ key: 'back', label: 'Vue de dos', scene: { ...pulldownBack({ grip: 41 }), elbows: 'frontal' } }] }),
  x_pulldown_neutral: S(pulldown({ close: true }), 'Barre à poignées parallèles, mains à largeur d’épaules, paumes face à face.', { alts: [{ key: 'back', label: 'Vue de dos', scene: { ...pulldownBack({ grip: 20 }), elbows: 6 } }] }),
  x_pulldown_single: S(each(pulldown({ close: true }), p => ({ ...p, farHand: [206, 138] })), 'Une seule poignée, un bras puis l’autre.', { alts: [{ key: 'back', label: 'Vue de dos', scene: { ...pulldownBack({ grip: 22, single: true }), elbows: 6 } }] }),
  x_band_pulldown_kneel: S(side([kneel([10, -52]), kneel([17, 6])], { equip: [...highBar(166, -20), mat(100, 100)], follow: [band([166, -20])] }), 'À genoux, élastique accroché en hauteur.'),
  x_band_straight_arm: S(straightDown([146, 112], -78, -22, 78, [band([254, 10])], post(254, -8)), 'Élastique accroché en hauteur devant toi, bras presque tendus.'),
  x_band_pullover: S(straightDown([124, 117], -40, -28, 100, [band([254, 6])], post(254, -12)), 'Buste penché, élastique accroché en hauteur : ramène les bras tendus jusqu’aux hanches.'),
  x_pullover_barbell: S(gear(pullover({}), [plate('wrist', 10)]), 'Barre légère, mains à largeur d’épaules, coudes à peine pliés.'),
  // tractions
  x_pullup_wide: S(pullUpBack({ grip: 47 }), 'Mains nettement plus larges que les épaules.'),
  x_pullup_neutral: S(pullUpBack({ grip: 32 }), 'Poignées parallèles, paumes face à face : la prise la plus douce pour les épaules et les coudes.'),
  x_pullup_lsit: S(each(PU, p => ({ ...p, leg: [-4, -4], toe: -70 })), 'Jambes tendues à l’horizontale pendant toute la série.'),
  x_pullup_scap: S({ ...PU, keys: [PU.keys[0], { ...PU.keys[1], hip: [PU.keys[1].hip[0], PU.keys[1].hip[1] - 3] }] }, null),
  x_pullup_top_hold: S(topHold(), 'Monte (ou pars d’une caisse) jusqu’à passer le menton au-dessus de la barre. Un lest à la ceinture pour rendre la tenue plus dure.'),
  x_pullup_weighted_band: S(plus(PU, [], [{ k: 'band', from: [152, -14], at: 'knee', dy: 3, w: 4 }, ...BELT]), 'Lest à la ceinture, élastique accroché à la barre et passé sous les genoux : il aide surtout en bas, là où c’est le plus dur.'),
  x_pullup_foot: S(footAssisted(), 'Barre basse, pieds au sol devant toi : les jambes donnent juste l’aide qu’il faut.'),
  // sangles
  x_trx_row: S(trxRow(), 'Face au point d’accroche, corps gainé et penché en arrière : plus tu avances les pieds, plus c’est dur.'),
  x_trx_row_single: S(trxRow(farHip), 'Une seule poignée, pieds écartés, le buste ne tourne pas.'),
  x_trx_inverted_row: S(trxInv(), 'Presque allongé sous le point d’accroche, corps droit des talons à la tête.'),
  x_trx_power_pull: S(power(), 'Une main tire pendant que l’autre bras s’élance vers le haut et que le buste tourne.'),
};
export const LOWBACK = {
  x_jefferson_body: S(jefferson([]), 'Sans charge : déroule la colonne vertèbre par vertèbre, lentement.'),
  x_jefferson_barbell: S(jefferson([plate('wrist', 9)]), 'Barre TRÈS légère au début (5 à 10 kg). Interdit en cas de mal de dos ou de hernie.'),
  x_jefferson_db: S(jefferson([db('wrist', 7)]), 'Haltères TRÈS légers au début. Interdit en cas de mal de dos ou de hernie.'),
  x_jefferson_kb: S(jefferson([kb({ r: 7 })]), 'Kettlebell TRÈS légère au début. Interdit en cas de mal de dos ou de hernie.'),
  x_back_ext_db: S(gear(backExtension({}), [db('wrist', 9)]), 'Un haltère tenu contre la poitrine.'),
  x_superman_db: S(gear(backExtension({ floor: true }), [db('wrist', 6)]), 'Un haltère très léger (1 à 2 kg) dans chaque main.'),
};
export const TRAPS = {
  x_shrug_band: S(shrugF([footBand()]), 'Élastique sous les pieds, une extrémité dans chaque main.'),
  x_shrug_behind: S(shrugF([hbar()], { barBack: true }), 'Barre tenue derrière les cuisses, paumes vers l’arrière.'),
  x_shrug_cable: S(front([0, 15].map(l => F(160, 112, { lift: l, hand: [196, 112 - l], handBend: 1 })), { trace: 'shoulder', equip: [FL(100), line([64, -10], [64, G], 4), line([256, -10], [256, G], 4), pulley([64, 188], 6), pulley([256, 188], 6)], follow: [{ k: 'cable', from: [256, 188], at: 'wrist' }, handle('wrist')] }), 'Entre deux poulies basses, bras écartés d’environ 30° du corps.'),
  x_shrug_db_seated: S({ ...shrugs({}), keys: [0, 14].map(l => F(160, 150, { lift: l, knee: [182, 150], hand: [190, 154 - l], handBend: 1 })), equip: stoolF }, 'Assis au bord d’un banc, un haltère dans chaque main.'),
  x_shrug_kb: S(shrugF([kb()]), 'Une kettlebell dans chaque main.'),
  x_shrug_smith: S(shrugF([hbar({ ext: 22 })], { equip: [line([104, -10], [104, G], 3), line([216, -10], [216, G], 3)] }), 'Barre guidée devant les cuisses.'),
  x_shrug_trapbar: S(shrugSide([plate('wrist', 15)]), 'Au milieu de la barre hexagonale, bras le long du corps.'),
  x_rack_pull: S(rackPull(), 'Barre posée sur des supports à hauteur des genoux : on peut mettre plus lourd, dos toujours plat.'),
  x_snatch_high_pull: S(front(smooth([F(160, 121, { bend: 0.3, knee: [180, 154], arm: [48, 56] }), F(160, 112, { lift: 4, arm: [44, 58] }), F(160, 110, { lift: 10, arm: [-8, 78] })]), { follow: [hbar({ ext: 14, r: 15 })] }), 'Prise très large, comme à l’arraché : pousse dans les jambes, hausse les épaules, puis laisse monter les coudes.'),
  x_prone_yt: S(proneYT(), null),
};
void flatBench;
