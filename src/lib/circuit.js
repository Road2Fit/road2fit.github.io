// 4.70 (Gabin : « un circuit que j'ai fait 5 fois : 10 pompes, 5 tractions, 5 dips, 15 secondes de dead hang, 10 relevés de jambes ») :
// UNE seule règle pour les circuits, supersets et tours, que la séance soit lue par l'appli (voice/parser.js) ou par le coach IA (ai/dictation.js).
// Chaque exercice garde une série par tour ; `circuit: { id, rounds, min? }` relie les exercices faits ensemble.
import { calculateStrengthCalories } from './calories';

export const MAX_ROUNDS = 50;
/** Une répétition ≈ 3 s (même repère que calories.js) : « 30 secondes de pompes » ≈ 10 répétitions, signalé comme estimé. */
export const repsFromSeconds = s => Math.max(1, Math.round(Number(s) / 3));

export const circuitText = c => `Circuit ${c.rounds} tours${c.min ? ` en ${c.min} min` : ''}`;

/**
 * Dernière étape, une fois les séries connues : un « circuit » d'un seul exercice ou d'un seul tour redevient des séries normales ;
 * sinon les calories tiennent compte des repos courts (ou de la durée totale dite) et le résumé dit « Circuit 5 tours ».
 */
export function finishCircuits(items, userWeightKg) {
  const groups = {};
  items.forEach(it => { if (it.circuit) (groups[it.circuit.id] = groups[it.circuit.id] || []).push(it); });
  return items.map(it => {
    if (!it.circuit) return it;
    const g = groups[it.circuit.id];
    const { circuit, ...plain } = it;
    if (g.length < 2 || !(circuit.rounds >= 2)) return plain;
    const total = g.reduce((s, x) => s + (x.setDetails ? x.setDetails.length : circuit.rounds), 0);
    const c = { id: circuit.id, rounds: circuit.rounds, ...(circuit.min ? { min: circuit.min, setMin: Math.round(circuit.min / total * 1000) / 1000 } : {}) };
    const calories = it.type !== 'strength' ? it.calories : calculateStrengthCalories({
      unit: it.unit, timed: it.timed, weightKg: it.unit === 'kg' ? it.weightKg : 0, assistanceKg: it.assistanceKg, setDetails: it.setDetails, rpe: it.rpe || 7, userWeightKg, circuit: c,
    });
    return { ...it, circuit: c, calories, summary: `${circuitText(c)} • ${it.summary}` };
  });
}

/** « 10 Pompes Classiques », « 15 s Suspension à la Barre » : ce qui est fait dans un tour. */
function perRound({ name, sets, timed, km, circuit }) {
  const label = String(name || '').replace(/\s*\([^)]*\)/g, '').split(' / ')[0];
  if (Array.isArray(sets) && sets.length) return `${new Set(sets).size === 1 ? sets[0] : sets.join('-')}${timed ? ' s' : ''} ${label}`;
  return km > 0 ? `${Math.round(km / circuit.rounds * 1000)} m ${label}` : label;
}

/** Circuits d'une liste (aperçu, Journal) : { id: { rounds, min, names } }, dans l'ordre dit ; `read(x)` rend { circuit, name, sets, timed, km }. */
export function circuitGroups(list, read) {
  const out = {};
  list.forEach(x => {
    const it = read(x);
    const c = it.circuit;
    if (c && c.id) (out[c.id] = out[c.id] || { ...c, list: [] }).list.push([Number(c.pos) || 0, perRound(it)]);
  });
  Object.values(out).forEach(g => { g.names = g.list.sort((a, b) => a[0] - b[0]).map(x => x[1]); });
  return out;
}

