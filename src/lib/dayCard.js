// Affiche de la journée (Journal) : TOUTE la séance sur un seul écran, partageable en image (Gabin, 26/12/2026 :
// « bah tiens, regarde ce que j'ai fait aujourd'hui, clac, on envoie un screen »).
// 1. dayCardData(jour) : ce qu'il faut dire (pur) ; 2. layoutDayCard(data, …) : une liste de formes simples (rect, texte, ellipse, tracé).
// Ces formes sont dessinées à l'identique à l'écran (SVG, components/DayCard.jsx) et dans l'image envoyée (canvas, drawDayCard) :
// ce qu'on voit est exactement ce qu'on partage. Jamais de poids du corps ni de note ; le prénom y est, à la demande de Gabin (4.94).
// 4.94 (R1 choisi par Gabin) : le grand rond de l'accueil, muscles du jour allumés, chiffres autour, exercices en petites cartes.
import { NAME_RATIO } from './brand';
import { BODY_H, BODY_W } from './bodyImage';
import { muscleNames } from '../coach/muscleNames';
import { fineGroupOf, secondGroupOf } from '../data/muscles';
import { sportMusclesOf } from '../data/sportMuscles';
import { stripEmoji } from '../jsx/jsx-runtime';
import { assistText } from './assist';
import { inOrder } from './entryOrder';
import { cardioHasElevation } from './calories';
import { entryKm, isStartEntry, isTimedQuest } from './quests';
import { hasSides, isPlank } from './unilateral';
import { entryAssists, entryLoads, entryTonnage, fmtLoads, isMixed } from './setLoads';

