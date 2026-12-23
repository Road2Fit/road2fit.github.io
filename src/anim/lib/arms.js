// Bibliothèque : biceps, avant-bras, cou.
import { curl, wristCurl } from '../scenes-arms';
import { curlFront } from '../scenes-alt';
import { farmersCarry } from '../scenes-oly';
import { pullUp } from '../scenes-pull';
import { cable, db, flatBench, handle, line, mat, pad, plate, pt, pulley, shoulderOf } from '../kit';
import { ANKLE_Y, F, FL, FOOT, G, HIP, P, S, TBF, back, benchAt, benchSeat, chair, col, dbH, each, footBand, front, gear, hbar, kb, prone, side, still, trx } from './base';

const A = ANKLE_Y;
const SH = shoulderOf(HIP, -90);
const st = (o = {}) => P(HIP, -90, { foot: FOOT, footBend: -1, handBend: 1, ...o });
const farHip = p => ({ ...p, farHand: pt(shoulderOf(p.hip, p.torso), 9, 46) });
const C = curl({});
const pr = prone(-46, [122, 132]);
const preacher = follow => gear(curl({ tool: 'preacher' }), follow);
const rowF = x => { const s = curlFront({}); return { ...s, keys: s.keys.map(k => ({ ...k, ...(k.hand ? { hand: [160 + x, k.hand[1]] } : {}), ...(k.handL ? { handL: [160 - x, k.handL[1]] } : {}) })), follow: [hbar()] }; };
function seatedCurl() { const hip = [170, 144]; const c = { foot: [206, A], footBend: -1 }; return side([P(hip, -92, { ...c, arm: [90, 86] }), P(hip, -92, { ...c, arm: [85, -58] })], { equip: benchSeat(hip, 90, 48), follow: [db('wrist', 8)] }); }
function standPreacher() {
  const hip = [126, 114]; const t = -76; const s = shoulderOf(hip, t); const c = { foot: [120, A], footBend: -1, farHand: pt(s, 26, 20) };
  return side([P(hip, t, { ...c, arm: [56, 60] }), P(hip, t, { ...c, arm: [56, -78] })], { equip: [pad([s[0] + 8, s[1] + 8], [s[0] + 58, s[1] + 78], 10), line([s[0] + 40, s[1] + 60], [s[0] + 30, G], 4), line([s[0] + 56, s[1] + 82], [s[0] + 70, G], 4)], follow: [db('wrist', 8)] });
}
const bayes = () => { const hip = [152, 113]; const c = { foot: [176, A], farFoot: [122, 191], footBend: -1 }; return side([P(hip, -88, { ...c, arm: [124, 120] }), P(hip, -88, { ...c, arm: [108, -38] })].map(farHip), { equip: col(62, 176, -1), follow: [cable([62, 176], 'wrist'), handle('wrist')] }); };
const trxCurl = (o = p => p) => side([o(back(-116, [43, -29])), o(back(-101, [9, -15], { elbowAt: undefined }))], { follow: [TBF] });
function trxInverted() {
  const mk = (sh, hip) => { const t = (Math.atan2(sh[1] - hip[1], sh[0] - hip[0]) * 180) / Math.PI; return P(hip, t, { foot: [204, A], footBend: -1, hand: [104, 104], handBend: 1, neck: 6 }); };
  const at = (sh, a) => [sh[0] + 52 * Math.cos((a * Math.PI) / 180), sh[1] + 52 * Math.sin((a * Math.PI) / 180)];
  return side([mk([112, 156], at([112, 156], 4)), mk([122, 122], at([122, 122], 26))], { trace: 'shoulder', follow: [trx([104, -40])] });
}
const wrist = (follow, o = {}) => gear(wristCurl({}), follow, o);
const help = s => each(s, p => ({ ...p, farHand: [206, 146] }));
const carry = follow => gear(farmersCarry(), follow);
const towels = () => { const s = pullUp({ hang: true }); return { ...s, keys: s.keys.map(p => ({ ...p, hip: [p.hip[0], p.hip[1] + 18], hand: [152, 4], leg: [88, 128] })), follow: [{ k: 'towel', from: [152, -14], at: 'wrist' }] }; };
function roller() { const mk = y => st({ arm: [4, 4], barX: 0, barY: y }); return side([mk(104), mk(14)], { trace: false, equip: [], follow: [{ k: 'band', fromAt: 'bar', at: 'wrist', w: 1.5, c: '#dfe6f2' }, plate('bar', 11), { k: 'plate', at: 'wrist', r: 4 }] }); }

