import { useId } from 'react';
import { musclesOf } from './muscles';
import { currentLook, lookFor } from './avatar';
import { REST, drawFront, drawSide, drawTop } from './figureDraw';
import { fixed, follow, hbar, hexbar, isBehind, loopFront } from './gearDraw';
import { esc } from './svg';
import { ik, poseAt, SEG, solveFront, solvePose, solveTop, tracePath, traceFront, traceTop } from './skeleton';

// Une scène à un instant donné : décor (machine, banc…), personnage habillé, muscles (rouges, selon l'effort), charge, trajet.
// scene = { keys:[poses], trace:'wrist'|'ankle'|…, equip:[éléments fixes], follow:[éléments liés au corps] }
// 4.68 (demande de Gabin) : nouveau style. Le dessin est du TEXTE SVG : personnage = figureDraw.js (+ headDraw.js, bodyShapes.js),
// décor et charges = gearDraw.js ; ce fichier ne fait qu'assembler les morceaux dans le bon ordre.
// Options d'une scène pour le dessin : hands / farHands ('grip' | 'open' | 'flat', sinon déduit), round (dos rond, en unités),
// hang (jambes pendantes, vue de face / dos), barOver (vue de dos : barre devant le dos).

const TRACE = '#ffd34d';
const BAD = { shirt: '#b4233c', shirtFar: '#6d1424', trim: '#ffd1d8' }; // erreur fréquente : maillot rouge
const rNum = n => Math.round(n * 100) / 100;

// Cadrage automatique : la scène remplit l'image (personnage, machine et trajet compris), sans bouger d'une image à l'autre.
const BOXES = new WeakMap();
const VIEW_RATIO = 320 / 244;
function jointsOf(scene, pose) {
  if (scene.view === 'top') { const t = solveTop(pose); return [t.head, t.hipL, t.hipR, ...[t.L, t.R].flatMap(a => [a.shoulder, a.elbow, a.wrist])]; }
  if (scene.view === 'front') {
    const f = solveFront(pose);
    return [[f.headC[0], f.headC[1] - 6], ...[f.L, f.R].flatMap(a => (scene.noLegs ? [a.shoulder, a.elbow, a.wrist] : [a.shoulder, a.elbow, a.wrist, a.hip, a.knee, a.ankle]))];
  }
  const j = solvePose(pose);
  return [j.hip, j.shoulder, [j.headC[0] + (j.headC[0] - j.shoulder[0]) * 0.5, j.headC[1] + (j.headC[1] - j.shoulder[1]) * 0.6], j.elbow, j.wrist, j.fist, j.knee, j.ankle, j.toe, j.farElbow, j.farWrist, j.farKnee, j.farAnkle].filter(Boolean);
}
function equipPoints(scene) {
  const out = [];
  (scene.equip || []).forEach(e => {
    if (e.a) out.push(e.a, e.b);
    if (e.k === 'rect' || e.k === 'stack' || e.k === 'wood' || e.k === 'mat') out.push([e.x, e.y], [e.x + e.w, e.y + e.h]);
    if ((e.k === 'circle' || e.k === 'pulley' || e.k === 'swiss') && e.c) { const r = e.r || 6; out.push([e.c[0] - r, e.c[1] - r], [e.c[0] + r, e.c[1] + r]); }
  });
  (scene.follow || []).forEach(e => {
    if (e.from) out.push(e.from);
    if (e.pivot) out.push(e.pivot);
    if (e.a && e.b && Array.isArray(e.a)) out.push(e.a, e.b);
  });
  return out;
}
export function sceneBox(scene) {
  if (scene.box) return scene.box;
  if (BOXES.has(scene)) return BOXES.get(scene);
  const pts = [...equipPoints(scene)];
  for (let i = 0; i <= 8; i++) pts.push(...jointsOf(scene, poseAt(scene.keys, i / 8)));
  const xs = pts.map(p => p[0]);
  const ys = pts.map(p => p[1]);
  const m = 15;
  let x0 = Math.min(...xs) - m;
  let x1 = Math.max(...xs) + m;
  let y0 = Math.min(...ys) - m;
  let y1 = Math.max(...ys) + m;
  if (scene.view !== 'top') y1 = Math.max(y1, 208); // le sol reste visible
  let w = x1 - x0;
  let h = y1 - y0;
  if (w / h < VIEW_RATIO) { const nw = h * VIEW_RATIO; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / VIEW_RATIO; y0 -= nh - h; h = nh; }
  const box = [rNum(x0), rNum(y0), rNum(w), rNum(h)];
  BOXES.set(scene, box);
  return box;
}


