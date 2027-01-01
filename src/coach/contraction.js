// Façons de faire travailler le muscle (4.42, demande de Gabin) : concentrique, excentrique, isométrique, pliométrique.
// Fonctions pures, testées dans contraction.test.js. Études : data/contractionSources.js (retrouvées en ligne le 13/11/2026).
//  - Concentrique et excentrique sont présents dans presque tous les exercices (la montée et la descente).
//  - Isométrique (tenir une position) : se fait sur presque toutes les machines ; gains de force surtout autour de l'angle
//    travaillé (Lum et Barbosa 2019), plus de muscle en position étirée (Oranchuk 2019).
//  - Pliométrique (étirement rapide puis contraction explosive : sauts, rebonds, lancers) : exercices dédiés (catalogue
//    `ply_*`), qui améliorent la détente (Markovic 2007 ; volleyeurs : Ramirez-Campillo 2020).
// Le coach ne les impose pas : il les propose quand la personne le demande (séance du jour, exercice, préparation d'un sport).
import { fullName } from '../data/shortNames';
import { EXERCISE_CATALOG } from '../data/catalog';
import { SPORT_PERF, sportPerf } from '../data/sportPerf';
import { throwBlocked } from './equipment';

export const CONTRACTION_MODES = [
  { id: 'concentric', label: 'Concentrique', short: 'Le muscle se raccourcit en déplaçant la charge : la montée d’un curl, la poussée d’un développé.' },
  { id: 'eccentric', label: 'Excentrique', short: 'Le muscle freine la charge en s’allongeant : la descente contrôlée. On y est plus fort qu’à la montée.' },
  { id: 'isometric', label: 'Isométrique', short: 'Le muscle force sans que l’articulation bouge : tenir une position (en haut d’une traction, gainage, chaise).' },
  { id: 'plyometric', label: 'Pliométrique', short: 'Un étirement rapide suivi aussitôt d’une contraction explosive : sauts, rebonds, lancers. Pour la détente et la vitesse.' },
];

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Où tenir la position, d'après le nom de l'exercice (le premier qui correspond). Règle de Gabin pour les tractions : en haut.
const HOLD_POINTS = [
  [/traction|pull.?up|chin.?up|muscle.?up/, 'en haut, menton au-dessus de la barre'],
  [/lombaire|back extension|hyperextension/, 'en haut, corps aligné'],
  [/leg curl|curl.*(jambe|ischio)|ischio/, 'genoux pliés à 90°'],
  [/leg extension|extension.*(jambe|quadri)/, 'jambes tendues, cuisses contractées'],
  [/tirage|rowing|row\b|face pull/, 'poignée contre le buste, omoplates serrées'],
  [/dips/, 'à mi-descente, coudes à 90°'],
  [/pompe|push.?up/, 'à mi-descente, poitrine à quelques centimètres du sol'],
  [/hip thrust|pont|bridge/, 'en haut, bassin aligné avec les cuisses'],
  [/souleve|deadlift|rdl|roumain|good morning/, 'barre juste sous les genoux, dos plat'],
  [/squat|presse|leg press|fente|hack|step|chaise/, 'en bas, cuisses parallèles au sol'],
  [/mollet|calf/, 'en haut, sur la pointe des pieds'],
  [/shrug|haussement/, 'en haut, épaules vers les oreilles'],
  [/elevation|oiseau|lateral|raise/, 'bras à l’horizontale'],
  [/ecarte|pec deck|butterfly|fly/, 'bras à mi-ouverture'],
  [/curl/, 'coudes pliés à 90°'],
  [/extension|triceps|barre au front|kickback|pushdown/, 'à mi-parcours, coudes à 90°'],
  [/developpe|press|bench/, 'à mi-descente, coudes à 90°'],
  [/crunch|abdo|releve|sit.?up/, 'en haut, abdominaux contractés'],
  [/adduct|abduct/, 'jambes à mi-parcours'],
];

/** Position à tenir pour la version isométrique d'un exercice (texte affiché). */
export function holdPoint(e) {
  const n = norm(`${fullName(e && e.name)} ${(e && e.catalogId) || ''}`);
  const hit = HOLD_POINTS.find(([re]) => re.test(n));
  return hit ? hit[1] : 'au point le plus difficile du mouvement';
}

