import { G, line, pad, plates, pulley, rect } from './kit';

// Vues supplémentaires (de face ou de dos) pour les exercices dont le mouvement est masqué de profil :
// bras qui s'ouvrent sur les côtés, bras tendus qui se ressemblent, largeur de prise, trajet des coudes…
// Repère : bonhomme de face, centré en x = 160 ; la main / le pied DROIT est donné, le gauche est son miroir.
const C = 160;
const F = (hy, o = {}) => ({ c: C, hipY: hy, ...o });
const bar = (at = 'wrist', o = {}) => ({ k: 'hbar', at, ...o });
const floorRect = (w = 120) => rect(C - w / 2, G - 6, w, 6, '#334155', 2);
const seat = (hy = 150, w = 60) => [pad([C - w / 2, hy + 8], [C + w / 2, hy + 8], 10), line([C, hy + 14], [C, G - 4], 4, '#334155'), floorRect(100)];

// ---------------- Allongé : vue depuis les pieds (développés, écartés) ----------------
const benchEnd = () => [pad([C - 22, 152], [C + 22, 152], 10), line([C - 14, 158], [C - 14, G], 3), line([C + 14, 158], [C + 14, G], 3)];
const lyingBase = { noLegs: true, noHead: true, box: [50, 50, 220, 160] };

export function lyingPressFront({ tool = 'barbell', grip = 34 }) {
  const mk = (y, g) => F(149, { bend: 1, hand: [C + g, y], handBend: 1 });
  return {
    view: 'front', ...lyingBase, trace: 'wrist', loop: 'pingpong',
    keys: [mk(122, grip), mk(86, grip - 2)],
    equip: tool === 'smith' ? [...benchEnd(), line([C - 56, 20], [C - 56, G], 3), line([C + 56, 20], [C + 56, G], 3)] : benchEnd(),
    follow: tool === 'db' ? [{ k: 'db', at: 'wrist', r: 9 }] : [bar('wrist', { ext: 14, r: 12 })],
  };
}

export function lyingFlyFront() {
  const mk = (x, y) => F(149, { bend: 1, hand: [C + x, y], handBend: 1 });
  return { view: 'front', ...lyingBase, trace: 'wrist', loop: 'pingpong', keys: [mk(66, 138), mk(46, 106), mk(12, 88)], equip: benchEnd(), follow: [{ k: 'db', at: 'wrist', r: 9 }] };
}

// ---------------- Machines de poitrine (de face) ----------------
export function pecDeckFront() {
  const hy = 150;
  const mk = x => F(hy, { flat: true, hand: [C + x, 106], knee: [C + 22, hy] });
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: [mk(70), mk(12)],
    equip: [...seat(hy), pad([C - 18, 128], [C + 18, 128], 9, true), plates(40, 40, 18, 100, 3), plates(262, 40, 18, 100, 3)],
    follow: [{ k: 'padAt', at: 'elbow', dx: -3, dy: -14, w: 8, h: 28 }, { k: 'handle', at: 'wrist' }],
  };
}

export function chestMachineFront({ hammer = false }) {
  const hy = 150;
  const mk = (x, y) => F(hy, { flat: true, hand: [C + x, y], knee: [C + 22, hy] });
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: [mk(52, 112), mk(20, 104)],
    equip: [...seat(hy), pad([C - 18, 120], [C + 18, 120], 9, true)],
    follow: [{ k: 'handle', at: 'wrist' }],
  };
}

export function cableFlyFront() {
  const mk = (x, y) => F(112, { hand: [C + x, y], handBend: 1, foot: [C + 14, 194] });
  const pol = [C + 96, 2];
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: [mk(72, 60), mk(8, 120)],
    equip: [line([C - 96, 2], [C - 96, G], 4), line([C + 96, 2], [C + 96, G], 4), pulley([C - 96, 2], 6), pulley([C + 96, 2], 6), plates(36, 40, 16, 110, 3), plates(268, 40, 16, 110, 3), floorRect(240)],
    follow: [{ k: 'cable', from: pol, at: 'wrist' }, { k: 'handle', at: 'wrist' }],
  };
}

