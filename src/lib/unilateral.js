// 4.58 (Gabin : curl poignets fait avec un haltère, main gauche puis main droite à chaque série ; « s'il y a des exercices
// qui se font main droite puis main gauche, le suivi de séance doit gérer ça ») : exercices faits UN CÔTÉ APRÈS L'AUTRE.
//  - q.unilateral : choix de la personne (true / false) pour CET exercice ; absent = d'après le catalogue ou le nom ;
//  - répétitions notées PAR CÔTÉ ; une série = côté gauche puis côté droit, sans repos entre les deux.
import { fullName } from '../data/shortNames';
import { liveId } from '../data/moveLibrary';
import { EXERCISE_CATALOG } from '../data/catalog';
import { arenaOf, isLegArena } from '../data/muscles';

// noms d'exercices faits un côté après l'autre (répétitions comptées par côté)
export const UNI_NAME = /bulgare|une jambe|un bras|une main|main par main|unilat|pistol|archer|concentr|single.?leg|split squat|un côté puis/i;

// 4.60.6 (Gabin : « main droite / main gauche sur des tractions ou du développé couché, ça n'a pas de sens ») : exercices du
// catalogue qui PEUVENT se faire un côté puis l'autre (revu un par un le 04/12/2026) : haltères à une main, poulie à poignée
// simple, machines iso-latérales (bras indépendants), machines de jambes faisables à une jambe, gainage latéral et
// rotations du tronc, calisthénie « archer » / pistol. Les autres (barres, Smith, tractions, dips, pompes, squats et soulevés
// de terre, haltérophilie, sauts à deux pieds…) n'ont pas l'option.
export const UNI_CAPABLE = new Set([
  // dos
  'fp_seated_row', 'fp_hammer_row', 'fp_db_row', 'fp_hammer_pulldown', 'fp_high_row', 'cal_archer_pullup',
  // pectoraux
  'fp_hammer_chest', 'fp_hammer_incline', 'fp_decline_press_machine', 'fp_cable_fly', 'cal_archer_pushup',
  // épaules et bras
  'fp_db_shoulder', 'fp_hammer_shoulder', 'fp_lateral_db', 'fp_lateral_cable', 'fp_front_raise', 'fp_ext_rotation',
  'fp_db_curl', 'fp_hammer_curl', 'fp_cable_curl', 'fp_incline_curl', 'fp_concentration_curl',
  'fp_pushdown', 'fp_overhead_ext_db', 'fp_overhead_ext_cable', 'fp_kickback', 'fp_wrist_curl', 'fp_wrist_curl_db',
  // jambes
  'leg_press', 'fp_leg_press_h', 'fp_leg_press_45', 'fp_leg_ext', 'fp_leg_curl_seat', 'fp_leg_curl_lying', 'fp_standing_leg_curl',
  'fp_calf_press', 'fp_calf_standing', 'fp_calf_seated', 'fp_glute_kickback', 'fp_multihip', 'fp_step_up', 'fp_bulgarian',
  'home_lunge', 'cal_pistol', 'ply_single_leg_hop',
  // abdos (un côté puis l'autre)
  'fp_side_plank', 'fp_woodchop', 'fp_pallof', 'fp_rotary_torso',
]);
// exercice perso (hors catalogue) : d'après le nom
const UNI_CAPABLE_NAME = /halt[èe]re|dumbbell|kettlebell|poulie|cable|iso.?lat|unilat|une main|un bras|une jambe|single|concentr|bulgare|pistol|archer|leg (ext|curl)|mollet|fente|step.?up|kickback|lat[ée]ral|rotation|b[ûu]cheron|woodchop|pallof/i;
const catalogOf = q => (q && q.catalogId ? EXERCISE_CATALOG.find(x => x.id === liveId(q.catalogId)) : null);

/** L'exercice PEUT-il se faire un côté puis l'autre ? (option proposée seulement dans ce cas) */
export function canUnilateral(q) {
  if (!q) return false;
  const c = catalogOf(q);
  if (c) return UNI_CAPABLE.has(c.id) || !!c.unilateral;
  return UNI_CAPABLE_NAME.test(String(q.name || '')) || UNI_NAME.test(String(q.name || ''));
}