/** Mouvement où la version excentrique se fait en « négatives » (monter avec un appui, descendre seul, lentement). */
export const negativesFit = e => /traction|pull.?up|chin|dips|muscle.?up/.test(norm(`${fullName(e && e.name)} ${(e && e.catalogId) || ''}`));

// ---------- Pliométrie ----------
export const isPlyo = q => !!q && /^ply_/.test(String(q.catalogId || ''));
const UPPER_PLYO = new Set(['ply_clap_pushup', 'ply_mb_slam', 'ply_mb_chest_pass', 'ply_x_ball_overhead', 'ply_x_spike_throw', 'ply_x_reverse_throw', 'ply_x_push_depth', 'ply_x_push_kb']);
export const isLegPlyo = q => isPlyo(q) && !UPPER_PLYO.has(q.catalogId);

/**
 * Programme de performance de chaque sport (data/sportPerf.js) : exercices proposés (sauts, lancers, ou exercices de force
 * pour l'escalade et le vélo), séances avec des sauts conseillées, études. Sport non précisé : programme général.
 */
export const PERF_SPORTS = Object.keys(SPORT_PERF).filter(id => id !== 'autre');
export const perfSport = id => (SPORT_PERF[id] ? id : null);
/** `coach` : sans les lancers si la personne a dit que ce n'est pas possible dans sa salle (5.5). */
export const plyoPackFor = (sport, coach = null) => sportPerf(sport).pack.filter(id => !throwBlocked(id, coach));

/**
 * Nombre de contacts au sol par séance : repère courant des guides d'entraînement (pas une étude) :
 * débutant 60 (on monte vers 80-100), habitué 100. Une série de sauts = autant de contacts que de répétitions.
 */
export const plyoContacts = level => (level === 'advanced' || level === 'expert' ? 100 : 60);

/** Exercices de pliométrie que la personne suit (non mis en pause), les jambes seulement si elles peuvent travailler ce jour-là. */
export function plyoQuests(state, legsOk = true) {
  return ((state && state.quests) || []).filter(q => q.type === 'strength' && isPlyo(q) && !throwBlocked(q.catalogId, state.coach) && !q.paused && q.goalMode !== 'free_mode' && (legsOk || !isLegPlyo(q)));
}

/**
 * Bloc de pliométrie en début de séance (après l'échauffement, quand on est frais) : au plus 3 exercices, les moins
 * récemment faits d'abord, séries réduites pour rester sous le nombre de contacts du jour.
 * @param targets exercices déjà calculés (computeExerciseTarget) ; renvoie la liste réduite.
 */
export function capPlyoBlock(targets, contacts) {
  // 4.60.3 (Gabin : « box jump : impossible d'ajouter une série ou des reps ») : un exercice réglé par la personne
  // (« Tu décides » : e.manual) garde ses séries et ses reps telles quelles ; il compte d'abord dans le nombre de sauts,
  // les autres se partagent ce qui reste (règle LIBERTÉ : on prévient, on ne bloque pas)
  const list = targets.slice(0, 3);
  let left = contacts;
  const keep = new Map();
  list.filter(e => e.manual).forEach(e => {
    keep.set(e, { ...e, restSec: Math.max(90, e.restSec || 0) });
    left -= (e.targetReps || []).reduce((t, r) => t + (Number(r) || 0), 0);
  });
  const out = [];
  for (const e of list) {
    if (keep.has(e)) { out.push(keep.get(e)); continue; }
    const reps = Math.max(1, Math.min(...(e.targetReps || [5])));
    if (left < reps) continue;
    const sets = Math.max(1, Math.min(e.sets || 3, Math.floor(left / reps)));
    left -= sets * reps;
    out.push({ ...e, sets, targetReps: Array(sets).fill(reps), restSec: Math.max(90, e.restSec || 0) });
  }
  return out;
}

