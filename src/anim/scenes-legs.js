import { plank, shoulderXFor } from './scenes-pull';
import { ANKLE_Y, G, P, wood, ball, cable, db, flatBench, handle, lever, line, pad, plate, plates, pt, pulley, rect, shoulderOf } from './kit';
import { SEG } from './skeleton';
import { flow } from './flow';

const rad = d => (d * Math.PI) / 180;
const HIP = [150, 111];
const FOOT = [150, ANKLE_Y];
const seatBase = (hip, backLen = 62) => [
  pad([hip[0] - 14, hip[1] + 6], [hip[0] + 36, hip[1] + 6], 10),
  pad([hip[0] - 14, hip[1] + 4], [hip[0] - 14, hip[1] - backLen], 10),
  line([hip[0] + 4, hip[1] + 12], [hip[0] + 4, G - 4], 4, '#334155'),
  rect(hip[0] - 30, G - 6, 100, 6, '#334155', 2),
];

// ---------------- Squats ----------------
// tool : barbell | front | smith | goblet | hack
export function squat({ tool = 'barbell' }) {
  const up = { hip: HIP, torso: -90 };
  if (tool === 'hack') {
    // dos sur le chariot, qui glisse sur un rail incliné DERRIÈRE le corps ; pieds sur la plateforme devant
    const mk = (hip, torso) => { const sh = shoulderOf(hip, torso); return P(hip, torso, { foot: [188, ANKLE_Y - 8], footBend: -1, hand: pt(sh, 8, -6), handBend: 1 }); };
    return {
      keys: [mk([148, 116], -118), mk([167, 151], -118)], trace: 'hip', loop: 'pingpong',
      equip: [line([174, 190], [65, -14], 4), rect(170, G - 8, 60, 8, '#334155', 2), plates(242, 40, 18, 110, 5)],
      follow: [{ k: 'seg', a: 'hip', b: 'shoulder', dx: -10, dy: 5, w: 10 }],
    };
  }
  const foot = tool === 'smith' ? [166, ANKLE_Y] : FOOT;
  const down = tool === 'front' ? { hip: [128, 150], torso: -72 } : tool === 'goblet' || tool === 'body' ? { hip: [128, 150], torso: -78 } : { hip: [128, 151], torso: -60 };
  const armPose = { barbell: [118, -70], front: [10, -140], smith: [118, -70], goblet: null, body: [10, 20] }; // body : bras tendus devant soi
  const mk = s => {
    const base = { foot, footBend: -1 };
    if (tool === 'goblet') {
      const sh = shoulderOf(s.hip, s.torso);
      return P(s.hip, s.torso, { ...base, hand: pt(sh, 14, 14), handBend: 1 });
    }
    return P(s.hip, s.torso, { ...base, arm: armPose[tool] });
  };
  const eq = tool === 'smith' ? [line([128, -20], [128, G], 3), line([180, -20], [180, G], 3)] : tool === 'goblet' || tool === 'body' ? [] : [line([96, 30], [96, G], 4), line([96, 30], [108, 30], 3, '#94a3b8')];
  const fol = tool === 'body' ? [] : tool === 'goblet' ? [{ k: 'db', at: 'wrist', r: 9, h: 90, dy: 2 }] : [{ k: 'plate', at: 'shoulder', r: 12, dx: tool === 'front' ? 8 : -3, dy: tool === 'front' ? 2 : -4 }];
  return { keys: [mk(up), mk(down)], trace: tool === 'goblet' ? 'wrist' : 'shoulder', loop: 'pingpong', equip: eq, follow: fol };
}

export function bulgarianSquat() {
  const mk = hip => P(hip, -90, { foot: [176, ANKLE_Y], footBend: -1, arm: [90, 90], farFoot: [62, 138], farToe: 172 }); // dessus du pied posé sur le banc
  return {
    keys: [mk([152, 114]), mk([138, 150])], trace: 'hip', loop: 'pingpong',
    equip: [pad([40, 148], [80, 148], 9), line([48, 153], [48, G], 3), line([72, 153], [72, G], 3)], follow: [db('wrist', 8)],
  };
}