/** L'exercice se fait-il un côté après l'autre ? (choix de la personne d'abord, puis catalogue, puis nom) */
export function isUnilateral(q) {
  if (!q) return false;
  if (!canUnilateral(q)) return false; // 4.60.6 : jamais sur un exercice qui ne s'y prête pas (même réglé avant)
  if (q.unilateral === true || q.unilateral === false) return q.unilateral;
  if (q.uni === true || q.uni === false) return q.uni; // exercice d'une séance (computeExerciseTarget)
  const c = catalogOf(q);
  if (c && c.unilateral) return true;
  return UNI_NAME.test(fullName(q.name));
}

/** Mot pour le côté : « jambe » pour les jambes, « côté » pour un gainage, sinon « main ». */
export function sideWord(q) {
  const n = String((q && q.name) || '').toLowerCase();
  if (/gainage|planche|plank/.test(n)) return 'côté';
  try { if (isLegArena(arenaOf(q))) return 'jambe'; } catch (e) { /* rien */ }
  return 'main';
}

/** Libellé d'un côté : « Main gauche », « Jambe droite », « Côté gauche ». */
export function sideLabel(q, side) {
  const w = sideWord(q);
  const g = side === 'L' ? (w === 'côté' ? 'gauche' : 'gauche') : 'droit' + (w === 'côté' ? '' : 'e');
  return `${w.charAt(0).toUpperCase()}${w.slice(1)} ${g}`;
}

// ---------- 4.60.6 : abdos, partie centrale / oblique droit / oblique gauche ----------
// Gabin : « sur la Hammer Strength (Oblique Crunch), 2 séries pour le centre (transverse), 2 pour l'oblique droit, 2 pour
// l'oblique gauche ». Seulement sur les machines qui le permettent (siège ou buste qui tourne).
export const ZONE_CAPABLE = new Set(['hs_oblique_crunch', 'tg_total_abdominal']);
export const ZONES = [
  { id: 'center', label: 'Centre (grand droit, transverse)', short: 'Centre' },
  { id: 'right', label: 'Oblique droit', short: 'Oblique droit' },
  { id: 'left', label: 'Oblique gauche', short: 'Oblique gauche' },
];
const ZONE_NAME = /oblique/i;
// 4.72 (Gabin : « une série de gainage au centre, une sur le bras droit, une sur le bras gauche ») : la planche aussi.
// right = appui sur le bras DROIT (oblique droit, celui du côté du sol) ; left = bras gauche.
const PLANKS = new Set(['fp_plank', 'x_hand_plank', 'x_trx_plank']);
const PLANK_NAME = /gainage|planche|plank/i;
const NOT_PLANK = /lat[ée]ral|side|cal[iy]s|pseudo|pompe|copenhag|rkc|dynami|oblique|commando|jack/i;
export function isPlank(q) {
  if (!q || q.type === 'cardio') return false;
  const c = catalogOf(q);
  if (c) return PLANKS.has(c.id);
  const n = String(q.name || '');
  return PLANK_NAME.test(n) && !NOT_PLANK.test(n);
}
export function canZones(q) {
  if (!q) return false;
  if (isPlank(q)) return true;
  const c = catalogOf(q);
  if (c) return ZONE_CAPABLE.has(c.id);
  return ZONE_NAME.test(String(q.name || ''));
}
/** Séries par zone choisies ({ center, right, left }, 0 à 6 chacune) ; null si l'option n'est pas prise ou impossible. */
export function zonesOf(q) {
  if (!canZones(q) || !q.zones || typeof q.zones !== 'object') return null;
  const z = Object.fromEntries(ZONES.map(({ id }) => [id, Math.max(0, Math.min(6, Math.round(Number(q.zones[id]) || 0)))]));
  return ZONES.some(({ id }) => z[id] > 0) ? z : null;
}
/** Liste des zones série par série (centre d'abord, puis oblique droit, puis gauche). */
export const zoneList = z => (z ? ZONES.flatMap(({ id }) => Array(z[id]).fill(id)) : null);
export const zoneLabel = (id, q) => (isPlank(q) ? PLANK_LABELS[id] || PLANK_LABELS.center : (ZONES.find(z => z.id === id) || {}).short || '');
const PLANK_LABELS = { center: 'Centre', right: 'Bras droit', left: 'Bras gauche' };