export const BICEPS = {
  x_curl_backpack: S(gear(C, [{ k: 'pack', at: 'wrist' }]), 'Un sac à dos rempli, tenu par la poignée du haut ou les bretelles.'),
  x_curl_band: S(gear(C, [footBand()]), 'Élastique sous les pieds, une extrémité dans chaque main.'),
  x_curl_drag: S(side([st({ hand: pt(SH, 7, 52) }), st({ hand: pt(SH, 11, 17) })], { follow: [plate('wrist', 9)] }), 'La barre glisse le long du ventre : les coudes reculent au lieu de rester sur place.'),
  x_curl_bayesian: S(bayes(), 'Dos à la poulie basse, un pas en avant : le bras part de derrière le corps.'),
  x_curl_rope: S(curl({ tool: 'cable' }), 'Corde à la poulie basse, paumes face à face.'),
  x_curl_close: S(rowF(13), 'Mains plus serrées que les épaules.'),
  x_curl_wide: S(rowF(38), 'Mains plus larges que les épaules.'),
  x_curl_cross: S(front([{ hand: [188, 113], handL: [132, 113] }, { hand: [158, 72], handL: [132, 113] }].map(k => F(160, 112, { ...k, handBend: 1 })), { follow: [db('wrist', 8)] }), 'L’haltère monte en travers du corps, vers l’épaule opposée, pouce vers le haut.'),
  x_curl_hammer_preacher: S(preacher([db('wrist', 8)]), 'Bras sur le pupitre, paumes face à face.'),
  x_curl_hammer_incline: S(curl({ tool: 'incline' }), 'Assis sur un banc incliné, paumes face à face tout le long.'),
  x_curl_db_preacher: S(preacher([db('wrist', 8)]), 'Bras sur le pupitre, un haltère, paume vers le haut.'),
  x_curl_bench_preacher: S(standPreacher(), 'Debout derrière un banc incliné, l’arrière du bras posé sur le dossier.'),
  x_curl_ez_reverse_preacher: S(preacher([plate('wrist', 7)]), 'Barre EZ, paumes vers le bas : prends beaucoup plus léger.'),
  x_curl_kb: S(gear(C, [kb({ r: 7.5 })]), 'Une kettlebell dans chaque main.'),
  x_curl_goblet: S(gear(C, [dbH({ r: 8 })]), 'Un seul haltère tenu à la verticale, à deux mains.'),
  x_curl_seated: S(seatedCurl(), 'Assis, dos droit : pas d’élan possible.'),
  x_curl_spider: S(side([pr.mk({ hand: undefined, arm: [90, 84] }), pr.mk({ hand: undefined, arm: [88, -44] })], { equip: pr.equip, follow: [db('wrist', 8)] }), 'Poitrine sur un banc incliné, bras à la verticale : le haut du bras ne bouge pas.'),
  x_curl_zottman: S(gear(C, [db('wrist', 8)]), 'Monte paumes vers le haut, tourne les mains en haut, redescends lentement paumes vers le bas.'),
  x_curl_towel_iso: S(still(side([0, 1].map(i => P([150, 150], -90, { foot: [186, 178 - i * 0.6], footBend: -1, farFoot: [192, A], arm: [84, -12 - i] })), { equip: chair(134, 160), follow: [{ k: 'towel', fromAt: 'ankle', at: 'wrist' }] })), 'Assis, une serviette passée sous le pied : tire vers le haut comme pour un curl, le pied résiste.'),
  x_trx_curl: S(trxCurl(), 'Face au point d’accroche, paumes vers le haut, coudes à hauteur d’épaules.'),
  x_trx_curl_single: S(trxCurl(farHip), 'Une seule poignée, paume vers le haut.'),
  x_trx_curl_reverse: S(trxCurl(), 'Paumes vers le bas : les avant-bras travaillent davantage.'),
  x_trx_curl_inverted: S(trxInverted(), 'Sous le point d’accroche, genoux pliés, bassin levé : tire le front vers les poignées.'),
};
export const FOREARMS = {
  x_curl_reverse_barbell: S(gear(C, [plate('wrist', 9)]), 'Paumes vers le bas, poignets droits : prends plus léger qu’au curl classique.'),
  x_curl_reverse_cable: S(curl({ tool: 'cable' }), 'Barre droite à la poulie basse, paumes vers le bas.'),
  x_wrist_curl_cable: S(wrist([cable([262, 190], 'fist'), { k: 'plate', at: 'fist', r: 4 }], { equip: [...wristCurl({}).equip, ...col(262, 190)] }), 'Assis, avant-bras posés sur les cuisses, barre à la poulie basse, paumes vers le haut.'),
  x_wrist_ext_db: S(wrist([db('fist', 7)]), 'Avant-bras posé sur la cuisse, paume vers le bas, haltère léger.'),
  x_wrist_ext_ecc: S(help(wrist([db('fist', 7)])), 'Paume vers le bas : l’autre main aide à monter, puis tu descends seul en 3 à 5 secondes.'),
  x_wrist_flex_ecc: S(help(wrist([db('fist', 7)])), 'Paume vers le haut : l’autre main aide à monter, puis tu descends seul en 3 à 5 secondes.'),
  x_pronation: S(each(wrist([{ k: 'dbTurn', at: 'fist' }], { trace: false }), (p, i) => ({ ...p, flex: i ? 13 : -13 })), null),
  x_carry_kb: S(carry([kb()]), 'Une kettlebell lourde dans chaque main.'),
  x_carry_trapbar: S(carry([plate('wrist', 14)]), 'Au milieu de la barre hexagonale : on peut porter plus lourd.'),
  x_plate_pinch: S(still(side([st({ arm: [88, 88] }), st({ arm: [88, 87] })], { follow: [plate('fist', 13)] })), null),
  x_towel_hang: S(towels(), 'Une serviette de chaque côté de la barre : serre fort, les avant-bras lâchent vite.'),
  x_wrist_roller: S(roller(), null),
};
const neckBench = () => { const mk = n => P([190, 139], 180, { neck: n, foot: [226, A], footBend: -1, arm: [20, 12] }); return side([mk(-22), mk(40)], { trace: 'head', equip: benchAt(134, 214, 152) }); };
const neckProne = () => { const hip = [124, 110]; const s = shoulderOf(hip, 0); const mk = n => P(hip, 0, { neck: n, leg: [180, 180], toe: 160, hand: pt(s, -22, 34), handBend: 1 }); return side([mk(34), mk(-24)], { trace: 'head', equip: benchAt(50, 172, 126) }); };
export const NECK = {
  x_neck_curl: S(neckBench(), null),
  x_neck_extension: S(neckProne(), null),
};
void flatBench; void mat; void FL; void pulley;
