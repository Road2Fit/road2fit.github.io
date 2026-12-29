// 4.66 : mode « Pro » du suivi des muscles (demande de Gabin : « basique, avancé et pro ; dans le mode pro les muscles encore
// sous-divisés : épaules, dorsaux… quel muscle est vraiment visé par l'exercice »).
// Le coach PROGRAMME toujours avec les 14 muscles du mode avancé (les repères de volume des études sont donnés par muscle) ;
// le mode Pro AJOUTE le détail des portions : ce que chaque exercice vise, le volume de chaque portion, la silhouette détaillée.
// `parent` = muscle du mode avancé (FINE_GROUPS de muscles.js).
import { PRO_BY_CATALOG_ID } from './proMuscles.generated';
import { EXERCISE_CATALOG, normSearch } from './catalog';
import { liveId } from './moveLibrary';
import { fineGroupOf } from './muscles';

export const PRO_MUSCLES = [
  { id: 'pec_haut', label: 'Pectoraux (haut)', short: 'Haut des pecs', parent: 'Pectoraux' },
  { id: 'pec_bas', label: 'Pectoraux (milieu et bas)', short: 'Milieu / bas des pecs', parent: 'Pectoraux' },
  { id: 'grand_dorsal', label: 'Grand dorsal (et grand rond)', short: 'Grand dorsal', parent: 'Dos' },
  { id: 'trap_haut', label: 'Trapèzes (haut)', short: 'Haut des trapèzes', parent: 'Dos' },
  { id: 'milieu_dos', label: 'Milieu du dos (trapèzes moyens, rhomboïdes)', short: 'Milieu du dos', parent: 'Dos' },
  { id: 'delt_ant', label: 'Deltoïde antérieur (avant de l’épaule)', short: 'Deltoïde avant', parent: 'Épaules' },
  { id: 'delt_lat', label: 'Deltoïde latéral (côté de l’épaule)', short: 'Deltoïde latéral', parent: 'Épaules' },
  { id: 'delt_post', label: 'Deltoïde postérieur (arrière de l’épaule)', short: 'Deltoïde arrière', parent: 'Épaules' },
  { id: 'coiffe', label: 'Coiffe des rotateurs', short: 'Coiffe', parent: 'Épaules' },
  { id: 'biceps', label: 'Biceps', short: 'Biceps', parent: 'Biceps' },
  { id: 'brachial', label: 'Brachial (sous le biceps)', short: 'Brachial', parent: 'Biceps' },
  { id: 'tri_long', label: 'Triceps (longue portion)', short: 'Triceps longue portion', parent: 'Triceps' },
  { id: 'tri_court', label: 'Triceps (portions latérale et médiale)', short: 'Triceps latéral / médial', parent: 'Triceps' },
  { id: 'avb_flech', label: 'Avant-bras : fléchisseurs (la prise)', short: 'Fléchisseurs', parent: 'Avant-bras' },
  { id: 'avb_ext', label: 'Avant-bras : extenseurs et brachio-radial', short: 'Extenseurs', parent: 'Avant-bras' },
  { id: 'grand_droit', label: 'Grand droit (« tablettes »)', short: 'Grand droit', parent: 'Abdominaux' },
  { id: 'transverse', label: 'Transverse (gainage profond)', short: 'Transverse', parent: 'Abdominaux' },
  { id: 'obliques', label: 'Obliques', short: 'Obliques', parent: 'Obliques' },
  { id: 'lombaires', label: 'Lombaires (érecteurs du rachis)', short: 'Lombaires', parent: 'Lombaires' },
  { id: 'vastes', label: 'Quadriceps : vastes', short: 'Vastes', parent: 'Quadriceps' },
  { id: 'droit_femoral', label: 'Quadriceps : droit fémoral', short: 'Droit fémoral', parent: 'Quadriceps' },
  { id: 'ischios', label: 'Ischio-jambiers', short: 'Ischios', parent: 'Ischio-jambiers' },
  { id: 'grand_fessier', label: 'Grand fessier', short: 'Grand fessier', parent: 'Fessiers' },
  { id: 'moyen_fessier', label: 'Moyen et petit fessier (abducteurs)', short: 'Moyen fessier', parent: 'Hanches' },
  { id: 'adducteurs', label: 'Adducteurs (intérieur de cuisse)', short: 'Adducteurs', parent: 'Hanches' },
  { id: 'gastro', label: 'Mollets : gastrocnémiens (jambes tendues)', short: 'Gastrocnémiens', parent: 'Mollets' },
  { id: 'soleaire', label: 'Mollets : soléaire (genoux fléchis)', short: 'Soléaire', parent: 'Mollets' },
];
export const PRO_IDS = new Set(PRO_MUSCLES.map(m => m.id));
export const proInfo = id => PRO_MUSCLES.find(m => m.id === id) || null;
export const proOfParent = parent => PRO_MUSCLES.filter(m => m.parent === parent);

// ---- Portions d'un exercice ----

const byName = {};
EXERCISE_CATALOG.forEach(c => { byName[normSearch(c.name)] = c.id; if (c.aka) byName[normSearch(c.aka)] = c.id; });

/**
 * Portions travaillées par un exercice { catalogId, name, category, type, muscle } :
 * [{ id, w, label }] (w = 1 principal, 0.5 secondaire), principal d'abord. `approx` = exercice perso sans fiche :
 * on donne les portions de son muscle principal (estimation).
 */
export function proMusclesOf(item) {
  if (!item || (item.type && item.type !== 'strength')) return [];
  const known = liveId(item.catalogId);
  const id = (known && PRO_BY_CATALOG_ID[known] && known) || byName[normSearch(item.name || '')];
  const table = id && PRO_BY_CATALOG_ID[id];
  // un muscle choisi à la main (exercice perso) l'emporte sur la table
  const own = item.muscle && !item.catalogId;
  if (table && !own) return Object.entries(table).map(([k, w]) => ({ id: k, w, label: proInfo(k).label })).sort((a, b) => b.w - a.w);
  const subs = proOfParent(fineGroupOf(item));
  return subs.map(m => ({ id: m.id, w: 1, label: m.label, approx: true }));
}
/** Portions principales seulement (pour la silhouette de la séance). */
export const proMainOf = item => proMusclesOf(item).filter(m => m.w === 1).map(m => m.id);
/** Exercices du catalogue dont cette portion est le travail principal. */
export const catalogForPro = id => Object.keys(PRO_BY_CATALOG_ID).filter(c => PRO_BY_CATALOG_ID[c][id] === 1);