/** Répartition proposée quand on coche : planche 1 / 1 / 1, machine à obliques 2 / 2 / 2. */
export const defaultZones = q => (isPlank(q) ? { center: 1, right: 1, left: 1 } : { center: 2, right: 2, left: 2 });
/** Des séries sur les côtés sont-elles notées ? */
export const hasSides = zones => Array.isArray(zones) && zones.some(z => z === 'right' || z === 'left');
/** Planche déjà faite (n séries) : répartition la plus probable, corrigeable série par série. */
export function guessZones(n) {
  if (n <= 1) return ['center'];
  if (n === 2) return ['right', 'left'];
  const k = Math.floor(n / 3);
  return [...Array(n - 2 * k).fill('center'), ...Array(k).fill('right'), ...Array(k).fill('left')];
}
export const nextZone = z => (z === 'right' ? 'left' : z === 'left' ? 'center' : 'right');
/** Zones prêtes à enregistrer : même longueur que les séries, une série sans zone d'une planche = au centre ; null si rien sur les côtés. */
export function cleanZones(q, zones, n) {
  if (!Array.isArray(zones) || !canZones(q)) return null;
  const list = Array.from({ length: n }, (_, i) => (['center', 'right', 'left'].includes(zones[i]) ? zones[i] : isPlank(q) ? 'center' : null));
  return isPlank(q) ? (hasSides(list) ? list : null) : list.some(Boolean) ? list : null;
}
const ZONE_NOTE = { center: 'centre', right: 'oblique droit', left: 'oblique gauche' };
/** « centre 45 · oblique droit 30 · oblique gauche 30 » (note de la séance). */
export function zoneNote(zones, setDetails) {
  if (!Array.isArray(zones) || !Array.isArray(setDetails) || zones.length !== setDetails.length || !zones.some(Boolean)) return '';
  return Object.keys(ZONE_NOTE).filter(z => zones.includes(z)).map(z => `${ZONE_NOTE[z]} ${setDetails.filter((_, i) => zones[i] === z).join('-')}`).join(' · ');
}
/** Choix de la personne gardé dans l'exercice (et la séance perso repart de ce choix, pas des anciennes séries). */
export function withZones(state, questId, zones) {
  const plan = state.coach && state.coach.plan;
  const base = plan && plan.base && plan.base[questId] ? Object.fromEntries(Object.entries(plan.base).filter(([id]) => id !== questId)) : null;
  return {
    ...state,
    quests: (state.quests || []).map(x => (x.id === questId ? { ...x, zones: zones || null } : x)),
    ...(base ? { coach: { ...state.coach, plan: { ...plan, base } } } : {}),
  };
}
// côtés d'une planche = du gainage latéral : mêmes muscles que cet exercice du catalogue
export const SIDE_PLANK = { catalogId: 'fp_side_plank', name: 'Gainage Latéral', category: 'Abdominaux', type: 'strength', unit: 'reps', timed: true };
/** Séries d'une séance par muscles travaillés : [{ quest, n }]. Une série par côté = UNE série de gainage latéral. */
export function zoneParts(quest, entry) {
  const n = Array.isArray(entry.setDetails) ? entry.setDetails.length : Number(entry.sets) || 0;
  const z = entry.setZones;
  if (!hasSides(z) || z.length !== n || !isPlank(quest)) return [{ quest, n }];
  const sides = z.filter(x => x === 'right' || x === 'left').length;
  return [{ quest, n: n - sides }, { quest: SIDE_PLANK, n: sides / 2 }].filter(p => p.n > 0);
}
/** Côtés dits dans un texte (minuscules, sans accents), dans l'ordre : « centre », « bras droit », « côté gauche », « à droite »… */
export function readZones(text) {
  const out = [];
  const re = /\b(centre|central|milieu|(?:bras|cote|coude|avant bras|obliques?|appui)\s+(droite?|gauche)|a\s+(droite|gauche))\b/g;
  let m;
  while ((m = re.exec(String(text || '')))) {
    const side = m[2] || m[3];
    out.push(!side ? 'center' : side.startsWith('droit') ? 'right' : 'left');
  }
  return out;
}
