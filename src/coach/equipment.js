// Lieu d'entraînement et matériel disponible (4.22). Logique pure, testée dans equipment.test.js.
// coach.place : 'gym' (salle : tout est faisable, comportement d'avant) | 'home' (chez soi) | 'both' (les deux).
// coach.equipment : matériel possédé chez soi (identifiants de HOME_EQUIPMENT). Le poids du corps est toujours disponible.
// Un exercice est « faisable chez soi » si tout ce qu'il demande est dans cette liste ; les machines, poulies, Smith…
// demandent la salle ('gym').
import { manualOnly } from '../data/moveLibrary';
import { EXERCISE_CATALOG } from '../data/catalog';
import { allNames } from '../data/shortNames';
import { stripAccents } from '../lib/text';

export const PLACES = [
  { id: 'gym', label: 'En salle' },
  { id: 'home', label: 'Chez moi' },
  { id: 'both', label: 'Les deux' },
];

export const HOME_EQUIPMENT = [
  { id: 'dumbbells', label: 'Haltères', icon: '🏋️' },
  { id: 'barbell', label: 'Barre et disques', icon: '🏋️' },
  { id: 'rack', label: 'Rack ou supports de barre', icon: '🧱' },
  { id: 'bench', label: 'Banc', icon: '🪑' },
  { id: 'pullbar', label: 'Barre de traction', icon: '🧗' },
  { id: 'dipbars', label: 'Barres à dips', icon: '🔱' },
  { id: 'kettlebell', label: 'Kettlebell', icon: '🏺' },
  { id: 'bands', label: 'Élastiques', icon: '🪢' },
  { id: 'straps', label: 'Sangles (TRX)', icon: '🪢' },
  { id: 'ball', label: 'Gros ballon', icon: '⚪' },
];
const HOME_IDS = new Set(HOME_EQUIPMENT.map(e => e.id));
const equipLabel = id => (HOME_EQUIPMENT.find(e => e.id === id) || {}).label || '';

const GYM_EQUIP = new Set(['Machine guidée', 'Hammer Strength', 'Poulie', 'Smith', 'Machine à plaques', 'Traîneau', 'Ballon lesté', 'Sac lesté']);
const norm = s => stripAccents(String(s || '').toLowerCase());
// bibliothèque de mouvements (4.69) : le matériel est écrit pour chaque mouvement
const LIB_NEEDS = { 'Trap bar': 'gym', 'Médecine-ball': 'gym', Kettlebell: 'kettlebell', Haltères: 'dumbbells', Barre: 'barbell', Disque: 'barbell', Banc: 'bench', 'Barre de traction': 'pullbar', 'Barres à dips': 'dipbars', Élastique: 'bands', 'Sangles (TRX)': 'straps', 'Gros ballon': 'ball' };
function libNeeds(c, n) {
  const need = LIB_NEEDS[c.equip];
  if (need === 'gym' || /pupitre|lombaire/.test(n)) return ['gym'];
  const out = need ? [need] : [];
  if (c.equip === 'Barre' && /squat|fente|good morning|developpe|floor press|step-up|z press|bradford|jm press/.test(n)) out.push('rack');
  if (['Barre', 'Haltères', 'Kettlebell', 'Disque'].includes(c.equip) && /\bbanc\b|couche|incline|decline|hip thrust|pull-over|barre au front|seal|spider|tate|jm press|poitrine en appui|poitrine sur|bulgare|du cou/.test(n)) out.push('bench');
  return [...new Set(out)];
}

/** Ce qu'un exercice demande : [] = rien (poids du corps), ['gym'] = matériel de salle, sinon identifiants de HOME_EQUIPMENT. */
export function needsOf(item) {
  if (!item) return [];
  const c = item.equip !== undefined || !item.catalogId ? item : EXERCISE_CATALOG.find(x => x.id === item.catalogId) || item;
  const equip = c.equip || '';
  const n = norm(allNames(c) || item.name);
  if (GYM_EQUIP.has(equip)) return ['gym'];
  if (c.lib) return libNeeds(c, n);
  if (/poulie|presse|machine|anneaux|chaise romaine|banc 45|trap bar|t-bar|pupitre|hyrox|roue abdominale|ab wheel|smith|hack|pec deck|leg (curl|extension)/.test(n)) return ['gym'];
  const out = [];
  const pull = /traction|suspendu|suspension|toes to bar|muscle-up|front lever|dead hang|dragon flag/.test(n);
  if (pull) out.push('pullbar');
  if (/dips/.test(n) && !/banc/.test(n)) out.push('dipbars');
  if (equip === 'Kettlebell') out.push('kettlebell');
  if (equip === 'Haltères' || (!equip && /haltere/.test(n))) out.push('dumbbells');
  if (equip === 'Barre' || (!equip && !pull && !/dips/.test(n) && /barre|souleve de terre|militaire/.test(n))) {
    out.push('barbell');
    if (/squat|fentes|good morning|developpe (couche|incline|decline)|prise serree/.test(n)) out.push('rack');
  }
  if (equip === 'Banc' || /couche|incline|decline|ecartes|pull-over|barre au front|skull|dips sur banc/.test(n)) out.push('bench');
  return [...new Set(out)];
}