// ---------------- Tractions (de dos) ----------------
export function pullUpBack({ grip = 36, assisted = false, hang = false }) {
  const mk = (hy, lift = 0) => F(hy, { lift, hand: [C + grip, -14], handBend: -1, knee: [C + 8, hy + 40] });
  const top = grip < 30 ? 41 : 42;
  const keys = hang ? [mk(86, 5), mk(81, 0)] : [mk(86, 5), mk(76), mk(57), mk(top)]; // mêmes étapes que la vue de profil
  if (!hang) keys.smooth = true;
  return {
    view: 'front', back: true, hang: true, hands: 'grip', trace: 'shoulder', loop: 'pingpong', keys, hold: hang,
    equip: [line([C - 56, -14], [C + 56, -14], 4), line([C - 56, -14], [C - 56, G], 4), line([C + 56, -14], [C + 56, G], 4)],
    follow: [],
  };
}

// ---------------- Tirages verticaux (de face) ----------------
export function pulldownFront({ grip = 38, levers = false }) {
  const hy = 150;
  const mk = (x, y) => F(hy, { hand: [C + x, y], handBend: 1, knee: [C + 22, hy] });
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: [mk(grip, 46), mk(Math.max(12, grip - 6), 112)],
    equip: [...seat(hy), pad([C - 30, hy - 6], [C + 30, hy - 6], 8, true), line([C - 40, -14], [C + 40, -14], 3), pulley([C, -14], 6)],
    follow: levers ? [{ k: 'lever', pivot: [C + 30, -14], at: 'wrist', w: 5 }, { k: 'handle', at: 'wrist' }] : [bar('wrist', { ext: 10, plates: false, cable: [C, -14] })],
  };
}

/** Tirage vertical à la poulie, vu de dos (5.4) : la machine est devant la personne, on voit le dos travailler et l'écart des mains. */
export function pulldownBack({ grip = 38, single = false }) {
  const hy = 150; const top = [C, -14];
  const mk = (x, y) => F(hy, { hand: [C + x, y], handBend: 1, knee: [C + 22, hy], ...(single ? { freeL: true, handL: [C - 27, 148] } : {}) });
  const sx = single ? C + grip : C;
  return {
    view: 'front', back: true, hands: 'grip', trace: 'wrist', loop: 'pingpong', keys: [mk(grip, 46), mk(single ? grip + 4 : Math.max(12, grip - 6), 112)],
    equip: [plates(C - 15, 4, 30, 120, 4), line([C - 40, -14], [C + 40, -14], 3), pulley([sx, top[1]], 6), ...seat(hy).map((e, i) => (i ? e : { ...e, front: true }))],
    follow: single ? [{ k: 'cable', from: [sx, top[1]], at: 'wrist', side: 'R', under: true }, { k: 'handle', at: 'wrist', side: 'R' }] : [bar('wrist', { ext: 10, plates: false, cable: top })],
  };
}

// ---------------- Rowings (de dos / de face) ----------------
/** Rowing assis à la poulie basse, vu de dos (5.4) : la machine est devant la personne ; les coudes reculent près du corps ou s'ouvrent. */
export function seatedRowBack({ wide = false }) {
  const hy = 150;
  const mk = (x, y) => F(hy, { hand: [C + x, y], handBend: -1, knee: [C + 22, hy] });
  return {
    view: 'front', back: true, hands: 'grip', trace: 'wrist', loop: 'pingpong', keys: wide ? [mk(30, 112), mk(34, 120)] : [mk(8, 112), mk(24, 126)],
    equip: [plates(C - 15, 20, 30, 120, 4), rect(C - 19, 12, 38, 6, '#334155', 2), ...seat(hy).map((e, i) => (i ? e : { ...e, front: true }))],
    follow: wide ? [bar('wrist', { ext: 9, plates: false })] : [{ k: 'handle', at: 'wrist' }],
  };
}
export function rowBack({ tool = 'barbell' }) {
  const mk = (x, y) => F(112, { bend: 1, hand: [C + x, y], handBend: -1, foot: [C + 16, 194] });
  const keys = [mk(24, 158), mk(32, 116)];
  if (tool === 'db') {
    const mkd = (x, y) => F(112, { bend: 1, hand: [C + x, y], handL: [C - 44, 134], handBend: -1, foot: [C + 16, 194] });
    return {
      view: 'front', back: true, trace: 'wrist', loop: 'pingpong', keys: [mkd(24, 158), mkd(27, 118)],
      equip: [pad([C - 76, 140], [C - 28, 140], 9), line([C - 68, 145], [C - 68, G], 3), line([C - 36, 145], [C - 36, G], 3)],
      follow: [{ k: 'db', at: 'wrist', r: 9, side: 'R' }],
    };
  }
  return { view: 'front', back: true, trace: 'wrist', loop: 'pingpong', keys, equip: [], follow: [bar('wrist', { ext: 12, r: tool === 'tbar' ? 8 : 12, plates: tool !== 'tbar' })] };
}