export function wallSit() {
  const mk = dy => P([118, 152 + dy], -90, { foot: [160, ANKLE_Y], footBend: -1, arm: [90, 60] });
  return { keys: [mk(0), mk(3)], trace: false, loop: 'pingpong', equip: [rect(100, -20, 8, 220, '#334155', 2)], follow: [], hold: true };
}

// ---------------- Fentes et step-up ----------------
export function lunge({ barbell = false, body = false, bag = false }) {
  const mk = hipY => P([150, hipY], -90, { foot: [186, ANKLE_Y], footBend: -1, farFoot: [112, 190], arm: barbell ? [118, -70] : bag ? [64, -78] : [90, 90] });
  return {
    keys: [mk(118), mk(156)], trace: 'hip', loop: 'pingpong', equip: [],
    follow: body ? [] : bag ? [{ k: 'sack', end: true, at: 'shoulder', dx: -6, dy: -9 }] : barbell ? [{ k: 'plate', at: 'shoulder', r: 11, dx: -3, dy: -4 }] : [db('wrist', 8)],
  };
}

export function stepUp() {
  const box = 52;
  const top = G - box;
  const a = P([166, 128], -90, { foot: [190, top - 6], footBend: -1, farFoot: [150, ANKLE_Y], arm: [90, 90] });
  const b = P([188, top - 6 - 84], -90, { foot: [190, top - 6], footBend: -1, farFoot: [194, top - 40], arm: [90, 90] });
  return { keys: [a, b], trace: 'hip', loop: 'pingpong', equip: [wood(164, top, 70, box)], follow: [db('wrist', 8)] };
}

// ---------------- Presses à cuisses ----------------
export function legPress({ kind = 'horizontal', calf = false }) {
  if (kind === '45') {
    const hip = [120, 156];
    const torso = -135;
    // semelle à plat sur la plateforme (perpendiculaire au rail) ; mollets : le pied bascule et pousse la plateforme
    const mkP = (foot, toe = -135) => P(hip, torso, { foot, footBend: -1, hand: [hip[0] + 8, hip[1] - 12], handBend: 1, toe });
    const keys = calf ? [mkP([162, 100]), mkP([169, 93], -100)] : [mkP([146, 122]), mkP([172, 92])];
    return {
      keys, trace: 'ankle', loop: 'pingpong',
      equip: [line([98, 176], [236, 40], 5, '#475569'), pad([hip[0] - 22, hip[1] + 4], [shoulderOf(hip, torso)[0] - 20, shoulderOf(hip, torso)[1] - 2], 10), rect(80, G - 6, 180, 6, '#334155', 2)],
      follow: [{ k: 'tilt', at: 'toe', dx: 5, dy: 5 - 10, ang: 45, len: 58 }], // plateforme perpendiculaire au rail
    };
  }
  const hip = [104, 152];
  const torso = -116;
  const mkP = (foot, toe = -78) => P(hip, torso, { foot, footBend: -1, hand: [hip[0] + 10, hip[1] - 4], handBend: 1, toe });
  const keys = calf ? [mkP([180, 122], -88), mkP([180, 122], -36)] : [mkP([158, 118]), mkP([180, 118])];
  return {
    keys, trace: 'ankle', loop: 'pingpong',
    equip: [pad([hip[0] - 20, hip[1] + 6], [hip[0] + 24, hip[1] + 6], 10), pad([hip[0] - 20, hip[1] + 6], [hip[0] - 50, hip[1] - 34], 10), line([hip[0], hip[1] + 12], [hip[0], G - 4], 4, '#334155'), rect(70, G - 6, 190, 6, '#334155', 2), plates(250, 60, 18, 110, 4)],
    follow: [{ k: 'padAt', at: 'toe', dx: 3.5, dy: -18, w: 8, h: 54 }],
  };
}

