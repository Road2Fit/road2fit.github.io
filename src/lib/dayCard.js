// Affiche de la journée (Journal) : TOUTE la séance sur un seul écran, partageable en image (Gabin, 26/12/2026 :
// « bah tiens, regarde ce que j'ai fait aujourd'hui, clac, on envoie un screen »).
// 1. dayCardData(jour) : ce qu'il faut dire (pur) ; 2. layoutDayCard(data, …) : une liste de formes simples (rect, texte, ellipse, tracé).
// Ces formes sont dessinées à l'identique à l'écran (SVG, components/DayCard.jsx) et dans l'image envoyée (canvas, drawDayCard) :
// ce qu'on voit est exactement ce qu'on partage. Jamais de poids du corps, de note ni de nom sur l'affiche.
import { NAME_RATIO } from './brand';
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
 * Mise en page : `H` = hauteur disponible pour une largeur de 1000. Peu d'exercices : grandes lignes et grande silhouette ;
 * beaucoup : lignes serrées, puis deux colonnes. Rien n'est jamais caché.
 */
export function layoutDayCard(data, { H = 1700, C, maps, measure }) {
  const W = CARD_W; const P = 54; const IN = W - 2 * P;
  const out = [];
  const text = (x, y, s, size, o = {}) => out.push({ t: 'text', x, y, s, size, w: o.w || 700, fill: o.fill || C.text, a: o.a || 'start', d: !!o.d, sp: o.sp || 0 });
  const n = data.count;
  const heads = data.blocks.filter(b => b.title).length;
  const FOOT = 74; const STATS = 158;

  // Place des lignes : grandes (2 étages), simples (1 étage) ou 2 colonnes
  const HEAD = 56; const GAP = 22;
  const extra = heads * HEAD + (data.blocks.length - 1) * GAP;
  const side = 400; // en-tête avec la silhouette à droite
  const free = H - side - STATS - FOOT - extra - 24;
  const mode = free / n >= 100 ? 'big' : free / n >= 56 ? 'line' : 'cols';
  const lines = mode === 'cols' ? data.blocks.reduce((s, b) => s + Math.ceil(b.rows.length / 2), 0) : n;
  let rowH = mode === 'big' ? Math.min(free - 128 * n > 310 ? 128 : 150, free / n) : mode === 'line' ? Math.min(88, free / n) : Math.min(104, free / lines);
  if (mode === 'cols') rowH = Math.max(62, rowH); // séance hors norme : l'affiche s'allonge plutôt que de devenir illisible
  // Place restante : la silhouette passe en grand, au centre
  const spare = free - rowH * lines;
  const hero = mode === 'big' && spare > 310;

  // En-tête
  // icône de l'appli et logo du nom (« alt » : écrit à la place si les images manquent)
  out.push({ t: 'image', src: 'icon', x: P - 4, y: 18, w: 104, h: 104 });
  out.push({ t: 'image', src: 'name', x: P + 108, y: 10, w: 112 * NAME_RATIO, h: 112, alt: 'ROAD2FIT' });
  const titleMax = hero ? IN : IN - 372 - 26;
  const day = C.display ? data.day.toUpperCase() : data.day;
  text(P, 174, data.weekday.charAt(0).toUpperCase() + data.weekday.slice(1), 40, { w: 600, fill: C.soft });
  const ts = shrink(day, titleMax, hero ? 124 : 104, 'd', measure, 48);
  text(P, 174 + ts * 0.92, day, ts, { w: 900, d: true });
  let y = 174 + ts * 0.92 + 54;
  text(P, y, fitText(data.focus, titleMax, 36, 700, measure), 36, { w: 700, fill: C.accent });
  if (data.wins) { y += 50; text(P, y, `▲ ${fitText(data.wins, titleMax - 40, 32, 700, measure)}`, 32, { w: 700, fill: C.good }); }
  const mapW = hero ? Math.min(660, (side + spare - y - 64) / 0.83) : 372; // la silhouette prend exactement la place qui reste
  if (hero) { body(out, data, maps, C, (W - mapW) / 2, y + 40, mapW); y += 40 + mapW * 0.83 + 24; } else { body(out, data, maps, C, W - P - mapW + 14, 66, mapW); y = side; }

  // Chiffres du jour
  out.push({ t: 'rect', x: P, y, w: IN, h: STATS - 28, r: 26, fill: C.panel, o: 1 });
  const cw = IN / data.stats.length;
  data.stats.forEach(([v, label], i) => {
    const cx = P + cw * (i + 0.5);
    text(cx, y + 74, v, shrink(v, cw - 26, 70, 'd', measure, 34), { w: 900, a: 'middle', d: true });
    text(cx, y + 110, label, shrink(label, cw - 20, 27, 600, measure), { w: 600, a: 'middle', fill: C.soft });
    if (i) out.push({ t: 'rect', x: P + cw * i - 1, y: y + 28, w: 2, h: STATS - 84, r: 0, fill: C.line, o: 1 });
  });
  y += STATS;

  // Exercices
  const gainOf = r => (r.goal ? '★ objectif' : r.gain ? `▲ ${r.gain}` : r.first ? 'nouveau' : '');
  const gainFill = r => (r.goal ? C.gold : r.gain ? C.good : C.soft);
  data.blocks.forEach((b, bi) => {
    if (bi) y += GAP;
    if (b.title) {
      text(P, y + 36, b.title.toUpperCase(), 27, { w: 800, fill: C.accent, sp: 2 });
      y += HEAD;
    }
    b.rows.forEach((r, i) => {
      const col = mode === 'cols' ? i % 2 : 0;
      const colW = mode === 'cols' ? (IN - 28) / 2 : IN;
      const x = P + col * (colW + 28);
      const top = y + (mode === 'cols' ? Math.floor(i / 2) : i) * rowH;
      if (mode === 'cols' ? i > 1 : i > 0) out.push({ t: 'rect', x, y: top, w: colW, h: 2, r: 0, fill: C.line, o: 1 });
      let g = gainOf(r);
      if (mode === 'line') {
        // une ligne : nom | résultat | progrès
        const fs = Math.min(37, rowH * 0.56); const base = top + rowH / 2 + fs * 0.36;
        const res = fitText(r.result, IN * 0.54, fs, 800, measure); const rw = measure(res, fs, 800);
        const need = Math.min(measure(r.name, fs, 700), measure(r.name.replace(/\s*\([^)]*\)/g, ''), fs, 700));
        let gw = g ? measure(g, fs * 0.74, 800) + 20 : 0;
        // nom long : le progrès se réduit à son symbole, puis le nom à une taille un peu plus petite, avant d'être coupé
        if (g && need > IN - gw - rw - 26) { g = g.charAt(0) === 'n' ? '' : g.charAt(0); gw = g ? measure(g, fs * 0.74, 800) + 20 : 0; }
        const room = IN - gw - rw - 26;
        const ns = need > room ? Math.max(fs * 0.76, (fs * room) / need) : fs;
        text(P, base, fitText(r.name, room, ns, 700, measure), ns, { w: 700 });
        text(P + IN - gw, base, res, fs, { w: 800, a: 'end', fill: C.accent });
        if (g) text(P + IN, base, g, fs * 0.74, { w: 800, a: 'end', fill: gainFill(r) });
      } else {
        // deux étages : nom, puis résultat ; progrès à droite
        const fs = mode === 'cols' ? Math.min(31, rowH * 0.36) : Math.min(43, rowH * 0.37);
        const gs = fs * (mode === 'cols' ? 0.8 : 0.76);
        let gw = g ? measure(g, gs, 800) + 18 : 0;
        const rs = fs * 0.94; const rw = measure(r.result, rs, 800);
        if (g && rw * 0.8 > colW - gw) { g = g.charAt(0) === 'n' ? '' : g.charAt(0); gw = g ? measure(g, gs, 800) + 18 : 0; }
        const mid = top + rowH / 2;
        const low = mid + fs * 1.06;
        const nameW = mode === 'cols' ? colW : colW - gw;
        const ns = shrink(r.name, nameW, fs, 700, measure, fs * 0.78);
        const zs = shrink(r.result, colW - gw, rs, 800, measure, rs * 0.78);
        text(x, mid - fs * 0.22, fitText(r.name, nameW, ns, 700, measure), ns, { w: 700 });
        text(x, low, fitText(r.result, colW - gw, zs, 800, measure), zs, { w: 800, fill: C.accent });
        if (g) text(x + colW, mode === 'cols' ? low : mid + gs * 0.36, g, gs, { w: 800, a: 'end', fill: gainFill(r) });
      }
    });
    y += rowH * (mode === 'cols' ? Math.ceil(b.rows.length / 2) : b.rows.length);
  });
  const height = Math.round(Math.max(y + FOOT, Math.min(H, 1250)));
  text(W / 2, height - 28, 'Mon carnet de sport · Road2Fit', 25, { w: 600, a: 'middle', fill: C.soft });
  return { W, H: height, mode, hero, shapes: out };
}