export function seatedRowFront({ hammer = false }) {
  const hy = 150;
  const mk = (x, y) => F(hy, { hand: [C + x, y], handBend: -1, knee: [C + 22, hy] });
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: [mk(12, 118), mk(28, 126)],
    equip: [...seat(hy), pad([C - 24, 124], [C + 24, 124], 8, true)],
    follow: [{ k: 'handle', at: 'wrist' }],
  };
}

// ---------------- Développés épaules (de face) ----------------
export function overheadFront({ tool = 'barbell' }) {
  const seated = tool !== 'barbell' && tool !== 'smith';
  const hy = seated ? 150 : 112;
  const base = seated ? { knee: [C + 22, hy] } : { foot: [C + 14, 194] };
  const sy = hy - 52 + 4;
  const mk = (x, y) => F(hy, { hand: [C + x, y], handBend: 1, ...base });
  const keys = tool === 'arnold'
    ? [mk(8, sy + 10), mk(36, sy + 4), mk(24, sy - 52)]
    : [mk(30, sy - 2), mk(22, sy - 54)];
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys,
    equip: seated ? seat(hy) : tool === 'smith' ? [line([C - 50, -20], [C - 50, G], 3), line([C + 50, -20], [C + 50, G], 3)] : [floorRect(80)],
    follow: tool === 'barbell' || tool === 'smith' ? [bar('wrist', { ext: 16, r: 11 })] : tool === 'db' || tool === 'arnold' ? [{ k: 'db', at: 'wrist', r: 9 }] : [{ k: 'handle', at: 'wrist' }],
  };
}

export function facePullFront() {
  const mk = (x, y) => F(112, { hand: [C + x, y], handBend: 1, foot: [C + 14, 194] });
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: [mk(8, 70), mk(26, 42)],
    equip: [floorRect(80)],
    follow: [{ k: 'cable', from: [C + 2, 62], at: 'wrist', dash: '2 3' }, { k: 'handle', at: 'wrist' }],
  };
}

export function uprightRowFront({ cable = false } = {}) {
  const hy = 112;
  // mains serrées sur la barre ; leur hauteur et celle des coudes viennent de la vue de profil (coudes qui montent sur les côtés)
  const mk = y => F(hy, { hand: [C + 20, y], handBend: 1, foot: [C + 14, 194] });
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: [mk(116), mk(64)],
    equip: [floorRect(80)], follow: [bar('wrist', cable ? { ext: 10, plates: false, cable: [C, 192] } : { ext: 10, r: 8 })],
  };
}

// ---------------- Squat (de face : genoux dans l'axe des pieds) ----------------
export function squatFrontView({ tool = 'barbell' } = {}) {
  // le genou reste au-dessus du pied (tibia vertical) : en bas, cuisses presque horizontales vues de face
  const handFor = (hy, bend) => {
    const sy = hy - 52 * (1 - 0.75 * bend);
    if (tool === 'goblet') return [C + 7, sy + 22];
    if (tool === 'free') return [C + 26, sy + 8]; // mains aux poignées, à hauteur d'épaules
    if (tool === 'front') return [C + 24, sy - 4]; // coudes devant, doigts sous la barre
    return [C + 36, sy + 6];
  };
  const mk = (hy, bend, kx, ky) => F(hy, { bend, knee: [C + kx, ky], hand: handFor(hy, bend), handBend: 1 });
  return {
    view: 'front', trace: 'shoulder', loop: 'pingpong', keys: [mk(112, 0, 13, 152), mk(152, 0.4, 27, 154)],
    ...(tool === 'front' ? { hands: 'grip' } : {}), equip: [floorRect(120)],
    follow: tool === 'goblet' ? [{ k: 'db', at: 'wrist', r: 9, h: 90, dx: -7, dy: 2, side: 'R' }] : tool === 'free' ? [] : [bar('shoulder', { dy: tool === 'front' ? 0 : -5, ext: 24, r: 14 })],
    ...(tool === 'barbell' ? { barBack: true, hands: 'grip' } : {}), // barre sur le dos : derrière les épaules et le cou
  };
}