// ---------- Façon de travailler choisie pour un jour ----------
// coach.dayStyles = { 'AAAA-MM-JJ': 'normal' | 'iso' | 'iso_hold' | 'ecc' | 'expl' | 'plyo' (ou un tableau : séance mixte) } ;
// rien = Auto : le coach décide de la forme de chaque exercice (comme avant)
export const DAY_STYLES = [
  { id: 'normal', label: 'Séries normales', short: 'Normale', method: 'straight', help: 'Séries classiques : chaque rep a sa montée (concentrique) et sa descente (excentrique) à vitesse naturelle, sans arrêt ni effet particulier.' },
  { id: 'iso', label: 'Pauses isométriques', short: 'Pauses iso', method: 'iso_pause', help: 'Tu fais tes répétitions, mais à chaque rep tu t’arrêtes 3 à 5 s au point le plus dur (tractions : menton au-dessus de la barre). Moins de reps, un peu moins lourd.' },
  { id: 'iso_hold', label: 'Tenues isométriques', short: 'Tenues iso', method: 'iso_hold', help: 'Pas de répétitions : tu tiens une seule position sans bouger, 20 à 30 s, 3 ou 4 fois. C’est plus long que les pauses.' },
  { id: 'ecc', label: 'Excentrique (descente lente)', short: 'Excentrique', method: 'eccentric', help: 'La descente dure 4 à 5 s, la montée reste normale (tractions et dips : négatives).' },
  { id: 'expl', label: 'Explosif (montée rapide)', short: 'Explosif', method: 'explosive', help: 'Montée la plus rapide possible, peu de reps, loin de l’échec : de préférence sur les gros exercices.' },
  { id: 'plyo', label: 'Pliométrie (sauts)', short: 'Pliométrie', method: null, help: 'Des sauts en début de séance, à la place d’un ou deux exercices (la séance garde sa durée).' },
  // 4.50 : séance de test seule (jamais mélangée), construite par maxTest.js
  { id: 'max', label: 'Test de max', short: 'Test de max', method: null, alone: true, help: 'Tester ta force maximale sur 1 à 3 gros exercices : échauffement en montée, puis quelques essais, rien d’autre. Si tu débutes, le coach fait un test de 5 reps maximum, plus sûr, d’où il tire ton max.' },
];
export const STYLE_IDS = DAY_STYLES.map(s => s.id);
export const AUTO_HELP = 'Auto : le coach choisit lui-même la forme de chaque exercice (séries classiques le plus souvent, autre forme seulement quand une étude montre un intérêt pour toi). Tu ne touches à rien.';
export const styleInfo = id => DAY_STYLES.find(s => s.id === id) || null;

/** Façons de travailler choisies pour ce jour (plusieurs possibles : séance mixte). */
export function dayStylesOf(coach, iso) {
  const v = coach && coach.dayStyles && coach.dayStyles[iso];
  const arr = Array.isArray(v) ? v : v ? [v] : [];
  return STYLE_IDS.filter(id => arr.includes(id));
}
export const dayStyleOf = (coach, iso) => dayStylesOf(coach, iso)[0] || null;
export const stylesLabel = list => list.map(s => (styleInfo(s) || {}).label).filter(Boolean).join(' + ');

/** Nouveau `coach.dayStyles` : `style` (une ou plusieurs façons, null = normale) pour ce jour ; les jours passés sont retirés. */
export function setDayStyle(coach, iso, style, today) {
  const m = {};
  Object.keys((coach && coach.dayStyles) || {}).forEach(d => {
    if (d < today || d === iso) return;
    const a = dayStylesOf(coach, d);
    if (a.length) m[d] = a.length > 1 ? a : a[0];
  });
  const want = Array.isArray(style) ? style : style ? [style] : [];
  let list = STYLE_IDS.filter(id => want.includes(id));
  if (list.includes('max')) list = ['max']; // le test de max se fait seul
  if (list.length) m[iso] = list.length > 1 ? list : list[0];
  return m;
}
/** Ajoute ou retire une façon de travailler pour ce jour (les autres restent : séance mixte). */
export function toggleDayStyle(coach, iso, style, today) {
  const cur = dayStylesOf(coach, iso);
  const next = cur.includes(style) ? cur.filter(x => x !== style) : style === 'max' ? ['max'] : [...cur.filter(x => x !== 'max'), style];
  return setDayStyle(coach, iso, next, today);
}