export const fontOf = (C, s) => `${s.d && C.display ? '400' : s.w === 'd' ? 900 : s.w} ${s.size}px ${s.d && C.display ? C.display + ', ' : ''}${C.font}`;

/** Dessine les mêmes formes dans une image (canvas). `brand` = images des deux logos (ou null). */
export function drawDayCard(g, card, C, scale = 1, brand = null) {
  g.save();
  g.scale(scale, scale);
  g.fillStyle = C.bg; g.fillRect(0, 0, card.W, card.H);
  g.textBaseline = 'alphabetic';
  card.shapes.forEach(s => {
    g.globalAlpha = s.o === undefined ? 1 : s.o;
    g.fillStyle = s.fill;
    if (s.t === 'image') {
      if (brand) g.drawImage(brand[s.src], s.x, s.y, s.w, s.h);
      else if (s.alt) { g.fillStyle = C.accent; g.textAlign = 'start'; g.font = `800 30px ${C.font}`; g.fillText(s.alt, 54, 84); }
    } else if (s.t === 'text') {
      g.font = fontOf(C, s);
      try { g.letterSpacing = `${s.sp}px`; } catch (e) { /* vieux navigateur : sans espacement */ }
      g.textAlign = s.a === 'middle' ? 'center' : s.a;
      g.fillText(s.s, s.x, s.y);
    } else if (s.t === 'ellipse') { g.beginPath(); g.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2); g.fill(); } else if (s.t === 'path') {
      g.save(); g.translate(s.x, s.y); g.scale(s.k, s.k); g.fill(new Path2D(s.d)); g.restore();
    } else if (s.r && g.roundRect) { g.beginPath(); g.roundRect(s.x, s.y, s.w, s.h, s.r); g.fill(); } else g.fillRect(s.x, s.y, s.w, s.h);
  });
  g.restore();
}