// ---------------- Fentes (de face) : le buste descend à la verticale, le genou reste dans l'axe du pied ----------------
export function lungeFront({ barbell = false } = {}) {
  const mk = hy => F(hy, { knee: [C + 15, 152], hand: barbell ? [C + 36, hy - 46] : [C + 25, hy + 6], handBend: 1 });
  return {
    view: 'front', trace: 'shoulder', loop: 'pingpong', keys: [mk(112), mk(142)],
    equip: [floorRect(110)],
    ...(barbell ? { barBack: true, hands: 'grip' } : {}),
    follow: barbell ? [bar('shoulder', { dy: -5, ext: 22, r: 11 })] : [{ k: 'db', at: 'wrist', r: 7 }],
  };
}

// ---------------- Extension nuque (de dos) : les coudes restent hauts, les mains descendent derrière la tête ----------------
export function overheadExtBack({ cable = false } = {}) {
  const mk = (x, y) => F(112, { hand: [C + x, y], handBend: -1 });
  return {
    view: 'front', back: true, foreOver: true, trace: 'wrist', loop: 'pingpong', keys: [mk(12, 46), mk(9, 12)], // mains derrière la tête : avant-bras vers nous
    equip: cable ? [floorRect(100), { k: 'pulley', c: [C, 182], r: 6 }] : [floorRect(100)],
    follow: cable ? [{ k: 'cable', from: [C, 182], at: 'wrist' }, { k: 'handle', at: 'wrist' }] : [{ k: 'db', at: 'wrist', r: 7 }],
  };
}

// ---------------- Mollets debout (de dos) : les talons montent, les jambes restent tendues ----------------
export function calfBack() {
  const mk = (hy, fy) => F(hy, { foot: [C + 11, fy], handBend: 1, hand: [C + 25, hy + 6] });
  return {
    view: 'front', back: true, heel: true, trace: 'ankle', loop: 'pingpong', keys: [mk(112, 194), mk(100, 182)],
    equip: [floorRect(110)],
    follow: [],
  };
}

// ---------------- Pompes et dips (de face) ----------------
export function pushUpFront({ narrow = false }) {
  const g = narrow ? 8 : 34;
  const mk = hy => F(hy, { bend: 1, hand: [C + g, 196], handBend: -1 });
  return {
    view: 'front', noLegs: true, trace: 'shoulder', loop: 'pingpong', keys: [mk(151), mk(181)],
    equip: [floorRect(160)], follow: [],
  };
}

export function dipsFront() {
  const mk = hy => F(hy, { hand: [C + 31, 124], handBend: -1 });
  return {
    view: 'front', noLegs: true, shorts: true, hands: 'grip', trace: 'shoulder', loop: 'pingpong', keys: [mk(118), mk(148)],
    equip: [pad([C - 42, 128], [C - 22, 128], 7), pad([C + 22, 128], [C + 42, 128], 7), line([C - 32, 132], [C - 32, G], 4), line([C + 32, 132], [C + 32, G], 4)], follow: [],
  };
}

// ---------------- Abduction de hanche (machine multi-hanche, de face) ----------------
export function multiHipFront() {
  const mk = x => F(110, { hand: [C + 26, 112], handBend: 1, foot: [C + x, x > 20 ? 176 : 194], footL: [C - 14, 194] });
  return {
    view: 'front', trace: 'ankle', loop: 'pingpong', keys: [mk(14), mk(60)],
    equip: [floorRect(160), line([C + 40, 112], [C + 40, G], 4), line([C + 18, 112], [C + 40, 112], 4)], follow: [{ k: 'padAt', at: 'ankle', side: 'R', dx: 3, dy: -22, w: 8, h: 18 }],
  };
}