export const CARD_W = 1000;
const NB = '\u00a0';
const n1 = x => String(Math.round((Number(x) || 0) * 10) / 10).replace('.', ',');
const big = x => String(Math.round(Number(x) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
const plural = (n, one, many) => (n > 1 ? many : one);
const minutes = m => { const t = Math.round(Number(m) || 0); return t >= 60 ? `${Math.floor(t / 60)}${NB}h${t % 60 ? NB + String(t % 60).padStart(2, '0') : ''}` : `${t}${NB}min`; };

/** « 4 × 10 », « 6 · 6 · 4 », « 10 séries · 95 reps » (trop de séries différentes pour tout écrire). */
export function setsText(sets, timed) {
  const u = timed ? `${NB}s` : '';
  if (!sets.length) return '';
  if (new Set(sets).size === 1) return `${sets.length}${NB}×${NB}${sets[0]}${u}`;
  if (sets.length <= 6) return `${sets.join('-')}${u}`;
  const total = sets.reduce((a, b) => a + b, 0);
  return `${sets.length}${NB}séries · ${total}${NB}${timed ? 's' : 'reps'}`;
}

/** Planche avec les côtés : « 45 s · droite 30 s · gauche 30 s ». */
function plankText(sets, zones) {
  const of = z => sets.filter((_, i) => (z === 'center' ? zones[i] !== 'right' && zones[i] !== 'left' : zones[i] === z));
  return [['', of('center')], [`droite${NB}`, of('right')], [`gauche${NB}`, of('left')]].filter(([, l]) => l.length)
    .map(([w, l]) => w + (l.length === 1 ? `${l[0]}${NB}s` : setsText(l, true))).join(' · ');
}

/** Planche avec les côtés : le centre en grand, le reste à côté. */
const splitPlank = t => { const [main, ...rest] = t.split(' · '); return { main, sub: rest.join(' · ') }; };

function loadText(quest, entry) {
  if (quest.unit === 'kg') {
    const loads = entryLoads(entry);
    if (!isMixed(loads)) return Number(entry.value) > 0 ? fmtLoads([entry.value]) : '';
    return new Set(loads).size === 2 ? fmtLoads(loads) : `${n1(Math.min(...loads))} à ${n1(Math.max(...loads))}${NB}kg`;
  }
  if (isTimedQuest(quest)) return '';
  const a = entryAssists(entry);
  if (isMixed(a)) return `${assistText(Math.max(...a))} → ${assistText(Math.min(...a))}`;
  return a[0] ? assistText(a[0]) : '';
}

function cardioText(quest, entry) {
  const km = entryKm({ ...entry, quest });
  const min = Number(entry.durationMin) || (quest.unit === 'min' ? Number(entry.value) : 0);
  const out = [];
  if (km > 0) out.push(`${n1(km)}${NB}km`);
  if (min > 0) out.push(minutes(min));
  if (!out.length) out.push(`${n1(entry.value)}${NB}${quest.unit}`);
  if (cardioHasElevation(quest.cardioMode) && Number(entry.elevationM) > 0) out.push(`${big(entry.elevationM)}${NB}m D+`);
  return out.join(' · ');
}

const FOCUS = { 'Course & Cardio': 'Cardio', 'Volley-ball': 'Volley', Hanches: 'Adducteurs' };

/** Tout ce que l'affiche doit dire d'un jour du Journal ({ date, totalKcal, totalSets, totalReps, items }). */
export function dayCardData(day) {
  const real = day.items.filter(x => !isStartEntry(x.entry));
  const items = inOrder(real.length ? real : day.items);
  const main = {}; const second = {}; const focus = {};
  const row = ({ entry, quest, setsArr, comparison }) => {
    const cardio = quest.type === 'cardio';
    const g = fineGroupOf(quest);
    const sides = !cardio && isPlank(quest) && hasSides(entry.setZones) && entry.setZones.length === setsArr.length;
    if (cardio) {
      main['Cœur'] = 1;
      Object.entries(sportMusclesOf(quest)).forEach(([m, w]) => { (w >= 0.5 ? main : second)[m] = 1; });
    } else {
      main[g] = 1;
      const s = secondGroupOf(quest);
      if (s) second[s] = 1;
      if (sides) main.Obliques = 1;
    }
    focus[g] = (focus[g] || 0) + (cardio ? 3 : setsArr.length);
    const inCircuit = !!(entry.circuit && entry.circuit.id);
    const same = new Set(setsArr).size === 1;
    const timed = isTimedQuest(quest);
    // dans un circuit, le nombre de tours est déjà écrit au-dessus : une seule valeur par tour suffit
    const sets = cardio ? '' : sides ? plankText(setsArr, entry.setZones) : inCircuit && same ? `${setsArr[0]}${NB}${timed ? 's' : 'reps'}` : setsText(setsArr, timed);
    return {
      name: stripEmoji(String(quest.name || '')).replace(/\s*\(en secondes\)/i, '').trim(),
      result: cardio ? cardioText(quest, entry) : [sets, loadText(quest, entry)].filter(Boolean).join(' · '),
      ...(cardio ? { main: cardioText(quest, entry), sub: '' } : sides ? splitPlank(sets) : { main: loadText(quest, entry) || sets, sub: loadText(quest, entry) ? sets : '' }),
      gain: comparison.isFirst ? '' : comparison.short || '',
      first: !!comparison.isFirst,
      goal: !!comparison.goalBeaten,
    };
  };
  const blocks = []; const circuits = {};
  items.forEach(x => {
    const c = x.entry.circuit;
    if (c && c.id) {
      if (!circuits[c.id]) { circuits[c.id] = { title: `Circuit · ${c.rounds}${NB}tours${c.min ? ` · ${minutes(c.min)}` : ''}`, list: [] }; blocks.push(circuits[c.id]); }
      circuits[c.id].list.push([Number(c.pos) || 0, row(x)]);
    } else {
      // ordre de réalisation : un nouveau bloc seulement quand on change de genre (musculation, cardio, circuit)
      const kind = x.quest.type === 'cardio' ? 'Cardio et sport' : 'Exercices';
      const last = blocks[blocks.length - 1];
      if (last && last.title === kind) last.rows.push(row(x)); else blocks.push({ title: kind, rows: [row(x)] });
    }
  });
  blocks.filter(b => b.list).forEach(b => { b.rows = b.list.sort((a, z) => a[0] - z[0]).map(x => x[1]); delete b.list; });
  if (blocks.length && !Object.keys(circuits).length && (blocks.length === 1 || blocks[0].title === 'Exercices')) blocks[0].title = ''; // le premier bloc se passe de titre

  const kg = items.reduce((s, x) => s + (x.quest.type === 'strength' && x.quest.unit === 'kg' ? entryTonnage(x.entry) : 0), 0);
  const km = items.reduce((s, x) => s + entryKm({ ...x.entry, quest: x.quest }), 0);
  const min = items.reduce((s, x) => s + (x.quest.type === 'cardio' ? Number(x.entry.durationMin) || (x.quest.unit === 'min' ? Number(x.entry.value) || 0 : 0) : 0), 0);
  const stats = [
    day.totalKcal > 0 && [big(day.totalKcal), 'kcal'],
    day.totalSets > 0 && [big(day.totalSets), plural(day.totalSets, 'série', 'séries')],
    kg > 0 && [big(kg), 'kg soulevés'],
    km > 0 && [n1(km), 'km'],
    day.totalReps > 0 && [big(day.totalReps), 'répétitions'],
    min > 0 && [minutes(min), 'de cardio'],
  ].filter(Boolean).slice(0, 4);

  const d = new Date(`${day.date}T12:00:00`);
  const fr = o => d.toLocaleDateString('fr-FR', o);
  const rows = blocks.flatMap(b => b.rows);
  const up = rows.filter(r => r.gain).length;
  const goals = rows.filter(r => r.goal).length;
  return {
    date: day.date,
    weekday: fr({ weekday: 'long' }),
    day: fr({ day: 'numeric', month: 'long' }),
    focus: Object.entries(focus).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => FOCUS[g] || g).join(' · '),
    wins: [up && `${up} progrès`, goals && `${goals} ${plural(goals, 'objectif atteint', 'objectifs atteints')}`].filter(Boolean).join(' · '),
    main: Object.keys(main),
    second: Object.keys(second).filter(m => !main[m]),
    stats,
    blocks,
    count: rows.length,
  };
}

/** Coupe un texte trop long : d'abord sans les parenthèses, puis avec « … ». */
export function fitText(text, max, size, weight, measure) {
  if (measure(text, size, weight) <= max) return text;
  let t = text.replace(/\s*\([^)]*\)/g, '').trim() || text;
  if (measure(t, size, weight) <= max) return t;
  while (t.length > 3 && measure(`${t}…`, size, weight) > max) t = t.slice(0, -1).trimEnd();
  return `${t}…`;
}
/** Réduit la taille d'un texte pour qu'il tienne en largeur (jamais sous `min`). */
const shrink = (text, max, size, weight, measure, min = 20) => { const w = measure(text, size, weight); return w <= max ? size : Math.max(min, Math.floor((size * max) / w)); };