// ---------------- Extensions / curls de jambes (machines) ----------------
export function legExtension() {
  const hip = [140, 150];
  const torso = -98;
  const sh = shoulderOf(hip, torso);
  const c = { torso, hand: [hip[0] + 9, hip[1] - 3], handBend: 1 };
  return {
    keys: [P(hip, torso, { ...c, leg: [0, 92], toe: 25 }), P(hip, torso, { ...c, leg: [0, 0], toe: -60 })], trace: 'ankle', loop: 'pingpong',
    equip: [...seatBase(hip, 66), pad([hip[0] + 4, hip[1] - 10], [hip[0] + 36, hip[1] - 10], 7, true), plates(86, 40, 18, 100, 4)],
    follow: [{ k: 'padAt', at: 'ankle', dx: 2, dy: -14, w: 8, h: 18 }],
    _sh: sh,
  };
}

export function legCurl({ lying = false }) {
  if (lying) {
    const hip = [188, 154];
    const c = { torso: 180, hand: [88, 160], handBend: -1 };
    return {
      supine: true,
      keys: [P(hip, 180, { ...c, leg: [0, 0], toe: 70 }), P(hip, 180, { ...c, leg: [0, -105], toe: -30 })], trace: 'ankle', loop: 'pingpong',
      equip: [pad([100, 168], [196, 168], 9), pad([196, 168], [236, 176], 9), line([112, 173], [112, G], 3), line([180, 173], [180, G], 3), plates(250, 80, 18, 100, 4)],
      follow: [{ k: 'padAt', at: 'ankle', dx: -8, dy: -14, w: 10, h: 12 }],
    };
  }
  const hip = [130, 150];
  const torso = -96;
  const c = { torso, hand: [hip[0] + 9, hip[1] - 3], handBend: 1 };
  return {
    keys: [P(hip, torso, { ...c, leg: [0, 0], toe: -60 }), P(hip, torso, { ...c, leg: [0, 100], toe: 15 })], trace: 'ankle', loop: 'pingpong',
    equip: [...seatBase(hip, 66), pad([hip[0] + 4, hip[1] - 10], [hip[0] + 36, hip[1] - 10], 7, true), plates(80, 40, 18, 100, 4)],
    follow: [{ k: 'padAt', at: 'ankle', dx: -6, dy: -8, w: 10, h: 16 }],
  };
}

// ---------------- Adducteurs / abducteurs (assis ; 5.2.1 : coussins du bon côté du genou, abducteurs vus de dos) ----------------
export function hipMachine({ adduct = true, back = false }) {
  const c = 160;
  const hy = 150;
  const mk = x => ({ c, hipY: hy, hand: [c + 30, hy - 6], handBend: 1, knee: [c + x, hy + 8] });
  const [open, closed] = [mk(46), mk(adduct ? 15 : 13)];
  const lat = adduct ? -12 : 12; // intérieur des genoux (on serre) / extérieur (on pousse)
  const seat = pad([c - 28, hy + 12], [c + 28, hy + 12], 10);
  const post = line([c, hy + 16], [c, G - 4], 4, '#334155');
  return {
    view: 'front', back, keys: adduct ? [open, closed] : [closed, open], trace: 'knee', loop: 'pingpong',
    // de dos : le dossier est retiré du dessin (il cacherait les fessiers), le siège passe devant les jambes
    equip: [...(back ? [] : [seat, pad([c - 14, hy - 62], [c + 14, hy - 62], 9, true)]), back ? { ...post, front: true } : post, ...(back ? [{ ...seat, front: true }] : []), rect(c - 50, G - 6, 100, 6, '#334155', 2), plates(40, 60, 18, 100, 3)],
    follow: [{ k: 'padAt', at: 'knee', lat, dy: -9, w: 9, h: 24 }],
  };
}