const DEFS = '<linearGradient id="r2f-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a3d"/><stop offset="1" stop-color="#f0264f"/></linearGradient><linearGradient id="r2f-wd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8a56b"/><stop offset="1" stop-color="#a87442"/></linearGradient><radialGradient id="r2f-bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#2b303b"/><stop offset=".6" stop-color="#1c2027"/><stop offset="1" stop-color="#121419"/></radialGradient><linearGradient id="r2f-fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e333e"/><stop offset="1" stop-color="#171a20"/></linearGradient><radialGradient id="r2f-sh"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';

/** Motifs des habits et halo (boutique), une définition par motif et par couleur. Agrandis : le personnage est dessiné en unités. */
function patternDefs(L) {
  const T = 'patternUnits="userSpaceOnUse" patternTransform="scale(2.2)"';
  let s = (L.defs || []).map(({ id, kind, base, dark, light }) => {
    if (kind === 'stripes') return `<pattern id="${id}" ${T} width="8" height="6"><rect width="8" height="6" fill="${base}"/><rect width="8" height="2" fill="${light}"/></pattern>`;
    if (kind === 'check') return `<pattern id="${id}" ${T} width="8" height="8"><rect width="8" height="8" fill="${base}"/><rect width="4" height="4" fill="${dark}"/><rect x="4" y="4" width="4" height="4" fill="${dark}"/></pattern>`;
    if (kind === 'stars') return `<pattern id="${id}" ${T} width="12" height="12"><rect width="12" height="12" fill="${base}"/><path d="M3 1.4L3.6 2.8L5 2.9L3.9 3.8L4.3 5.2L3 4.4L1.7 5.2L2.1 3.8L1 2.9L2.4 2.8ZM9 7.4L9.6 8.8L11 8.9L9.9 9.8L10.3 11.2L9 10.4L7.7 11.2L8.1 9.8L7 8.9L8.4 8.8Z" fill="${light}"/></pattern>`;
    return `<pattern id="${id}" ${T} width="18" height="18"><rect width="18" height="18" fill="${base}"/><path d="M1 2Q5 0 7 3Q6 6 2 6Q-1 4 1 2ZM10 9Q15 7 17 11Q14 14 10 13Q8 11 10 9Z" fill="${dark}"/><path d="M9 1Q12 0 13 2.6Q11 4.4 8.6 3.4ZM2 11Q5 10 6 13Q4 16 1.4 15Q0 13 2 11ZM13 15Q16 14 17.6 16.4Q15 18 12.6 17Z" fill="${light}"/></pattern>`;
  }).join('');
  const a = L.items && L.items.aura;
  if (a) s += `<radialGradient id="r2f-aura-${a.id}"><stop offset="0" stop-color="${a.c}" stop-opacity=".5"/><stop offset=".6" stop-color="${a.c}" stop-opacity=".18"/><stop offset="1" stop-color="${a.c}" stop-opacity="0"/></radialGradient>`;
  return s;
}
const aura = (L, c, R) => (L.items && L.items.aura ? `<circle cx="${rNum(c[0])}" cy="${rNum(c[1])}" r="${R}" fill="url(#r2f-aura-${L.items.aura.id})"/>` : '');