const HEART = 'M12 20.8S3.2 15.6 3.2 9.2c0-2.8 2.1-4.9 4.7-4.9 1.8 0 3.2 1 4.1 2.4.9-1.4 2.3-2.4 4.1-2.4 2.6 0 4.7 2.1 4.7 4.9 0 6.4-8.8 11.6-8.8 11.6Z';

/** Silhouette face + dos (repère 220 × 180 de MuscleBodyMap) posée en x, y avec une largeur w. */
function body(out, data, maps, C, x, y, w) {
  const k = w / 220;
  const main = new Set(data.main); const second = new Set(data.second);
  const e = (cx, cy, rx, ry, fill, o) => out.push({ t: 'ellipse', x: x + cx * k, y: y + cy * k, rx: rx * k, ry: ry * k, fill, o });
  [55, 165].forEach(cx => { e(cx, 16, 11, 11, C.text, 0.28); out.push({ t: 'rect', x: x + (cx - 9) * k, y: y + 28 * k, w: 18 * k, h: 8 * k, r: 3 * k, fill: C.text, o: 0.28 }); });
  maps.forEach(map => Object.entries(map).forEach(([m, list]) => list.forEach(([cx, cy, rx, ry]) => {
    const on = main.has(m); const half = second.has(m);
    e(cx, cy, rx, ry, on || half ? C.accent : C.text, on ? 1 : half ? 0.5 : 0.13);
  })));
  if (main.has('Cœur')) out.push({ t: 'path', d: HEART, x: x + 56.5 * k, y: y + 40 * k, k: 0.55 * k, fill: C.key, o: 1 });
}