// ---------------- Mollets ----------------
export function calfRaise({ machine = false, seated = false }) {
  if (seated) {
    const hip = [124, 138];
    const mk = (ankleY, toe) => P(hip, -90, { foot: [166, ankleY], footBend: -1, arm: [90, 30], toe });
    return {
      keys: [mk(ANKLE_Y, 0), mk(ANKLE_Y - 12, 50)], trace: 'ankle', loop: 'pingpong',
      equip: [pad([hip[0] - 18, hip[1] + 6], [hip[0] + 24, hip[1] + 6], 10), line([hip[0], hip[1] + 12], [hip[0], G - 4], 4, '#334155'), rect(90, G - 6, 120, 6, '#334155', 2), pad([hip[0] + 24, hip[1] - 12], [hip[0] + 46, hip[1] - 12], 12, true)],
      follow: [{ k: 'padAt', at: 'knee', dx: -8, dy: -10, w: 22, h: 8 }],
    };
  }
  // la pointe du pied reste au sol : c'est le talon qui monte, et le corps avance à peine
  const mk = (dy, toe, dx = 0) => P([HIP[0] + dx, HIP[1] - dy], -90, { foot: [150 + dx, ANKLE_Y - dy], footBend: -1, arm: [90, 90], toe });
  return {
    keys: [mk(0, 0), mk(16, 62, 6)], trace: 'ankle', loop: 'pingpong',
    equip: machine ? [plates(240, 40, 18, 120, 4)] : [],
    follow: machine ? [{ k: 'padAt', at: 'shoulder', dx: -12, dy: -8, w: 24, h: 10 }] : [],
  };
}

// ---------------- Charnière de hanche (soulevés) ----------------
// Soulevés : les bras restent pendants sous l'épaule (handRel), le dos reste plat ; disques de 45 cm (rayon ≈ 20 px) posés au sol
export function deadlift({ kind = 'conventional' }) {
  const foot = kind === 'sumo' ? [156, ANKLE_Y] : FOOT;
  const top = P([150, 112], -90, { foot, footBend: -1, handRel: [3, 54], handBend: 1 });
  const cfg = {
    conventional: { hip: [118, 157], torso: -38, r: 19 },
    sumo: { hip: [140, 164], torso: -58, r: 19 },
    trap: { hip: [128, 150], torso: -56, r: 15 },
  }[kind];
  if (kind === 'rdl') {
    // 4.60.4 (Gabin : « la barre ne reste pas collée aux jambes, et l'angle des jambes rend l'équilibre impossible ») :
    // avant, genoux tendus PASSÉS derrière les chevilles et barre à 28 px des jambes. Positions calculées pour que :
    // genoux un peu fléchis, tibias presque verticaux (genou au-dessus du pied), hanches en arrière, barre posée contre
    // les cuisses puis le haut des tibias (main = devant de la jambe + épaisseur de la barre), bras un peu tirés en arrière.
    const rk = (hip, torso, hand) => P(hip, torso, { foot: FOOT, footBend: -1, hand, handBend: 1 });
    const keys = [rk([150, 112], -90, [153, 114]), rk([131.4, 116.5], -52, [145.7, 126.3]), rk([129, 119.4], -34, [154.3, 141])];
    keys.smooth = true;
    return { keys, trace: 'wrist', loop: 'pingpong', equip: [], follow: [plate('wrist', 17)] };
  }
  const bottom = P(cfg.hip, cfg.torso, { foot, footBend: -1, handRel: [3, 54], handBend: 1 });
  return { keys: [bottom, top], trace: 'wrist', loop: 'pingpong', equip: [], follow: [plate('wrist', cfg.r)] };
}

export function goodMorning() {
  const mk = (hip, torso) => P(hip, torso, { foot: FOOT, footBend: -1, arm: [118, -72] });
  return {
    keys: [mk(HIP, -90), mk([112, 119], -25)], trace: 'shoulder', loop: 'pingpong', equip: [],
    follow: [{ k: 'plate', at: 'shoulder', r: 11, dx: -3, dy: -4 }],
  };
}