// ---------------- Soulevé de terre : vue de face (barre contre les cuisses, genoux alignés sur les pieds) ----------------
export function deadliftFront({ sumo = false, rdl = false, tool = 'barbell' } = {}) {
  const kx = C + (sumo ? 46 : 18); // genou : tibias verticaux (les cuisses partent vers la caméra, donc raccourcies)
  const hx = C + (sumo ? 14 : 24);
  const foot = sumo ? { foot: [kx, 194] } : {};
  const bottom = F(134, { bend: 0.8, knee: [kx, 152], hand: [hx, 168], handBend: 1, ...foot });
  const top = F(112, { knee: sumo ? [C + 28, 153] : [kx, 152], hand: [hx, 118], handBend: 1, ...foot });
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys: rdl ? [top, F(120, { bend: 0.75, knee: [kx, 152], hand: [hx, 150], handBend: 1 })] : [bottom, top], // roumain : on part d'en haut et on descend moins bas
    equip: [floorRect(sumo ? 150 : 110)],
    follow: tool === 'trap' ? [{ k: 'hexbar', at: 'wrist', r: 16 }] : tool === 'machine' ? [{ k: 'lever', pivot: [C + 48, 176], at: 'wrist', w: 5 }, { k: 'handle', at: 'wrist' }] : [bar('wrist', { ext: 16, r: 17, dy: 0 })],
  };
}

// ---------------- Curl : vue de face (les coudes restent le long du corps ; en alternance : un bras monte pendant que l'autre descend) ----------------
export function curlFront({ alternate = false, cable = false } = {}) {
  const down = [C + 24, 116];
  const up = [C + 33, 74];
  const both = (r, l) => F(112, { hand: r, handL: [2 * C - l[0], l[1]], handBend: 1 });
  const same = r => F(112, { hand: r, handBend: 1 }); // barre : les deux mains ensemble (hauteur reprise de la vue de profil)
  const keys = alternate ? [both(down, up), both(up, down)] : [same(down), same(up)];
  return {
    view: 'front', trace: 'wrist', loop: 'pingpong', keys,
    equip: cable ? [floorRect(100), { k: 'pulley', c: [C, 190], r: 6 }] : [floorRect(100)],
    follow: alternate ? [{ k: 'db', at: 'wrist', r: 7 }] : cable ? [bar('wrist', { ext: 9, plates: false, cable: [C, 190] })] : [bar('wrist', { ext: 12, r: 6 })],
  };
}

// ---------------- Shrugs : vue de face (les épaules montent vers les oreilles, bras tendus) ----------------
export function shrugFront() {
  const mk = lift => F(112, { lift, hand: [C + 25, 116 - lift], handBend: 1 });
  return {
    view: 'front', trace: 'shoulder', loop: 'pingpong', keys: [mk(0), mk(12)],
    equip: [floorRect(100)],
    follow: [{ k: 'db', at: 'wrist', r: 8 }],
  };
}

// ---------------- Vues de DESSUS : exercices de rotation et d'anti-rotation ----------------
const TOPY = 120;
const rotOf = (th, x, y) => {
  const a = (th * Math.PI) / 180;
  return [C + x * Math.cos(a) - y * Math.sin(a), TOPY - 4 + x * Math.sin(a) + y * Math.cos(a)];
};
const topPose = (th, hand, handL) => ({ c: C, hipY: TOPY, twist: th, hand, handL, handBend: 1 });

export function rotaryTop() {
  const mk = th => ({ ...topPose(th, rotOf(th, 24, -34), rotOf(th, -24, -34)), handBend: 1 }); // mains sur les poignées, devant la poitrine
  return {
    view: 'top', box: [70, 24, 180, 135], legs: 'seated', trace: 'wrist', loop: 'pingpong', keys: [mk(-38), mk(0), mk(38)],
    equip: [rect(C - 30, TOPY - 14, 60, 40, '#334155', 10)],
    hands: 'grip', follow: [],
  };
}

/** Vue de dessus : la machine est sur le côté (à sa gauche, comme de face) ; les mains passent d'un côté du corps à l'autre. */
export function woodchopTop() {
  const mk = th => topPose(th, rotOf(th, 3, -44), rotOf(th, -3, -44));
  return {
    view: 'top', box: [48, 34, 196, 122], legs: 'standing', hands: 'grip', trace: 'wrist', loop: 'pingpong', keys: [mk(-60), mk(0), mk(60)],
    equip: towerTop(C - 76, TOPY - 30, -1),
    follow: [{ k: 'cable', from: [C - 76, TOPY - 30], at: 'wrist' }, { k: 'handle', at: 'wrist' }],
  };
}