// ---------- Façon de travailler choisie pour UN exercice d'une séance (4.56) ----------
// Gabin : « exercice par exercice, choisir la façon de travailler (séance normale, sauf un test de max au développé couché) ».
// coach.exStyles = { 'AAAA-MM-JJ': { questId: 'normal' | 'iso' | 'iso_hold' | 'ecc' | 'expl' | 'max' } } : pour la séance de ce
// jour seulement ; passe avant la façon du jour et la forme de séries habituelle de l'exercice. Pas de pliométrie (ce sont des
// exercices de sauts à part, pas une façon de faire un exercice).
export const EX_STYLE_IDS = STYLE_IDS.filter(id => id !== 'plyo');

/** Façons choisies exercice par exercice pour la séance de ce jour : { questId: style } (valeurs inconnues ignorées). */
export function exStylesOf(coach, iso) {
  const m = coach && coach.exStyles && coach.exStyles[iso];
  const out = {};
  if (m && typeof m === 'object') Object.keys(m).forEach(k => { if (EX_STYLE_IDS.includes(m[k])) out[k] = m[k]; });
  return out;
}

/** Nouveau `coach.exStyles` : façon `style` (null / 'auto' = comme le reste de la séance) pour cet exercice ce jour-là ; jours passés retirés. */
export function setExStyle(coach, iso, questId, style, today) {
  const m = {};
  Object.keys((coach && coach.exStyles) || {}).forEach(d => {
    if (d < today) return;
    const cur = exStylesOf(coach, d);
    if (Object.keys(cur).length) m[d] = cur;
  });
  const day = { ...(m[iso] || {}) };
  if (EX_STYLE_IDS.includes(style)) day[questId] = style;
  else delete day[questId];
  if (Object.keys(day).length) m[iso] = day;
  else delete m[iso];
  return m;
}

/**
 * Séance mixte : forme de l'exercice parmi les façons choisies qui lui conviennent. L'explosif va aux gros exercices
 * (pas à l'isolation s'il y a un autre choix) ; sinon on alterne d'un exercice à l'autre (k = rang de l'exercice).
 * @param methods méthodes candidates (déjà filtrées : celles qui conviennent à l'exercice)
 */
export function pickMixed(methods, compound, k) {
  if (!methods.length) return null;
  const list = compound ? methods : methods.filter(m => m !== 'explosive');
  const use = list.length ? list : methods;
  return use[k % use.length];
}

/** Séances de pliométrie par semaine voulues (0 à 3) : coach.plyo.perWeek. */
export const plyoPerWeek = coach => Math.max(0, Math.min(3, Math.round(Number(coach && coach.plyo && coach.plyo.perWeek) || 0)));

/**
 * Jours de pliométrie de la semaine : les jours choisis « Pliométrie » + les premières séances prévues où les jambes
 * peuvent travailler (pas la veille d'un match), jusqu'au nombre voulu, avec au moins un jour d'écart (48-72 h entre
 * deux séances de sauts intenses, repère courant).
 * @param planned dates prévues (triées) ; info : coachDayInfo de chaque jour de la semaine
 */
export function plyoWeekDays(coach, planned, info, types = {}) {
  // 4.64.4 (vidéo de Gabin : thème Haut / Push / Pull, sauts toujours en tête) : un jour sans jambes n'est jamais
  // choisi par le coach pour les sauts ; seul un jour « Pliométrie » choisi par la personne le reste
  const noLegs = d => ['UPPER', 'PUSH', 'PULL'].includes(types[d]);
  const chosen = planned.filter(d => dayStylesOf(coach, d).includes('plyo'));
  const want = plyoPerWeek(coach);
  const gap = (a, b) => Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000;
  for (const d of planned) {
    if (chosen.length >= want) break;
    const i = info.find(x => x.iso === d);
    if (!i || !i.legsOk || noLegs(d) || chosen.includes(d) || dayStyleOf(coach, d)) continue;
    if (chosen.some(c => gap(c, d) < 2)) continue;
    chosen.push(d);
  }
  return chosen.sort();
}

/** Exercices du programme d'un sport pas encore suivis (identifiants du catalogue). */
export function missingPlyo(state, sport) {
  const have = new Set(((state && state.quests) || []).map(q => q.catalogId));
  return plyoPackFor(sport, state && state.coach).filter(id => !have.has(id) && EXERCISE_CATALOG.some(c => c.id === id));
}