// ---------------- Fessiers ----------------
export function hipThrust({ machine = false }) {
  // le haut du dos reste POSÉ sur le banc (les épaules servent de pivot), seules les hanches montent
  const mk = (hip, torso) => P(hip, torso, { foot: [172, ANKLE_Y], footBend: -1, hand: [hip[0] + 4, hip[1] - 8], handBend: 1 });
  const keys = [mk([138, 173], 219), mk([146, 139], 180)];
  const eq = [pad([62, 150], [108, 150], 10), line([70, 156], [70, G], 3), line([100, 156], [100, G], 3)];
  return {
    keys, trace: 'hip', loop: 'pingpong',
    equip: machine ? [...eq, plates(236, 60, 18, 110, 4)] : eq,
    follow: machine ? [{ k: 'padAt', at: 'hip', dx: -4, dy: -14, w: 10, h: 16 }, cable([245, 60], 'hip')] : [plate('hip', 12)],
  };
}

export function gluteBridge() {
  const mk = (hip, torso, neck = 0) => P(hip, torso, { foot: [176, ANKLE_Y], footBend: -1, arm: [0, 0], neck }); // la tête reste posée au sol
  return { keys: [mk([146, 191], 180), mk([136, 155], 133, 47)], trace: 'hip', loop: 'pingpong', equip: [], follow: [] };
}

export function gluteKickback() {
  const hip = [124, 112];
  const torso = -48;
  const sh = shoulderOf(hip, torso);
  const mk = foot => P(hip, torso, { foot, footBend: -1, farFoot: [128, ANKLE_Y], hand: pt(sh, 30, 8), handBend: 1 });
  return {
    keys: [mk([150, 168]), { ...mk([52, 153]), toe: 68 }], trace: 'ankle', loop: 'pingpong',
    equip: [pulley([238, 190], 6), plates(236, 60, 18, 110, 3), line([189, 82], [232, 82], 4), line([232, 82], [232, G], 4)], hands: 'grip',
    follow: [cable([238, 190], 'ankle'), { k: 'padAt', at: 'ankle', dx: -4, dy: -3, w: 10, h: 8 }],
  };
}

export function multiHip() {
  const hip = [150, 108];
  const sh = shoulderOf(hip, -90);
  const mk = foot => P(hip, -90, { foot, footBend: -1, farFoot: [150, ANKLE_Y], hand: pt(sh, 22, 34), handBend: 1 });
  return {
    hands: 'grip', keys: [mk([156, 190]), { ...mk([104, 176]), toe: 45 }], trace: 'ankle', loop: 'pingpong',
    equip: [pad([hip[0] + 13, hip[1] - 4], [hip[0] + 25, hip[1] - 4], 10), line([hip[0] + 22, sh[1] + 34], [hip[0] + 22, G - 6], 4), rect(110, G - 6, 120, 6, '#334155', 2), plates(232, 60, 18, 110, 3)],
    follow: [{ k: 'padAt', at: 'ankle', dx: -6, dy: -8, w: 8, h: 14 }],
  };
}

// ---------------- Wall ball, burpees, mountain climbers ----------------
export function wallBall() {
  const sh0 = shoulderOf([128, 151], -66);
  const down = P([128, 151], -66, { foot: FOOT, footBend: -1, hand: pt(sh0, 14, 8), handBend: 1 });
  const sh1 = shoulderOf(HIP, -90);
  const up = P(HIP, -90, { foot: FOOT, footBend: -1, hand: pt(sh1, 14, -52), handBend: 1 });
  return {
    keys: [down, up], trace: 'wrist', loop: 'pingpong',
    equip: [rect(226, -24, 6, 224, '#4b5563', 2), { k: 'circle', c: [226, -8], r: 8, stroke: '#fbbf24', w: 2 }],
    follow: [ball('wrist', 9)],
  };
}

