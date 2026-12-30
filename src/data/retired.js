// Exercices déjà suivis dont le nom a été raccourci ou qui faisaient doublon (4.78, demande de Gabin).
// Règle : AUCUNE séance n'est jamais perdue. Un doublon devient l'exercice gardé ; si la personne suit déjà les deux, le doublon
// disparaît de sa liste seulement s'il n'a NI séance, NI record, NI place dans une séance préparée ou un programme (sinon il reste tel quel).
import { EXERCISE_CATALOG } from './catalog';
import { RETIRED } from './moveLibrary';
import { sameGoal } from '../coach/goals';

const CAT = Object.fromEntries(EXERCISE_CATALOG.map(c => [c.id, c]));
/** Noms de catalogue changés sans parenthèse. */
const RENAMED = { x_calf_eccentric: ['Mollets Descente Lente Une Jambe'] };
/** Noms des doublons retirés : l'exercice suivi prend le nom de l'exercice gardé, sauf si la personne l'avait renommé. */
const RETIRED_NAMES = {
  ai_traction_isometrique_en_haut_lockout: 'Traction Isométrique en Haut (Lockout)',
  x_wrist_flex_ecc: 'Curl Poignets, Descente Lente', x_wrist_ext_ecc: 'Extension des Poignets, Descente Lente', x_pause_squat: 'Squat Barre avec Pause en Bas',
  x_rkc_plank: 'Planche RKC, Contraction Maximale (en secondes)', x_speed_rdl: 'Soulevé de Terre Roumain Rapide', x_pullup_weighted: 'Tractions Lestées', x_pullup_band: 'Tractions avec Élastique',
  x_db_front_squat_heels: 'Front Squat Haltères Talons Surélevés', x_band_pulldown_seated: 'Tirage Vertical à l’Élastique Assis', x_towel_leg_curl: 'Leg Curl avec Serviette au Sol',
  x_fly_incline_twist: 'Écartés Incliné Haltères avec Rotation', x_row_cable_supinate: 'Rowing Debout Poulie avec Rotation',
};
const isStart = h => !h || h.isStart || /^point de d[ée]part/i.test(String(h.note || ''));
const hasSessions = q => (Array.isArray(q.history) ? q.history.some(h => !isStart(h)) : !!q.history); // historique illisible : dans le doute, gardé

function rename(q) {
  const c = q && q.catalogId && CAT[q.catalogId];
  if (!c || q.name === c.name) return q;
  if (q.name !== c.aka && !(RENAMED[c.id] || []).includes(q.name)) return q; // nom choisi par la personne : gardé
  return { ...q, name: c.name, ...(c.timed && q.timed === undefined ? { timed: true } : {}) };
}

const swapIds = (ids, map) => (Array.isArray(ids) && ids.some(i => map[i]) ? [...new Set(ids.map(i => map[i] || i))] : ids);
function fixGoal(g, questMap) {
  if (!g || typeof g !== 'object') return g;
  let out = g;
  const set = patch => { out = { ...out, ...patch }; };
  if (questMap[g.questId]) set({ questId: questMap[g.questId] });
  const ids = swapIds(g.questIds, questMap);
  if (ids !== g.questIds) set({ questIds: ids });
  const cat = g.gesture && swapIds(g.gesture.ids, RETIRED);
  if (g.gesture && cat !== g.gesture.ids) set({ gesture: { ...g.gesture, ids: cat } });
  return out;
}

/** Sauvegarde mise aux noms et exercices actuels (même objet si rien ne change). */
export function followRenames(state) {
  if (!state || !Array.isArray(state.quests)) return state;
  const owned = new Set(state.quests.map(q => q && q.catalogId));
  const co = state.coach && typeof state.coach === 'object' ? state.coach : {};
  const refs = JSON.stringify([Object.keys(state.maxRecords || {}), co.plan, co.planBackup, co.program, co.exStyles]); // encore utilisé ailleurs
  const used = q => hasSessions(q) || refs.includes(JSON.stringify(String(q.id)));
  // deux doublons du même exercice : celui qui sert vraiment devient l'exercice gardé
  const heir = {};
  state.quests.forEach(q => { const t = q && RETIRED[q.catalogId]; if (t && !owned.has(t) && (!heir[t] || (!hasSessions(heir[t]) && hasSessions(q)))) heir[t] = q; });
  const questMap = {}; // doublon retiré de la liste → exercice gardé
  let changed = false;
  const quests = [];
  state.quests.forEach(q0 => {
    const target = q0 && RETIRED[q0.catalogId];
    let q = q0;
    if (target && CAT[target]) {
      if (heir[target] === q0) {
        q = { ...q0, catalogId: target, ...(q0.name === RETIRED_NAMES[q0.catalogId] ? { name: CAT[target].name } : {}) };
      } else if (!used(q0)) {
        const kept = heir[target] || state.quests.find(x => x && x.catalogId === target);
        if (kept) { questMap[q0.id] = kept.id; changed = true; return; }
      }
    }
    q = rename(q);
    if (q !== q0) changed = true;
    quests.push(q);
  });
  const coach = state.coach;
  let nextCoach = coach;
  if (coach && typeof coach === 'object') {
    const mainGoal = fixGoal(coach.mainGoal, questMap);
    const moved = Array.isArray(coach.goals) ? coach.goals.map(g => fixGoal(g, questMap)) : null;
    // deux objectifs devenus identiques après le remplacement : un seul reste
    const goals = moved ? moved.filter((g, i) => !((g !== coach.goals[i] || mainGoal !== coach.mainGoal) && sameGoal(g, mainGoal)) && !(g !== coach.goals[i] && moved.some((o, k) => k !== i && sameGoal(o, g) && (o === coach.goals[k] || k < i)))) : coach.goals;
    if (mainGoal !== coach.mainGoal || (Array.isArray(goals) && goals.length !== coach.goals.length) || (Array.isArray(goals) && goals.some((g, i) => g !== coach.goals[i]))) nextCoach = { ...coach, mainGoal, goals };
  }
  if (!changed && nextCoach === coach) return state;
  return { ...state, quests, ...(nextCoach !== coach ? { coach: nextCoach } : {}) };
}