// ---------- Lecture dans un texte nettoyé (minuscules, sans accents ni apostrophes, nombres en chiffres, virgule = point) ----------
const ROUND = '(?:tours?|rounds?|boucles?|circuits?|passages?|manches?|super ?sets?|bi ?sets?|tri ?sets?|giant sets?)';
const PLACE = '(?!\\s*(?:de |du |d |autour )*(?:la |le |l )?(?:piste|stade|terrain|parc|lac|quartier|gymnase|pate|velo|poignet|taille|bras|poitrine|village|hanche))'; // « 5 tours de piste » = de la course
const WHOLE = '(?:tout|tout ca|tout cela|ensemble|totale|circuit|enchainement|super ?set|sequence|bloc|meme chose)';
const KEY = /\b(?:(?:1 |le |mon |ce )?(?:circuits?(?: training)?|enchainements?|super ?sets?|bi ?sets?|tri ?sets?|giant sets?|wod|metcon|emom|amrap)|en boucle|en alternance)\b/g;
const REST = [
  /(?:avec |et )?\b\d+(?:\.\d+)?\s*(?:minutes?|min|secondes?|sec|s|mn)(?:\s*\d+\s*(?:secondes?|sec|s)?)?\s*(?:de |d )?(?:repos|recup\w*|pause)\b(?:\s*(?:entre|apres)\s*(?:chaque |les |1 )?(?:tours?|rounds?|series?|exercices?|exos?))?/g,
  /\b(?:repos|recup\w*|pause)\s*(?:de |d )?\d+(?:\.\d+)?\s*(?:minutes?|min|secondes?|sec|s|mn)\b(?:\s*\d+\b(?!\s*[a-z]))?(?:\s*(?:entre|apres)\s*(?:chaque |les |1 )?(?:tours?|rounds?|series?|exercices?|exos?))?/g,
];
// kind : post = se dit après les exercices (« le tout 5 fois ») ; auto = avant ou après, selon la phrase
const MARKS = [
  ['auto', /\b(?:emom\s*(?:de |pendant |sur )?(\d+)\s*(?:minutes?|min|mn)?|(\d+)\s*(?:minutes?|min|mn)\s*(?:d |de |en )?emom|toutes les (?:1 )?minutes? pendant (\d+)\s*(?:minutes?|min|mn))\b/, true],
  ['post', new RegExp(`\\b(?:le tout|tout ca|tout cela|l ensemble|la totale|a repeter|repeter?|repetee?s?|refaire|refaite?s?)\\b(?:[^\\da-z]*[a-z]+){0,6}?[^\\da-z]*(\\d+)\\s*(?:fois|x\\b|${ROUND})`)],
  ['post', /\b(?:le tout|tout ca|l ensemble)\s*(?:x|fois|par)\s*(\d+)\b/],
  ['auto', new RegExp(`\\b(\\d+)\\s*fois\\s+(?:de suite )?(?:le |la |l |ce |cet |1 |mon )*${WHOLE}\\b(?:\\s*(?:suivant|avec|de|d|compose de))?`)],
  ['auto', new RegExp(`\\b(?:le |1 |mon |ce )?(?:circuit|enchainement|super ?set|wod|metcon)(?:[^\\da-z]+[a-z]+){0,9}?[^\\da-z]+(\\d+)\\s*(?:fois|${ROUND})\\b(?:\\s*(?:de suite|d affilee))?(?:\\s*(?:de|d|avec)\\b)?`)],
  ['auto', new RegExp(`\\b(?:(?:en|sur|pendant|pour|fait|faire)\\s+)?(\\d+)\\s*${ROUND}\\b${PLACE}(?:\\s*(?:complets?|en tout|au total|de suite|d affilee))*(?:\\s*(?:de|du|d|avec|comprenant)\\b)?`)],
  ['auto', /\b(?:que |ou )?(?:je |j |l |le |ca |tout )*(?:ai |a )(?:tout |re)?(?:fait|enchaine)e?s?\s+(?:ca |cela |tout )*(\d+)\s*fois\b(?:\s*(?:de suite|d affilee))?(?!\s*(?:de |d )?\d)/],
  ['post', /\b(\d+)\s*fois(?:\s*(?:de suite|d affilee|au total|en tout|chacun|chaque))*[^\da-z]*$/],
];
const blank = (t, a, b) => `${t.slice(0, a)} .${' '.repeat(Math.max(0, b - a - 2))}${t.slice(b)}`;

/** Nombres de tours dits dans le texte ; `text` = le texte sans eux (mêmes positions), pour que « 5 tours » ne devienne ni 5 pompes ni une course. */
export function findRounds(input) {
  let text = input;
  REST.forEach(re => { text = text.replace(re, m => blank(m, 0, m.length)); });
  const marks = [];
  MARKS.forEach(([kind, re, isMin]) => {
    for (let guard = 0; guard < 6; guard++) {
      const m = text.match(re);
      if (!m) return;
      const rounds = Number(m.slice(1).find(Boolean));
      if (rounds >= 2 && rounds <= MAX_ROUNDS) marks.push({ kind, at: m.index, end: m.index + m[0].length, rounds, ...(isMin ? { min: rounds } : {}) });
      text = blank(text, m.index, m.index + m[0].length);
    }
  });
  const keys = [...input.matchAll(KEY)].map(m => ({ at: m.index, end: m.index + m[0].length }));
  // « circuit 5 fois 10 pompes 5 tractions », « circuit, 4 séries : … » : le premier nombre de fois est celui des tours
  if (!marks.length && keys.length && (text.match(/\d+\s*(?:x|fois|series? (?:de|d))\s*\d+/g) || []).length <= 1) {
    const m = text.match(/\b(\d+)\s*(?:fois|x|series?)(?![a-z])(?:\s*(?:de|d)\b)?/);
    if (m && Number(m[1]) >= 2 && Number(m[1]) <= MAX_ROUNDS) {
      marks.push({ kind: 'auto', at: m.index, end: m.index + m[0].length, rounds: Number(m[1]) });
      text = blank(text, m.index, m.index + m[0].length);
    }
  }
  keys.forEach(k => { text = blank(text, k.at, k.end); });
  return { text, marks: marks.sort((a, b) => a.at - b.at), keys };
}

const THEN = /^[^\da-z]*(?:puis|ensuite|apres|et apres|et ensuite|et puis|pour finir|pour terminer|enfin|et enfin)\b/;
const OUT = /\b(?:apres (?:le |ce |ca|cela)|pour finir|pour terminer|a la fin|et fini\w*|j ai fini|en dehors)\b/;

/** Partie du texte couverte par chaque nombre de tours, selon la place des exercices (`starts` = positions de leurs noms). */
export function circuitSpans({ text, marks, keys }, starts) {
  const spans = [];
  let done = 0;
  marks.forEach((m, i) => {
    const next = marks[i + 1] ? marks[i + 1].at : text.length;
    const before = starts.filter(s => s >= done && s < m.at);
    const after = starts.filter(s => s >= m.end && s < next);
    const key = keys.filter(k => k.at >= done && k.at <= m.at).pop();
    const post = before.length > 0 && (m.kind === 'post' || !after.length || (before.length >= 2 && THEN.test(text.slice(m.end))));
    let from; let to;
    if (post) {
      from = key && before.some(s => s > key.at) ? key.at : done;
      to = m.at;
    } else {
      from = key && !before.some(s => s > key.at) ? key.at : m.at;
      to = next;
      const out = text.slice(m.end, next).match(OUT);
      if (out && after.filter(s => s < m.end + out.index).length >= 2) to = m.end + out.index;
    }
    spans.push({ id: `c${i + 1}`, from, to, rounds: m.rounds, ...(m.min ? { min: m.min } : {}), end: Math.max(to, m.end) });
    done = Math.max(to, m.end);
  });
  return spans;
}