export const placeOf = coach => (coach && PLACES.some(p => p.id === coach.place) ? coach.place : 'gym');
export const equipmentOf = coach => ((coach && Array.isArray(coach.equipment) ? coach.equipment : []).filter(id => HOME_IDS.has(id)));

// ---- Lancers de ballon (5.5, Gabin : « dans une salle de sport, ça fait du bruit et ça gêne les autres ») ----
// coach.throwsOk : false = pas de lancers là où la personne s'entraîne. Le coach n'en propose plus et n'en ajoute plus ; ils restent
// dans la liste avec leur historique, et la personne peut toujours en mettre elle-même dans une séance.
const THROWS = new Set(['ply_mb_slam', 'ply_mb_chest_pass', 'ply_x_ball_overhead', 'ply_x_spike_throw', 'ply_x_reverse_throw', 'fp_wall_ball']);
/** Exercice qui remplace le lancer au-dessus de la tête : même geste, bras tendus, fait vite avec une charge légère. */
export const FAST_PULL = 'fp_straight_arm_pd';
/** Exercice à la poulie (5.9 : regroupés dans la séance, pour ne pas changer de poste à chaque exercice). */
export const isCable = item => {
  if (!item) return false;
  const c = (item.catalogId && EXERCISE_CATALOG.find(x => x.id === item.catalogId)) || item;
  return c.equip === 'Poulie' || /poulie/.test(norm(c.name));
};
export const isThrow = id => THROWS.has(id);
export const throwsOff = coach => !!coach && coach.throwsOk === false;
export const throwBlocked = (id, coach) => throwsOff(coach) && isThrow(id);

/** Faisable chez soi avec ce matériel ? */
export function doableAtHome(item, coach) {
  const have = new Set(equipmentOf(coach));
  return needsOf(item).every(n => n !== 'gym' && have.has(n));
}
/** Faisable là où la personne s'entraîne ? (salle ou « les deux » : oui ; chez soi : selon son matériel) */
export function doable(item, coach) {
  if (item && throwBlocked(item.catalogId || item.id, coach)) return false;
  return placeOf(coach) !== 'home' || doableAtHome(item, coach);
}
/** Ce qui manque pour faire cet exercice chez soi (texte court), ou '' s'il est faisable. */
export function missingText(item, coach) {
  const have = new Set(equipmentOf(coach));
  const miss = needsOf(item).filter(n => n === 'gym' || !have.has(n));
  if (!miss.length) return '';
  return miss.includes('gym') ? 'matériel de salle' : miss.map(equipLabel).join(', ').toLowerCase();
}

// ---- Séance exceptionnellement à la maison (4.23) ----
// coach.homeDays = ['AAAA-MM-JJ'] : ces jours-là, la séance est faite chez soi même si on s'entraîne d'habitude en salle.
// Rien d'autre ne change (lieu habituel, liste d'exercices) ; les dates passées sont nettoyées au prochain changement.
export const homeDaysOf = coach => (coach && Array.isArray(coach.homeDays) ? coach.homeDays.filter(d => typeof d === 'string') : []);
export const isHomeDay = (coach, iso) => !!iso && homeDaysOf(coach).includes(iso);
/** Lieu ce jour-là : 'home' si la séance est exceptionnellement à la maison, sinon le lieu habituel. */
export const placeOn = (coach, iso) => (isHomeDay(coach, iso) ? 'home' : placeOf(coach));
/** Réglages du coach à utiliser ce jour-là (lieu = maison si exceptionnel). */
export const coachOn = (coach, iso) => (isHomeDay(coach, iso) && placeOf(coach) !== 'home' ? { ...(coach || {}), place: 'home' } : coach);
/** Ajoute / retire un jour « à la maison » ; ne garde que les jours à venir. */
export function toggleHomeDay(coach, iso, today) {
  const cur = homeDaysOf(coach).filter(d => d >= today);
  return cur.includes(iso) ? cur.filter(d => d !== iso) : [...cur, iso].sort();
}

