// Vues principales de face, de dos ou de dessus (4.78, demande de Gabin : « toujours vérifier si la vue de côté est vraiment la plus adaptée »).
// Un geste qui s'ouvre sur le côté, croise, monte sur le côté ou tourne ne se comprend pas de profil : sa vue de face passe en premier,
// le profil reste en 2e vue (registry.js). Mêmes étapes et mêmes durées que le profil : les deux vues avancent ensemble.
import { lyingFlyFront } from '../scenes-alt';
import { cable, db, handle, mat, pad, plates, line } from '../kit';
import { curtsy } from './legs';
import { ANKLE_Y, F, FL, G, band, chainF, front, post, hbar, smooth, stoolF, trx } from './base';

const A = ANKLE_Y;
const f = (o, hy = 112) => F(160, hy, { handBend: 1, ...o });
const face = (label, scene) => ({ label, scene });

// ---- sangles : le point d'accroche est de l'autre côté de la personne (vue de dos) ou dans son dos (vue de face) ----
const BEHIND = { under: true };
const facing = keys => face('Vue de dos', front(keys.map(k => f(k)), { back: true, hands: 'grip', follow: [trx([168, -36], BEHIND)] }));
const away = keys => face('Vue de face', front(keys.map(k => f(k)), { hands: 'grip', follow: [trx([178, -40], BEHIND)] }));
const START = { hand: [180, 58], elbowDy: -3, elbowLat: 3 };

// ---- à quatre pattes, vu de derrière ----
const four = o => F(160, 150, { bend: 1, knee: [173, 191], foot: [173, 194], hand: [181, 193], handBend: 1, ...o });

// ---- fente marchée avec rotation : la jambe avant vient vers nous, le buste tourne de son côté ----
const low = s => { const L = s < 0; const m = ([x, y]) => (L ? [320 - x, y] : [x, y]); const fr = { knee: m([173, 153]), foot: m([174, 196]) }; const bk = { knee: m([147, 180]), foot: m([147, 188]) };
  const [r, l] = L ? [bk, fr] : [fr, bk]; const h = m([185, 124]); return F(160, 150, { foot: r.foot, knee: r.knee, footL: l.foot, kneeL: l.knee, twist: 42 * s, hand: [h[0] + 3, h[1]], handL: [h[0] - 3, h[1]], elbowDy: 21, elbowLat: 5, handBend: 1 }); };
const mid = F(160, 112, { foot: [171, A], knee: [171, 153], footL: [149, A], kneeL: [149, 153], twist: 0, hand: [163, 88], handL: [157, 88], elbowDy: 24, elbowLat: 3, handBend: 1 });

const D = { hand: [186, 117], elbowDy: 27, elbowLat: 3 }; const LAT = { hand: [233, 66], elbowDy: 0, elbowLat: 27 }; const FR = { hand: [178, 65], elbowDy: 0, elbowLat: 1 };
const onBench = (keys, follow) => face('Vue de face', front(keys, { hands: 'grip', noLegs: true, box: [50, 40, 220, 165], equip: [pad([136, 154], [184, 154], 10), line([146, 160], [146, G], 3), line([174, 160], [174, G], 3)], follow }));

// ---- à quatre pattes, vu de devant : le buste tourne autour de son axe (lean), la main d'appui reste au sol ----
// Les mains sont données à leur place réelle, puis ramenées dans le repère du buste qui tourne.
const inTurn = ([x, y], deg) => { const a = (-deg * Math.PI) / 180; const u = x - 160; const v = y - 150; return [160 + u * Math.cos(a) - v * Math.sin(a), 150 + u * Math.sin(a) + v * Math.cos(a)]; };
const allFours = (lean, o = {}) => F(160, 150, { bend: 1, knee: [174, 190], foot: [174, 190], handBend: 1, freeL: true, lean, handL: inTurn(o.support || [138, 193], lean), ...o.pose });
const quadTurn = t => allFours(18 - 63 * t, { pose: { lift: 9 * t, hand: [170 + 6 * t, 129 - 5 * t], elbowDy: 14 - 16 * t, elbowLat: 26 * t } });
const NEEDLE = {
  mid: allFours(0, { pose: { hand: [181, 193] } }),
  low: allFours(34, { support: [128, 193], pose: { bend: 1.5, hand: inTurn([124, 188], 34) } }),
  out: allFours(-14, { pose: { lift: 3, hand: inTurn([231, 142], -14) } }),
  up: allFours(-48, { pose: { lift: 9, hand: inTurn([169, 72], -48) } }),
};
const { mid: N0, low: N1, out: N2, up: N3 } = NEEDLE;