/** Machine à poulie vue de dessus : pile, montant et poulie. s = 1 : à droite, -1 : à gauche. */
export const towerTop = (x, y, s = 1) => [rect(s > 0 ? x + 7 : x - 29, y - 15, 22, 30, '#334155', 3), ...[0, 1, 2].map(i => rect((s > 0 ? x + 11 : x - 25) + i * 5, y - 11, 3, 22, '#5d6677', 1)), pulley([x, y], 6)];
export function pallofTop() {
  const mk = reach => topPose(0, [C + 3, TOPY - 4 - reach], [C - 3, TOPY - 4 - reach]);
  return {
    view: 'top', box: [76, 34, 196, 122], legs: 'standing', hands: 'grip', trace: 'wrist', loop: 'pingpong', keys: [mk(16), mk(46)],
    equip: towerTop(C + 76, TOPY - 20),
    follow: [{ k: 'cable', from: [C + 76, TOPY - 20], at: 'wrist' }, { k: 'handle', at: 'wrist' }],
  };
}
/** De face : la machine est sur le côté ; les mains partent de la poitrine et viennent vers nous. */
export function pallofFront() {
  const mk = (y, dy, lat) => F(112, { hand: [C + 4, y], elbowDy: dy, elbowLat: lat, handBend: 1, foot: [C + 20, 194] });
  const at = [C + 84, 78];
  return {
    view: 'front', hands: 'grip', trace: false, loop: 'pingpong', keys: [mk(82, 23, 9), mk(74, 13, 0)],
    equip: [floorRect(90), line([at[0], -14], [at[0], G], 4), pulley(at, 6), plates(at[0] + 8, 50, 18, 120, 3), rect(at[0] - 14, G - 6, 48, 6, '#334155', 2)],
    follow: [{ k: 'cable', from: at, at: 'wrist', side: 'R' }, { k: 'handle', at: 'wrist' }],
  };
}
/** Développé à la poulie vu de dessus (5.4) : les poulies sont derrière la personne, les mains partent des côtés de la poitrine et se rapprochent devant. */
export function cablePressTop({ single = false, seated = false } = {}) {
  const y = 100; const P0 = [C + 46, y + 54];
  const mk = (x, r) => ({ c: C, hipY: y, twist: 0, hand: [C + x, y - 4 - r], ...(single ? { handL: [C - 30, y + 8] } : {}), handBend: 1 });
  const side = single ? {} : { both: true };
  return {
    view: 'top', box: [76, 34, 168, 136], legs: seated ? 'seated' : 'standing', hands: 'grip', trace: 'wrist', loop: 'pingpong', keys: [mk(30, 10), mk(single ? 14 : 7, 50)],
    equip: [pulley(P0, 6), rect(P0[0] - 11, P0[1] + 5, 22, 9, '#334155', 2), ...(single ? [] : [pulley([2 * C - P0[0], P0[1]], 6), rect(2 * C - P0[0] - 11, P0[1] + 5, 22, 9, '#334155', 2)])],
    follow: [{ k: 'cable', from: P0, at: 'wrist', ...side }, { k: 'handle', at: 'wrist', ...side }],
  };
}
/** Rotation externe coude au corps, vue de dessus (5.4) : le coude reste contre les côtes, l'avant-bras s'ouvre comme une porte. */
export function extRotationTop() {
  const E = [C + 27, 118]; const keys = Array.from({ length: 7 }, (_, i) => { const a = ((-158 + 23 * i) * Math.PI) / 180; return { c: C, hipY: 118, twist: 0, elbowAt: E, hand: [E[0] + Math.cos(a) * 30, E[1] + Math.sin(a) * 30], handL: [C - 31, 128], handBend: 1 }; });
  keys.smooth = true;
  return {
    view: 'top', box: [48, 44, 196, 122], legs: 'standing', hands: 'grip', trace: 'wrist', loop: 'pingpong', keys,
    equip: towerTop(C - 76, 104, -1), follow: [{ k: 'cable', from: [C - 76, 104], at: 'wrist', side: 'R' }, { k: 'handle', at: 'wrist', side: 'R' }],
  };
}