/**
 * Mise en page : `H` = hauteur disponible pour une largeur de 1000, `name` = prénom.
 * `big` : peu d'exercices, très grand rond, chiffres dessous, une carte par ligne ; `one` : chiffres autour du rond, une carte par ligne ;
 * `cols` : deux cartes par ligne. Rien n'est jamais caché : au-delà de l'écran, l'affiche s'allonge.
 */
export function layoutDayCard(data, { H = 1700, C, maps, measure, name = '' }) {
  const W = CARD_W; const P = 34; const IN = W - 2 * P;
  const out = [];
  const text = (x, y, s, size, o = {}) => out.push({ t: 'text', x, y, s, size, w: o.w || 700, fill: o.fill || C.text, a: o.a || 'start', d: !!o.d, sp: o.sp || 0 });
  const card = (x, y, w, h, r = 34) => out.push({ t: 'card', x, y, w, h, r });
  const n = data.count;
  const heads = data.blocks.filter(b => b.title).length;
  const TOP = 168; const NAMES = 106; const FOOT = 118; const PANEL = 150; const HEAD = 52; const GAP = 14;
  const free = H - TOP - NAMES - FOOT - heads * HEAD - (data.blocks.length - 1) * 8;

  // Combien de place pour le rond et pour les cartes ?
  const pairs = data.blocks.reduce((s, b) => s + Math.ceil(b.rows.length / 2), 0);
  const mode = free - PANEL - n * (124 + GAP) >= 620 ? 'big' : free - n * (112 + GAP) >= 520 ? 'one' : 'cols';
  const lines = mode === 'cols' ? pairs : n;
  const room = free - (mode === 'big' ? PANEL : 0);
  const D = Math.round(Math.max(380, Math.min(mode === 'big' ? 800 : 612, room - lines * ((mode === 'cols' ? 134 : 124) + GAP))));
  const rowH = Math.max(100, Math.min(mode === 'cols' ? 138 : 150, (room - D) / lines - GAP));

  // En-tête : logo du nom seul à gauche ; prénom et date à droite (« alt » : écrit à la place si les images manquent)
  out.push({ t: 'image', src: 'name', x: P - 14, y: 18, w: 132 * NAME_RATIO, h: 132, alt: 'ROAD2FIT' });
  const date = `${data.weekday.charAt(0).toUpperCase()}${data.weekday.slice(1)} ${data.day}`;
  if (name) {
    const max = IN - 330;
    const size = shrink(name, max, 84, 'd', measure, 44);
    text(W - P, 92, fitText(name, max, size, 'd', measure), size, { w: 900, d: true, a: 'end' });
    text(W - P, 138, date, 33, { w: 600, a: 'end', fill: C.soft });
  } else {
    text(W - P, 60, date.split(' ')[0], 32, { w: 600, a: 'end', fill: C.soft });
    text(W - P, 128, data.day, shrink(data.day, IN - 330, 74, 'd', measure, 48), { w: 900, d: true, a: 'end' });
  }

  // Le grand rond et les muscles du jour
  let y = TOP;
  const cx = W / 2;
  out.push({ t: 'tube', x: cx - D / 2, y, w: D, h: D, r: D / 2, c: C.accent, lw: 10 });
  const bh = D * 0.735; const bw = (bh * BODY_W) / BODY_H;
  out.push({ t: 'image', src: 'body', x: cx - bw / 2, y: y + D * 0.09, w: bw, h: bh });
  const from = out.length;
  body(out, data, maps, C, cx - D * 0.36, y + D * 0.17, D * 0.72); // seulement si le personnage n'a pas pu être dessiné
  out.slice(from).forEach(s => { s.spare = true; });
  if (data.wins) {
    const s = `▲ ${data.wins}`; const size = shrink(s, D * 0.74 - 90, 50, 'd', measure, 30);
    const pw = Math.min(D * 0.74, measure(s, size, 'd') + 92); const ph = 86;
    out.push({ t: 'tube', x: cx - pw / 2, y: y + D - 56, w: pw, h: ph, r: ph / 2, c: C.key, lw: 8 });
    text(cx, y + D - 13 + size * 0.36, s, size, { w: 900, d: true, a: 'middle' });
  }
  const stat = ([v, label], x, top, w, vs, ls) => {
    text(x, top + vs * 0.8, v, shrink(v, w, vs, 'd', measure, 30), { w: 900, a: 'middle', d: true });
    text(x, top + vs * 0.8 + ls * 1.4, label, shrink(label, w, ls, 600, measure), { w: 600, a: 'middle', fill: C.soft });
  };
  if (mode !== 'big') {
    // de chaque côté, là où le rond laisse la place
    const w = Math.min(176, (W - D) / 2 - 22);
    const spots = data.stats.length > 2 ? [[0, 0.15], [1, 0.15], [0, 0.62], [1, 0.62]] : [[0, 0.38], [1, 0.38]];
    data.stats.forEach((s, i) => stat(s, spots[i][0] ? W - 14 - w / 2 : 14 + w / 2, y + D * spots[i][1], w, 74, 27));
  }
  y += D + 36;
  const names = muscleNames(data.main).join(' · ');
  const ns = shrink(names, IN, 48, 'd', measure, 26);
  text(cx, y + 42, names, ns, { w: 900, d: true, a: 'middle', fill: C.accent });
  y += NAMES - 36;
  if (mode === 'big') {
    card(P, y, IN, PANEL - 22);
    const cw = IN / Math.max(1, data.stats.length);
    data.stats.forEach((s, i) => stat(s, P + cw * (i + 0.5), y + 18, cw - 26, 70, 27));
    y += PANEL;
  }

  // Exercices : nom, puis la charge en grand, les séries à côté, le progrès à droite
  data.blocks.forEach((b, bi) => {
    if (bi) y += 8;
    if (b.title) { text(P + 6, y + 36, b.title.toUpperCase(), 26, { w: 800, fill: C.accent, sp: 2 }); y += HEAD; }
    b.rows.forEach((r, i) => {
      const two = mode === 'cols';
      const alone = two && i === b.rows.length - 1 && i % 2 === 0;
      const w = two && !alone ? (IN - GAP) / 2 : IN;
      const x = P + (two && i % 2 ? w + GAP : 0);
      const top = y + (two ? Math.floor(i / 2) : i) * (rowH + GAP);
      card(x, top, w, rowH);
      const pad = two ? 24 : 32; const inner = w - pad * 2;
      const g = r.goal ? '★ objectif' : r.gain ? `▲ ${r.gain}` : r.first ? 'nouveau' : '';
      const k = Math.min(1.12, rowH / 134);
      const nz = shrink(r.name, inner, 31 * k, 700, measure, 22);
      text(x + pad, top + rowH * 0.36, fitText(r.name, inner, nz, 700, measure), nz, { w: 700, fill: C.name });
      // tout doit tenir sur la 2e ligne : on réduit l'ensemble avant de couper quoi que ce soit
      const want = z => measure(r.main, 54 * z, 'd') + (r.sub ? 14 + measure(r.sub, 28 * z, 600) : 0) + (g ? 16 + measure(g, 26 * z, 800) : 0);
      let z = k; while (z > 0.62 && want(z) > inner) z -= 0.02;
      const base = top + rowH * 0.8;
      const mw = measure(r.main, 54 * z, 'd'); const gw = g ? measure(g, 26 * z, 800) + 16 : 0;
      text(x + pad, base, fitText(r.main, inner - gw, 54 * z, 'd', measure), 54 * z, { w: 900, d: true });
      if (r.sub) text(x + pad + mw + 14, base, fitText(r.sub, inner - gw - mw - 14, 28 * z, 600, measure), 28 * z, { w: 600, fill: C.soft });
      if (g) text(x + w - pad, base, g, 26 * z, { w: 800, a: 'end', fill: r.goal ? C.gold : r.gain ? C.accent : C.soft });
    });
    y += (mode === 'cols' ? Math.ceil(b.rows.length / 2) : b.rows.length) * (rowH + GAP);
  });
  const height = Math.round(y + FOOT);
  out.push({ t: 'image', src: 'icon', x: W / 2 - 48, y: height - 108, w: 96, h: 96 });
  return { W, H: height, mode, shapes: out };
}