function traceSvg(tr) {
  if (!tr || tr.length < 3) return '';
  const a = tr[tr.length - 1]; const b = tr[Math.max(0, tr.length - 4)]; const ang = (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI;
  return `<polyline points="${tr.map(q => q.map(rNum).join(',')).join(' ')}" fill="none" stroke="${TRACE}" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 5"/><circle cx="${rNum(tr[0][0])}" cy="${rNum(tr[0][1])}" r="3" fill="none" stroke="${TRACE}" stroke-width="1.5"/><polygon points="0,0 -8,-4 -8,4" fill="${TRACE}" transform="translate(${rNum(a[0])},${rNum(a[1])}) rotate(${rNum(ang)})"/>`;
}

const Stage = ({ scene, ghost, label, L, html, bare, fit }) => {
  // identifiants propres à CE dessin : sinon les dégradés sont pris dans une autre animation, invisible si elle est cachée
  const uid = useId().replace(/:/g, '');
  const own = s => s.replace(/(id="|url\(#)(r2f-[\w-]+)/g, `$1$2-${uid}`);
  const b = sceneBox(scene);
  const o = fit ? 900 : 2; // cadre à remplir : le décor déborde (rien n'est coupé, aucun bord visible)
  // 4.92 (G23 « Projecteur », choix de Gabin) : fond sombre, lumière derrière le personnage, reflet du néon au sol, contour éclairé
  const lit = !ghost && !bare;
  const cx = rNum(b[0] + b[2] / 2);
  const spot = `<radialGradient id="r2f-spot" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${rNum(b[1] + b[3] * 0.4)}" r="${rNum(Math.max(b[2], b[3]) * 0.62)}"><stop offset="0" stop-color="#30353a"/><stop offset="1" stop-color="#101112"/></radialGradient><radialGradient id="r2f-glow"><stop offset="0" stop-color="var(--neon,#c6ff3d)" stop-opacity=".34"/><stop offset="1" stop-color="var(--neon,#c6ff3d)" stop-opacity="0"/></radialGradient>`;
  const bg = !lit ? '' : `<g class="fig-bg"><rect x="${b[0] - o}" y="${b[1] - o}" width="${b[2] + 2 * o}" height="${b[3] + 2 * o}" fill="url(#r2f-spot)"/>${scene.view === 'top' ? '' : `<ellipse cx="${cx}" cy="202" rx="${rNum(b[2] * 0.42)}" ry="9" fill="url(#r2f-glow)"/>`}</g>`;
  return (
    <svg viewBox={b.join(' ')} preserveAspectRatio={fit || undefined} className={`w-full select-none ${fit ? 'h-full overflow-visible' : 'h-auto'}`} style={ghost ? { opacity: 0.3 } : undefined} aria-hidden={ghost ? true : undefined} role="img" aria-label={scene.title || label}
      dangerouslySetInnerHTML={{ __html: own(`<title>${esc(scene.title || label)}</title><defs>${DEFS}${lit ? spot : ''}${patternDefs(L)}</defs>${bg}${lit ? `<g class="fig-lit">${html}</g>` : html}`) }} />
  );
};
const groundShadow = (x, w, o = 0.8) => `<ellipse cx="${rNum(x)}" cy="202.5" rx="${rNum(w)}" ry="${rNum(Math.min(6, w * 0.13))}" fill="url(#r2f-sh)" opacity="${rNum(o)}"/>`;

/** Effort de chaque muscle (0 à 1) d'après les zones de la fiche. */
const ACT = { chest: ['chest'], shoulder: ['delt'], biceps: ['bic'], triceps: ['tri'], forearm: ['farm'], back: ['lat', 'trap'], core: ['core'], glutes: ['glute'], quads: ['quad'], hams: ['ham'], calves: ['calf'], abductors: ['gmed', 'glute'], adductors: ['addu'] };
function actsOf(muscles, effort, side = false) {
  const a = { chest: 0, delt: 0, bic: 0, tri: 0, farm: 0, lat: 0, trap: 0, core: 0, glute: 0, quad: 0, ham: 0, calf: 0, gmed: 0, addu: 0 };
  muscles.forEach(({ z, lvl }) => (ACT[z] || []).forEach(k => { a[k] = Math.max(a[k], Math.min(1, lvl * (0.2 + 0.8 * effort))); }));
  if (side) a.quad = Math.max(a.quad, a.addu); // de profil, l'intérieur de la cuisse ne se voit pas
  return a;
}

const HOLDING = ['plate', 'db', 'ball', 'handle', 'cable', 'lever', 'hbar', 'hexbar', 'sack', 'grip', 'gripV', 'strap', 'wheel', 'kb', 'band', 'trx', 'towel', 'lm', 'pack', 'stick'];
/** Main fermée sur une charge, posée au sol, ou détendue. */
function handOf(scene, wrist) {
  if (scene.hands) return scene.hands;
  if ((scene.follow || []).some(e => HOLDING.includes(e.k) && (!e.at || e.at === 'wrist' || e.at === 'bar' || e.at === 'fist'))) return 'grip';
  if (wrist && wrist[1] > 187) return 'flat';
  return 'open';
}
// sens de pliage du coude sur toute la scène (+1 = avant-bras vers l'avant) : le biceps reste du bon côté, même bras tendu
const SIGNS = new WeakMap();
const bendOf = (j, m) => { const a = [j.elbow[0] - j.shoulder[0], j.elbow[1] - j.shoulder[1]]; const b = [j.wrist[0] - j.elbow[0], j.wrist[1] - j.elbow[1]]; return (-(a[0] * b[1] - a[1] * b[0]) * m) / (SEG.uarm * SEG.farm); };
function armSignOf(scene, j) {
  const m = scene.supine ? -1 : 1; const now = bendOf(j, m);
  if (Math.abs(now) > 0.17) return now > 0 ? 1 : -1;
  if (!SIGNS.has(scene)) { let best = 0; for (let i = 0; i <= 8; i++) { const v = bendOf(solvePose(poseAt(scene.keys, i / 8)), m); if (Math.abs(v) > Math.abs(best)) best = v; } SIGNS.set(scene, best < -0.05 ? -1 : 1); }
  return SIGNS.get(scene);
}

// épaisseur du corps : un genou, un bassin ou un dos posé au sol repose DESSUS (les articulations sont au centre du membre)
const THICK = { knee: 5.5, farKnee: 5.5, hip: 12, shoulder: 8.5, elbow: 4, farElbow: 4 };
function rest(j) {
  const o = { ...j };
  Object.entries(THICK).forEach(([k, t]) => { if (o[k] && o[k][1] > 200 - t) o[k] = [o[k][0], 200 - t]; });
  return o;
}

function sideHtml({ scene, pose, tr, muscles, ghost, L, effort, br }) {
  const j = rest(solvePose(pose));
  const fol = ghost ? [] : scene.follow || [];
  const farHand = !j.farElbow && scene.farHand ? ik(j.shoulder, scene.farHand, SEG.uarm, SEG.farm, 1) : null;
  const hand = handOf(scene, j.wrist);
  const farWrist = j.farWrist || (farHand && farHand.end) || j.wrist;
  const farMode = scene.farHands || (j.farElbow || farHand ? (farWrist[1] > 187 ? 'flat' : 'open') : hand);
  const atFist = fol.some(e => e.at === 'fist');
  const d = drawSide({ L, j, pose, supine: !!scene.supine, act: actsOf(muscles, effort, true), br, hand: atFist ? 'fist' : hand, fist: j.fist, farHandMode: atFist ? 'none' : farMode, farHand, armSign: armSignOf(scene, j), round: pose.round || 0, shut: false });
  const low = [j.hip, j.shoulder, j.knee, j.ankle, j.toe, j.farAnkle].filter(Boolean); const x0 = Math.min(...low.map(p => p[0])); const x1 = Math.max(...low.map(p => p[0])); const hgt = 200 - Math.max(...low.map(p => p[1]));
  let s = '';
  if (!ghost) s += (scene.noFloor ? '' : groundShadow((x0 + x1) / 2, Math.max(26, (x1 - x0) / 2 + 12) * (1 - Math.min(0.35, hgt / 300)), Math.max(0.35, 0.95 - hgt / 130))) + (scene.equip || []).filter(e => !e.front).map(fixed).join('');
  s += traceSvg(tr) + (ghost ? '' : aura(L, [(j.hip[0] + j.shoulder[0]) / 2, (j.hip[1] + j.shoulder[1]) / 2], 62)) + d.back;
  s += fol.filter(isBehind).map(e => follow(e, j)).join('') + d.arm;
  const front = fol.filter(e => !isBehind(e)); const covers = front.some(e => ['plate', 'db', 'ball'].includes(e.k));
  s += covers ? d.fist + front.map(e => follow(e, j)).join('') : front.map(e => follow(e, j)).join('') + d.fist;
  return s + (ghost ? '' : (scene.equip || []).filter(e => e.front).map(fixed).join(''));
}

/** Point fixe du décor (poulie, ancrage) exprimé dans le repère du personnage penché : il ne bouge pas à l'écran. */
function unlean(p, f, pose, scene) {
  const spin = (q, c, deg) => { const o = (deg * Math.PI) / 180; const [x, y] = [q[0] - c[0], q[1] - c[1]]; return [c[0] + x * Math.cos(o) - y * Math.sin(o), c[1] + x * Math.sin(o) + y * Math.cos(o)]; };
  if (scene.turn) { const [a, x, y] = scene.turn; return spin([p[0], p[1] - y], [x, 197], -a); }
  return pose.lean ? spin(p, [f.c, f.hy], -pose.lean) : p;
}

function frontHtml({ scene, pose, traces, muscles, ghost, L, effort, br }) {
  const f = solveFront(pose); const back = !!scene.back; const sides = [f.L, f.R]; const fol = ghost ? [] : (scene.follow || []).map(e => (e.k === 'handle' ? { ...e, k: 'grip' } : e));
  const hand = handOf(scene, scene.noLegs ? null : f.R.wrist);
  const d = drawFront({ L, f, pose, back, act: actsOf(muscles, effort), br, hand, noLegs: scene.noLegs, shorts: scene.shorts, noHead: scene.noHead, hang: scene.heel ? 'heel' : !!scene.hang, foreOver: scene.foreOver === undefined ? !back : scene.foreOver, gripFront: hand !== 'open' });
  const bars = fol.filter(e => e.k === 'hbar' || e.k === 'hexbar' || e.k === 'loop'); const barBehind = scene.barBack || (back && !scene.barOver && bars.length && f.R[bars[0].at || 'wrist'][1] > f.R.shoulder[1] + 12); // barBack : barre sur le dos, vue de face
  const barS = bars.map(e => (e.k === 'hexbar' ? hexbar : e.k === 'loop' ? loopFront : hbar)(e, f.L, f.R)).join('');
  const each = (e, fn) => sides.map((sd, k) => {
    if ((e.side === 'R' && k === 0) || (e.side === 'L' && k === 1)) return '';
    const m = x => (k === 0 ? 2 * f.c - x : x); // la gauche est le miroir de la droite
    if (e.k === 'padAt' && e.lat !== undefined) return fn({ ...e, dx: (k === 0 ? -e.lat : e.lat) - e.w / 2 }, sd); // coussin symétrique : lat > 0 = extérieur du genou
    return fn(e.from ? { ...e, from: unlean([e.fix ? e.from[0] : m(e.from[0]), e.from[1]], f, pose, scene) } : e.pivot ? { ...e, pivot: [m(e.pivot[0]), e.pivot[1]] } : e, sd);
  }).join('');
  const others = fol.filter(e => !bars.includes(e)); const behind = others.filter(e => isBehind(e) && !e.under).map(e => each(e, follow)).join(''); const front = others.filter(e => !isBehind(e));
  if (pose.tilt) d.head = `<g transform="rotate(${rNum(pose.tilt)} ${rNum(f.headC[0])} ${rNum(f.headC[1] + 14)})">${d.head}</g>`; // tête inclinée sur le côté (4.69)
  const covers = e => ['plate', 'db', 'ball'].includes(e.k) && e.h === undefined;
  let s = '';
  if (scene.turn) { // personnage de face couché sur le côté ou penché d'un bloc : ses charges tournent avec lui
    const body = d.legs + d.body + d.head + barS + behind + d.arms + front.filter(e => !covers(e)).map(e => each(e, follow)).join('') + d.hands + front.filter(covers).map(e => each(e, follow)).join(''); const [a, x, y] = scene.turn;
    return (ghost ? '' : (scene.equip || []).filter(e => !e.front).map(fixed).join('') + (Math.abs(a) > 45 ? groundShadow(x + 78, 78) : groundShadow(x, 42))) + traces.map(traceSvg).join('').replace(/^(.+)$/, `<g transform="translate(0 ${y}) rotate(${a} ${x} 197)">$1</g>`) + `<g transform="translate(0 ${y}) rotate(${a} ${x} 197)">${body}</g>` + (ghost ? '' : (scene.equip || []).filter(e => e.front).map(fixed).join(''));
  }
  if (!ghost && !scene.noFloor) s += groundShadow(f.c, 42);
  if (!ghost) s += (scene.equip || []).filter(e => !e.front).map(fixed).join('');
  // lean (4.69) : buste incliné sur le côté, autour du bassin (flexion latérale, windmill) ; les jambes ne bougent pas
  const lean = pose.lean || 0; const g0 = lean ? `<g transform="rotate(${rNum(lean)} ${rNum(f.c)} ${rNum(f.hy)})">` : ''; const g1 = lean ? '</g>' : '';
  // rear (4.78) : à quatre pattes, vu de derrière : les jambes et le bassin sont les plus proches de nous, puis le dos, la tête et les bras
  if (scene.rear) return s + traces.map(traceSvg).join('') + d.arms + d.hands + d.head + d.body + d.legs;
  s += (lean || scene.leans ? '' : traces.map(traceSvg).join('')) + (ghost ? '' : aura(L, [f.c + f.shift, (f.sy + f.hy) / 2], 68)) + (barBehind ? g0 + barS + g1 : '') + d.legs + g0;
  s += others.filter(e => e.under && isBehind(e)).map(e => each(e, follow)).join(''); // under : câble ou élastique accroché derrière la personne
  const headOver = scene.headOver ? d.head : ''; // main derrière la tête (4.79) : la tête passe devant le bras
  if (back) s += d.head + d.body; else s += d.body + (headOver ? '' : d.head);
  s += (barBehind ? '' : barS) + behind + d.arms + front.filter(e => !covers(e)).map(e => each(e, follow)).join('') + d.hands + headOver + front.filter(covers).map(e => each(e, follow)).join('');
  return s + g1 + (ghost ? '' : (scene.equip || []).filter(e => e.front).map(fixed).join(''));
}

function topHtml({ scene, pose, traces, muscles, ghost, L, effort, br }) {
  const t = solveTop(pose); const tw = pose.twist || 0; const th = (tw * Math.PI) / 180; const axis = 56; const fol = ghost ? [] : scene.follow || [];
  const two = e => follow(e, t) + (e.both ? follow({ ...e, ...(e.from ? { from: [2 * t.c - e.from[0], e.from[1]] } : {}) }, { ...t.L, c: t.c }) : ''); // both (5.4) : une poignée dans chaque main
  let s = ghost ? '' : (scene.equip || []).map(fixed).join('');
  // deux axes : gris = bassin (fixe), bleu = épaules (elles tournent)
  if (!ghost) s += `<path d="M${t.c - 52} ${t.s0[1]}H${t.c + 52}" stroke="#7b8494" stroke-width="1" stroke-dasharray="3 3"/><path d="M${rNum(t.s0[0] - Math.cos(th) * axis)} ${rNum(t.s0[1] - Math.sin(th) * axis)}L${rNum(t.s0[0] + Math.cos(th) * axis)} ${rNum(t.s0[1] + Math.sin(th) * axis)}" stroke="#38bdf8" stroke-width="1.6"/>`;
  s += traces.map(traceSvg).join('') + (ghost ? '' : aura(L, [t.c, t.y], 52)) + fol.filter(isBehind).map(two).join('');
  s += drawTop({ L, t, th: tw, legs: scene.legs, act: actsOf(muscles, effort), br, hand: handOf(scene, null) });
  return s + fol.filter(e => !isBehind(e)).map(two).join('');
}

/** bare : sans fond ni sol ; fit : remplit son cadre (preserveAspectRatio) ; muscles : zones imposées [{ z, lvl }].
 *  breath = { i: bouche ouverte, e: lèvres serrées, lung: poumons pleins } (skeleton.js, breathAt) ; absent = bouche fermée. */
export function Figure({ scene, pose, showTrace = false, muscleText = '', ghost = false, bad = false, effort = 0.8, showMuscles = true, avatar = null, breath = null, muscles: given = null, bare = false, fit = '' }) {
  const look = avatar ? lookFor(avatar) : currentLook();
  const L = bad ? { ...look, ...BAD } : look;
  const muscles = given || (muscleText && !ghost && showMuscles ? musclesOf(muscleText) : []);
  const withTrace = showTrace && !ghost && scene.trace !== false;
  const common = { scene, pose, muscles, ghost, L, effort, br: breath || REST };
  if (scene.view === 'top') return <Stage bare={bare} fit={fit} L={L} scene={scene} ghost={ghost} label="Animation du mouvement (vue de dessus)" html={topHtml({ ...common, traces: withTrace ? traceTop(scene.keys) : [] })} />;
  if (scene.view === 'front') return <Stage bare={bare} fit={fit} L={L} scene={scene} ghost={ghost} label="Animation du mouvement" html={frontHtml({ ...common, traces: withTrace ? traceFront(scene.keys, scene.trace || 'wrist') : [] })} />;
  return <Stage bare={bare} fit={fit} L={L} scene={scene} ghost={ghost} label="Animation du mouvement" html={sideHtml({ ...common, tr: withTrace ? tracePath(scene.keys, scene.trace || 'wrist') : null })} />;
}