export function burpee() {
  const ankle = [70, 190];
  const handX = shoulderXFor(ankle, 142);
  const plankUp = plank(ankle, [handX, 142], { hand: [handX, 196], handBend: 1 });
  const plankDown = plank(ankle, [shoulderXFor(ankle, 172), 172], { hand: [handX, 196], handBend: 1 });
  const stand = P([150, 112], -90, { foot: FOOT, footBend: -1, arm: [90, 90] });
  const land = P([150, 112], -90, { foot: FOOT, footBend: -1, arm: [10, 10] }); // réception : les bras redescendent par l'avant
  const rise = P([136, 130], -60, { foot: [154, ANKLE_Y], footBend: -1, arm: [0, 0] }); // remontée : les bras passent par l'avant avant de monter
  const squat = P([124, 150], -20, { foot: [158, ANKLE_Y], footBend: -1, hand: [166, 188], handBend: 1 });
  const reach = P([132, 138], -45, { foot: [154, ANKLE_Y], footBend: -1, hand: [166, 156], handBend: 1 });
  const jump = P([150, 90], -90, { foot: [150, 166], footBend: -1, arm: [-80, -85] });
  return { keys: flow([[0, stand], [0.3, stand], [0.65, reach], [0.95, squat], [1.35, plankUp], [1.8, plankDown], [2, plankDown], [2.45, plankUp], [2.9, squat], [3.2, rise], [3.5, jump], [3.85, land], [4.3, stand], [4.5, stand]], 110), steps: { stand, reach, squat, plankUp, plankDown }, trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

/** Burpee saut en longueur (HYROX) : au sol, puis saut vers l'avant pieds joints. */
export function burpeeBroadJump() {
  const X = -50; const mv = (p, d) => { const o = { ...p }; ['hip', 'foot', 'hand', 'farFoot'].forEach(k => { if (o[k]) o[k] = [o[k][0] + d, o[k][1]]; }); return o; };
  const s = burpee().steps; const [stand, reach, squat, plankUp, plankDown] = [s.stand, s.reach, s.squat, s.plankUp, s.plankDown].map(p => mv(p, X));
  const load = P([130 + X, 146], -58, { foot: [152 + X, ANKLE_Y], footBend: -1, arm: [150, 150], raw: true });
  const take = P([166 + X, 106], -64, { foot: [158 + X, 184], footBend: -1, arm: [-30, -36], toe: 62, raw: true });
  const fly = P([200 + X, 98], -72, { foot: [224 + X, 152], footBend: -1, arm: [4, 4], toe: 10, raw: true });
  const land = P([214 + X, 146], -60, { foot: [238 + X, ANKLE_Y], footBend: -1, arm: [20, 24], raw: true });
  const end = mv(stand, 88);
  return { keys: flow([[0, stand], [0.3, stand], [0.6, reach], [0.9, squat], [1.3, plankUp], [1.7, plankDown], [1.9, plankDown], [2.35, plankUp], [2.8, squat], [3.2, load], [3.45, take], [3.75, fly], [4.1, land], [4.8, end], [5.1, end]], 120), trace: 'hip', loop: 'cycle', equip: [], follow: [] };
}

export function mountainClimber() {
  const ankle = [70, 190];
  const handX = shoulderXFor(ankle, 142);
  const base = plank(ankle, [handX, 142], { hand: [handX, 196], handBend: 1 });
  const a = { ...base, foot: [66, 188], footBend: -1, farFoot: [150, 168], leg: undefined };
  const b = { ...base, foot: [150, 168], footBend: -1, farFoot: [66, 188], leg: undefined };
  return { keys: [a, b], trace: 'ankle', loop: 'pingpong', equip: [], follow: [] };
}
void db; void flatBench; void handle; void lever; void line; void plate; void plates; void rect; void SEG; void rad;
