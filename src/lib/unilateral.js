// 4.58 (Gabin : curl poignets fait avec un haltère, main gauche puis main droite à chaque série ; « s'il y a des exercices
// qui se font main droite puis main gauche, le suivi de séance doit gérer ça ») : exercices faits UN CÔTÉ APRÈS L'AUTRE.
//  - q.unilateral : choix de la personne (true / false) pour CET exercice ; absent = d'après le catalogue ou le nom ;
//  - répétitions notées PAR CÔTÉ ; une série = côté gauche puis côté droit, sans repos entre les deux.
import { EXERCISE_CATALOG } from '../data/catalog';
import { arenaOf, isLegArena } from '../data/muscles';

// noms d'exercices faits un côté après l'autre (répétitions comptées par côté)
export const UNI_NAME = /bulgare|une jambe|un bras|une main|main par main|unilat|pistol|archer|concentr|single.?leg|split squat|un côté puis/i;

/** L'exercice se fait-il un côté après l'autre ? (choix de la personne d'abord, puis catalogue, puis nom) */
export function isUnilateral(q) {
  if (!q) return false;
  if (q.unilateral === true || q.unilateral === false) return q.unilateral;
  if (q.uni === true || q.uni === false) return q.uni; // exercice d'une séance (computeExerciseTarget)
  const c = q.catalogId ? EXERCISE_CATALOG.find(x => x.id === q.catalogId) : null;
  if (c && c.unilateral) return true;
  return UNI_NAME.test(String(q.name || ''));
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