/** Exercices que le coach peut programmer : chez soi uniquement, ceux qui sont faisables avec le matériel (les autres restent
 *  dans la liste avec leur historique, et reviennent si la personne retourne en salle). `iso` : jour de la séance (séance
 *  exceptionnellement à la maison). */
export function coachableQuests(state, iso = null) {
  const coach = (state && state.coach) || {};
  const qs = (state && state.quests) || [];
  // les exercices ajoutés pour une séance exceptionnelle à la maison (homeOnly) ne sont pas programmés en salle
  const base = placeOn(coach, iso) === 'home' ? qs.filter(q => q.type !== 'strength' || doableAtHome(q, coach)) : qs.filter(q => !q.homeOnly || placeOf(coach) !== 'gym');
  // sauts et lancers (pliométrie, 4.42) : ajoutés seulement en début de séance les jours de pliométrie (sessions.js)
  // 4.69 : la mobilité et le cou aussi ne sont jamais mis d'office
  return base.filter(q => !manualOnly(q.catalogId) && !throwBlocked(q.catalogId, coach));
}

/** Réglages du coach comme si la personne s'entraînait chez elle (pour préparer une séance exceptionnelle à la maison). */
export const asHome = state => ({ ...state, coach: { ...((state && state.coach) || {}), place: 'home' } });

/** Exercices suivis qui ne sont pas faisables chez soi (seulement si la personne ne s'entraîne QUE chez elle). */
export function undoableQuests(state) {
  const coach = (state && state.coach) || {};
  if (placeOf(coach) !== 'home') return [];
  return (state.quests || []).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode' && !q.paused && !doableAtHome(q, coach));
}

// Exercices de départ chez soi : par grand mouvement, le premier faisable avec le matériel (du plus simple au plus complet).
const HOME_SLOTS = [
  ['home_squat', 'fp_goblet', 'fp_bulgarian'],                       // jambes (genoux)
  ['fp_glute_bridge', 'fp_rdl'],                                     // jambes (hanches)
  ['fp_db_bench', 'pushups', 'home_incline_pushups'],                // poussée
  ['fp_db_row', 'pullups', 'fp_superman_hold'],                      // tirage
  ['fp_db_shoulder', 'fp_lateral_db', 'fp_decline_pushups'],         // épaules
  ['fp_plank'],                                                      // gainage
];
// débutant : on commence par la version la plus simple qui reste faisable
const BEGINNER_FIRST = { 2: ['home_incline_pushups', 'fp_db_bench', 'pushups'], 3: ['fp_db_row', 'fp_superman_hold', 'pullups'] };

/** Programme de départ pour s'entraîner chez soi : un exercice par grand mouvement, selon le matériel. */
export function homeStarters(coach, { beginner = true } = {}) {
  const byId = id => EXERCISE_CATALOG.find(c => c.id === id);
  const out = [];
  HOME_SLOTS.forEach((slot, i) => {
    const order = beginner && BEGINNER_FIRST[i] ? BEGINNER_FIRST[i] : slot;
    const id = order.find(x => byId(x) && doableAtHome(byId(x), coach));
    if (id && !out.includes(id)) out.push(id);
  });
  return out;
}

/** Ligne pour le coach IA. */
export function equipmentLine(state) {
  const coach = (state && state.coach) || {};
  const p = placeOf(coach);
  const days = p === 'home' ? [] : homeDaysOf(coach);
  const once = days.length ? ` Exceptionnellement à la maison le ${days.join(', le ')} (matériel : ${equipmentText(coach)}) : ces jours-là, ne propose que des exercices faisables avec ce matériel.` : '';
  if (p === 'gym') return `Lieu d’entraînement : en salle.${once}`;
  return `Lieu d’entraînement : ${p === 'home' ? 'chez soi uniquement' : 'en salle et chez soi'}. Matériel à la maison : ${equipmentText(coach)}. ${p === 'home' ? 'Ne propose que des exercices faisables avec ce matériel.' : ''}${once}`.trim();
}

/** Matériel de la maison en clair : « haltères, banc » ou « aucun (poids du corps seulement) ». */
export function equipmentText(coach) {
  return equipmentOf(coach).map(equipLabel).join(', ').toLowerCase() || 'aucun (poids du corps seulement)';
}