// ---- curl Zottman : paumes vers le haut en montant, vers le bas en descendant ----
const zot = (hand, turn) => f({ hand, turn, elbowDy: 28, elbowLat: 3 });
const LOW = [186, 117]; const TOP = [193, 71];

export const FACES = {
  x_curl_zottman: face('Vue de face', front(chainF([[zot(LOW, 0), 0], [zot(LOW, 0), 0.2], [zot(TOP, 0), 0.9], [zot(TOP, 180), 0.6], [zot(LOW, 180), 1.5], [zot(LOW, 0), 0.6]], 90), { loop: 'cycle', hands: 'grip', follow: [{ k: 'dbYaw', at: 'wrist' }] })),
  x_mob_quad_rotation: face('Vue de face', front(smooth([0, 0.2, 0.4, 0.6, 0.8, 1].map(quadTurn)), { headOver: true, trace: false, hands: 'open', equip: [mat(96, 128)] })),
  x_mob_needle: face('Vue de face', front(chainF([[N0, 0], [N1, 0.9], [N1, 0.7], [N0, 0.8], [N2, 0.5], [N3, 0.5], [N3, 0.6], [N2, 0.5], [N0, 0.5]], 100), { loop: 'cycle', trace: false, hands: 'open', box: [56, 58, 208, 151], equip: [mat(96, 128)] })),
  x_mob_ankle_eversion: face('Vue de face', front([18, -26].map(evert => F(160, 150, { knee: [184, 151], foot: [188, 183], footL: [134, A], kneeL: [136, 151], hand: [190, 150], handBend: 1, evert })), { trace: false, hands: 'open', box: [82, 122, 130, 80], equip: [...stoolF, ...post(84, 150)], follow: [{ ...band([84, 188], { at: 'ankle', dy: 7 }), side: 'R' }] })),
  x_pronation: face('Vue de face', front([4, 176].map(turn => F(160, 150, { knee: [182, 152], hand: [184, 143], elbowDy: 26, elbowLat: 5, freeL: true, handL: [139, 144], handBend: 1, turn })), { trace: false, hands: 'grip', equip: stoolF, follow: [{ k: 'dbSpin', at: 'wrist', side: 'R', dy: 2 }] })),
  x_trx_y: facing([START, { hand: [217, 25], elbowDy: -20, elbowLat: 19 }]),
  x_trx_t: facing([START, { hand: [233, 66], elbowDy: 0, elbowLat: 27 }]),
  x_trx_w: facing([START, { hand: [214, 48], elbowDy: 9, elbowLat: 26 }]),
  x_trx_scarecrow: facing([{ hand: [211, 74], elbowDy: 0, elbowLat: 27 }, { hand: [210, 39], elbowDy: 0, elbowLat: 27 }]),
  x_trx_face_pull: facing([START, { hand: [197, 47], elbowDy: 0, elbowLat: 27 }]),
  x_trx_fly: away([{ hand: [168, 80], elbowDy: 8, elbowLat: 2 }, { hand: [231, 72], elbowDy: 4, elbowLat: 27 }]),
  x_trx_clock_press: away([{ hand: [170, 80], handL: [150, 80] }, { hand: [194, 82], handL: [88, 52] }]),
  x_trx_split_fly: away([{ hand: [170, 80], handL: [150, 80] }, { hand: [192, 13], handL: [128, 115] }]),
  x_mob_trx_chest: away([{ hand: [203, 74], elbowDy: 15, elbowLat: 21 }, { hand: [231, 54], elbowDy: -3, elbowLat: 27 }]),
  x_trx_crossing_lunge: face('Vue de face', { ...curtsy('trx'), hands: 'grip' }),
  x_lunge_twist: face('Vue de face', front(chainF([[low(1), 0], [low(1), 0.25], [mid, 0.9], [low(-1), 0.9], [low(-1), 0.25], [mid, 0.9], [low(1), 0.9]], 96), { loop: 'cycle', trace: false })),
  x_fire_hydrant: face('Vue de derrière', front(smooth([four({}), four({ knee: [197, 176], foot: [195, 181], kneeL: [147, 191], footL: [147, 194] }), four({ knee: [211, 152], foot: [209, 160], kneeL: [147, 191], footL: [147, 194] })]), { back: true, rear: true, trace: 'knee', hands: 'flat', equip: [mat(96, 128)] })),
  x_mob_frog: face('Vue de derrière', front([F(160, 156, { bend: 1, knee: [201, 190], foot: [203, 194], hand: [181, 193], handBend: 1 }), F(160, 176, { bend: 0.86, knee: [201, 190], foot: [203, 194], hand: [181, 193], handBend: 1 })], { back: true, rear: true, trace: 'hip', hands: 'flat', equip: [mat(86, 148)] })),
  x_prone_yt: face('Vue de dessus', front(chainF([[f({ hand: [208, 19] }), 0], [f({ hand: [208, 18] }), 0.6], [f({ hand: [208, 18] }), 0.3], [f({ hand: [233, 60] }), 0.7], [f({ hand: [233, 60] }), 0.3], [f({ hand: [208, 19] }), 0.9]]), { back: true, noFloor: true, loop: 'cycle', trace: false, hands: 'open', equip: [{ ...FL(110), y: 8, h: 192 }] })),
  x_fly_db_decline: face('Vue depuis les pieds', lyingFlyFront()),
  x_incline_rear_fly: onBench([F(160, 140, { bend: 1, arm: [84, 92] }), F(160, 140, { bend: 1, arm: [2, 6] })], [db('wrist', 8)]),
  x_chest_rear_row: onBench([F(160, 140, { bend: 1, arm: [84, 92] }), F(160, 140, { bend: 1, arm: [4, 90] })], [db('wrist', 8)]),
  x_barbell_rear_row: face('Vue de face', front([F(160, 118, { bend: 0.8, hand: [204, 146], elbowDy: 24, elbowLat: 13, handBend: 1 }), F(160, 118, { bend: 0.8, hand: [206, 120], elbowDy: 2, elbowLat: 27, handBend: 1 })], { hands: 'grip', follow: [hbar()] })),
  x_cable_rear_row: face('Vue de dos', front([f({ hand: [186, 60], elbowDy: -1, elbowLat: 4, freeL: true, handL: [134, 112] }), f({ hand: [212, 62], elbowDy: 0, elbowLat: 27, freeL: true, handL: [134, 112] })], { back: true, hands: 'grip', equip: [FL(100), line([250, -14], [250, G], 4), plates(256, 50, 18, 120, 3)], follow: [{ ...cable([250, 56], 'wrist'), side: 'R', under: true }, { ...handle('wrist'), side: 'R' }] })),
  x_lateral_to_front: face('Vue de face', front(chainF([[f(D), 0], [f(D), 0.2], [f(LAT), 0.8], [f(LAT), 0.15], [f(FR), 0.8], [f(FR), 0.15], [f(D), 1]]), { loop: 'cycle', follow: [db('wrist', 8)] })),
};

/** Ces exercices avaient déjà la bonne vue, mais en second : elle passe devant. */
export const FACE_FIRST = ['fp_db_fly', 'fp_incline_fly', 'fp_pec_deck', 'fp_cable_fly', 'x_russian_twist', 'x_russian_twist_db',
  'fp_pallof', 'x_cable_upright_row', 'x_row_seated_wide', 'x_pulldown_wide']; // 5.4 : poulie
