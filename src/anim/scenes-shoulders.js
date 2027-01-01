import { ANKLE_Y, G, P, horn, cable, db, handle, lever, line, pad, plate, plates, pt, pulley, rect, shoulderOf } from './kit';

const standPose = (o = {}) => ({ torso: -90, foot: [150, ANKLE_Y], footBend: -1, ...o });
const HIP = [150, 111];
const machineSeat = (hip, back = 66) => [
  pad([hip[0] - 14, hip[1] + 6], [hip[0] + 36, hip[1] + 6], 10),
  pad([hip[0] - 14, hip[1] + 4], [hip[0] - 14, hip[1] - back], 10),
  line([hip[0] + 4, hip[1] + 12], [hip[0] + 4, G - 4], 4, '#334155'),
  rect(hip[0] - 30, G - 6, 100, 6, '#334155', 2),
];

// ---------------- Développés épaules ----------------
export function overheadPress({ tool = 'barbell' }) {
  if (tool === 'machine' || tool === 'hammer') {
    const hip = [176, 152];
    const sh = shoulderOf(hip, -92);
    const c = { torso: -92, foot: [214, ANKLE_Y], footBend: -1, handBend: 1 };
    const keys = [P(hip, -92, { ...c, hand: pt(sh, 16, -4) }), P(hip, -92, { ...c, hand: pt(sh, 8, -52) })];
    return {
      keys, trace: 'wrist', loop: 'pingpong',
      equip: [...machineSeat(hip, 70), ...(tool === 'hammer' ? horn(hip[0] + 46, sh[1] - 4) : [plates(90, 40, 18, 100, 4)])],
      follow: [lever([hip[0] + 40, sh[1] - 4], 'wrist', tool === 'hammer' ? 8 : 5), handle('wrist')],
    };
  }
  if (tool === 'db' || tool === 'arnold') {
    const hip = [170, 144];
    const sh = shoulderOf(hip, -92);
    const c = { torso: -92, foot: [206, ANKLE_Y], footBend: -1, handBend: 1 };
    const end = P(hip, -92, { ...c, hand: pt(sh, 6, -53) });
    const keys = tool === 'arnold'
      ? [P(hip, -92, { ...c, hand: pt(sh, 24, -2) }), P(hip, -92, { ...c, hand: pt(sh, 22, -30) }), end]
      : [P(hip, -92, { ...c, hand: pt(sh, 13, -6) }), end];
    return {
      keys, trace: 'wrist', loop: 'pingpong',
      equip: [pad([hip[0] - 14, hip[1] + 8], [hip[0] + 34, hip[1] + 8], 10), pad([hip[0] - 14, hip[1] + 6], [hip[0] - 16, hip[1] - 70], 10), line([hip[0] - 4, hip[1] + 14], [hip[0] - 4, G], 3), line([hip[0] + 26, hip[1] + 14], [hip[0] + 26, G], 3)],
      follow: [db('wrist', 9)],
    };
  }
  // barre debout (ou Smith)
  const sh0 = shoulderOf(HIP, -90);
  const cc = standPose({ handBend: 1 });
  const keys = [P(HIP, -90, { ...cc, hand: pt(sh0, 12, -4) }), P(HIP, -90, { ...cc, hand: pt(sh0, 4, -54) })];
  const eq = tool === 'smith'
    ? [line([128, -20], [128, G], 3), line([178, -20], [178, G], 3), line([128, -22], [178, -22], 3)]
    : [line([100, 20], [100, G], 4), line([100, 40], [114, 40], 3, '#94a3b8')];
  return { keys, trace: 'wrist', loop: 'pingpong', equip: eq, follow: [plate('wrist', 12)] };
}

// ---------------- Élévations latérales (vue de face) ----------------
export function lateralRaise({ tool = 'db' }) {
  const c = 160;
  const hy = 112;
  const sy = hy - 52;
  // bras presque tendus tout le long : c'est l'épaule qui tourne, pas le coude
  const down = { c, hipY: hy, arm: [80, 88] };
  const up = { c, hipY: hy, arm: [2, 9] };
  const eq = [];
  const fol = [];
  if (tool === 'cable') {
    eq.push(pulley([c + 78, 190], 6), plates(262, 60, 18, 110, 3), pulley([c - 78, 190], 6), plates(40, 60, 18, 110, 3));
    fol.push({ k: 'cable', from: [c - 78, 190], at: 'wrist' }, handle('wrist')); // câbles croisés : chaque main tient la poulie d'en face
  } else if (tool === 'machine') {
    // assis, coudes pliés, coussins contre l'extérieur des coudes (avant-bras vers l'avant : vus en raccourci)
    const h = 150;
    return {
      view: 'front', trace: 'wrist', loop: 'pingpong', keys: [{ c, hipY: h, arm: [74, 96], foreK: 0.5, knee: [c + 22, h] }, { c, hipY: h, arm: [2, 78], foreK: 0.5, knee: [c + 22, h] }],
      equip: [pad([c - 26, h + 10], [c + 26, h + 10], 10), line([c, h + 14], [c, G - 4], 4, '#334155'), rect(c - 40, G - 6, 80, 6, '#334155', 2), pad([c, h - 58], [c, h - 6], 26), plates(40, 60, 18, 100, 3)],
      follow: [{ k: 'padAt', at: 'elbow', dx: 2, dy: -4, w: 13, h: 15 }, handle('wrist')],
    };
  } else fol.push(db('wrist', 8));
  return { view: 'front', keys: [down, up], trace: 'wrist', loop: 'pingpong', equip: eq, follow: fol };
}