/** Formes à dessiner selon ce qui a pu être chargé (`body` : personnage ; sans lui, silhouette simple). */
export const shapesFor = (card, body) => card.shapes.filter(s => (s.spare ? !body : s.src !== 'body' || body));
/** Tube de néon : [épaisseur, opacité] des lueurs dessinées à l'intérieur du trait. */
export const TUBE_IN = [[64, 0.022], [56, 0.024], [48, 0.028], [40, 0.032], [32, 0.036], [24, 0.045], [17, 0.06], [12, 0.08]];

export const fontOf = (C, s) => `${s.d && C.display ? '400' : s.w === 'd' ? 900 : s.w} ${s.size}px ${s.d && C.display ? C.display + ', ' : ''}${C.font}`;

const rr = (g, x, y, w, h, r) => { const q = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath(); };

/** Dessine les mêmes formes dans une image (canvas). `pics` = { icon, name } (logos), `body` (personnage), `grain` (matière), ou null. */
export function drawDayCard(g, card, C, scale = 1, pics = null) {
  const pic = pics || {};
  const grain = pic.grain && g.createPattern(pic.grain, 'repeat');
  g.save();
  g.scale(scale, scale);
  g.fillStyle = C.bg; g.fillRect(0, 0, card.W, card.H);
  g.textBaseline = 'alphabetic';
  shapesFor(card, pic.body).forEach(s => {
    g.globalAlpha = s.o === undefined ? 1 : s.o;
    g.fillStyle = s.fill;
    if (s.t === 'image') {
      if (pic[s.src]) g.drawImage(pic[s.src], s.x, s.y, s.w, s.h);
      else if (s.alt) { g.fillStyle = C.accent; g.textAlign = 'start'; g.font = `800 34px ${C.font}`; g.fillText(s.alt, s.x + 20, s.y + 80); }
    } else if (s.t === 'text') {
      g.font = fontOf(C, s);
      try { g.letterSpacing = `${s.sp}px`; } catch (e) { /* vieux navigateur : sans espacement */ }
      g.textAlign = s.a === 'middle' ? 'center' : s.a;
      g.fillText(s.s, s.x, s.y);
    } else if (s.t === 'card') {
      const m = g.createLinearGradient(0, s.y, 0, s.y + s.h);
      m.addColorStop(0, C.mat[0]); m.addColorStop(1, C.mat[1]);
      rr(g, s.x, s.y, s.w, s.h, s.r); g.fillStyle = m; g.fill();
      if (grain) { g.fillStyle = grain; g.fill(); }
      rr(g, s.x + 1, s.y + 1, s.w - 2, s.h - 2, s.r - 1); g.strokeStyle = C.edge; g.lineWidth = 2; g.stroke();
    } else if (s.t === 'tube') {
      rr(g, s.x, s.y, s.w, s.h, s.r); g.fillStyle = C.glass; g.fill();
      g.strokeStyle = s.c;
      TUBE_IN.forEach(([w, o]) => { rr(g, s.x + w / 2, s.y + w / 2, s.w - w, s.h - w, s.r - w / 2); g.globalAlpha = o; g.lineWidth = w; g.stroke(); });
      g.globalAlpha = 1;
      rr(g, s.x + s.lw / 2, s.y + s.lw / 2, s.w - s.lw, s.h - s.lw, s.r - s.lw / 2);
      g.save(); g.shadowColor = s.c; g.shadowBlur = 34 * scale; g.lineWidth = s.lw; g.stroke(); g.restore();
      rr(g, s.x + s.lw + 1.5, s.y + s.lw + 1.5, s.w - 2 * s.lw - 3, s.h - 2 * s.lw - 3, s.r - s.lw - 1.5);
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.stroke();
    } else if (s.t === 'ellipse') { g.beginPath(); g.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2); g.fill(); } else if (s.t === 'path') {
      g.save(); g.translate(s.x, s.y); g.scale(s.k, s.k); g.fill(new Path2D(s.d)); g.restore();
    } else { rr(g, s.x, s.y, s.w, s.h, s.r); g.fill(); }
  });
  g.restore();
}