// ---------------- Élévations frontales ----------------
export function frontRaise() {
  return {
    keys: [P(HIP, -90, standPose({ arm: [88, 88] })), P(HIP, -90, standPose({ arm: [-6, -6] }))],
    trace: 'wrist', loop: 'pingpong', equip: [], follow: [db('wrist', 9)],
  };
}

// ---------------- Oiseau (deltoïdes postérieurs) ----------------
export function rearFly({ machine = false }) {
  const c = 160;
  if (machine) {
    // reverse pec deck : assis face à la machine, bras horizontaux qui s'ouvrent
    const hy = 150;
    const sy = hy - 52;
    const closed = { c, hipY: hy, flat: true, hand: [c + 16, sy + 8], knee: [c + 20, hy + 6] };
    const open = { c, hipY: hy, flat: true, hand: [c + 70, sy + 6], knee: [c + 20, hy + 6] };
    return {
      view: 'front', keys: [closed, open], trace: 'wrist', loop: 'pingpong',
      equip: [pad([c - 30, hy + 10], [c + 30, hy + 10], 10), line([c, hy + 14], [c, G - 4], 4, '#334155'), rect(c - 40, G - 6, 80, 6, '#334155', 2), pad([c - 18, sy + 18], [c + 18, sy + 18], 9, true), plates(40, 60, 18, 100, 3)],
      follow: [handle('wrist')],
    };
  }
  const hy = 112;
  return {
    view: 'front', keys: [{ c, hipY: hy, bend: 1, arm: [86, 94] }, { c, hipY: hy, bend: 1, arm: [4, 12] }],
    trace: 'wrist', loop: 'pingpong', equip: [], follow: [db('wrist', 8)],
  };
}

// ---------------- Face pull ----------------
export function facePull() {
  const hip = HIP;
  const sh = shoulderOf(hip, -90);
  const c = standPose({ handBend: 1 });
  return {
    keys: [P(hip, -90, { ...c, hand: pt(sh, 54, 2) }), P(hip, -90, { ...c, hand: pt(sh, 10, -12), handBend: 1 })],
    trace: 'wrist', loop: 'pingpong',
    equip: [line([262, sh[1] - 4], [262, G], 4), pulley([262, sh[1] - 4], 6), plates(266, 60, 18, 120, 3), rect(240, G - 6, 70, 6, '#334155', 2)],
    follow: [cable([262, sh[1] - 4], 'wrist'), handle('wrist')],
  };
}

// ---------------- Tirage menton ----------------
export function uprightRow() {
  const sh = shoulderOf(HIP, -90);
  const c = standPose({ handBend: -1 });
  return {
    // 5.4 : les coudes s'ouvrent sur les côtés (bras raccourci de profil) et s'arrêtent à hauteur d'épaule, mains en haut de la poitrine
    keys: [P(HIP, -90, { ...c, hand: pt(sh, 8, 52), elbowAt: pt(sh, 1, 27) }), P(HIP, -90, { ...c, hand: pt(sh, 15, 12), elbowAt: pt(sh, 3, 1) })],
    trace: 'wrist', loop: 'pingpong', equip: [], follow: [plate('wrist', 10)],
  };
}

// ---------------- Rotation externe (coiffe), vue de face ----------------
export function externalRotation() {
  const c = 160;
  const hy = 112;
  const sy = hy - 52;
  // le coude reste collé au corps : seul l'avant-bras tourne (vu de face il raccourcit au milieu, quand il pointe vers nous)
  const e = { c, hipY: hy, elbowDy: 28, elbowLat: 2, handL: [c - 25, sy + 57], handBend: -1 };
  const inside = { ...e, hand: [c + 1, sy + 33] };
  const outside = { ...e, hand: [c + 47, sy + 31] };
  return {
    view: 'front', keys: [inside, outside], trace: 'wrist', loop: 'pingpong',
    equip: [pulley([c - 80, sy + 36], 6), line([c - 80, sy + 36], [c - 80, G], 4), plates(40, 60, 18, 110, 3)],
    follow: [{ k: 'cable', from: [c - 80, sy + 36], at: 'wrist', side: 'R' }, { ...handle('wrist'), k: 'gripV', side: 'R' }],
  };
}
void rect;
