// 4.65 : objectifs qui mettent en place un petit programme (demande de Gabin : « progresser musculairement dans mon sport »,
// puis « un maximum d'objectifs, cohérents avec des programmes d'entraînement, sans options indigestes »).
// setupGoal(state, goal, today) → { state, goal } : ajoute les exercices du programme (s'ils manquent), règle les sauts,
// et garde dans goal.questIds les exercices que le coach place ensuite dans les séances (2 au plus par séance, sessions.js).
// Rien n'est retiré : la personne garde ses exercices ; « Annuler » du coach IA retire ceux ajoutés.
import { EXERCISE_CATALOG } from '../data/catalog';
import { sportInfo } from '../data/sports';
import { sportPerf } from '../data/sportPerf';
import { fineGroupOf } from '../data/muscles';
import { makeQuestFromCatalog } from '../lib/questFactory';
import { doable } from './equipment';

const cat = id => EXERCISE_CATALOG.find(c => c.id === id);
const isPly = id => String(id).startsWith('ply_');
// explosivité : saut vertical, saut en longueur, réactivité (pogo), haut du corps (lancer au médecine-ball) (Markovic 2007)
export const POWER_JUMPS = ['ply_squat_jump', 'ply_broad_jump', 'ply_pogo', 'ply_mb_chest_pass'];

/**
 * Programme de chaque objectif : liste de « postes », chacun = exercices possibles (le premier faisable est ajouté).
 * group: true → un exercice déjà suivi du même muscle précis suffit (forme générale : pas de doublon de mouvement).
 */
export const GOAL_PACKS = {
  // amplitude complète, positions étirées : ischios, hanches, quadriceps en bas du squat, épaules / grand dorsal (Alizadeh 2023)
  mobility: [['fp_rdl'], ['fp_bulgarian', 'home_lunge'], ['fp_goblet', 'home_squat'], ['fp_db_pullover']],
  // grands mouvements du quotidien : s'accroupir, monter une marche (équilibre), tirer, pousser, gainage (OMS 2020, Sherrington 2019)
  health: [['fp_goblet', 'home_squat'], ['fp_step_up', 'home_lunge'], ['fp_db_row', 'fp_inverted_row'], ['pushups', 'home_incline_pushups'], ['fp_plank']].map(p => ({ ids: p, group: true })),
};

/** Postes du programme d'un objectif (sport : exercices de prévention + exercices de force du programme de performance). */
export function goalPack(goal) {
  if (!goal) return [];
  if (goal.kind === 'sport') {
    const sp = sportInfo(goal.sport);
    const perf = sportPerf(sp.id);
    return [...new Set([...(perf.pack || []).filter(id => !isPly(id)), ...(sp.exercises || [])])].filter(cat).map(id => ({ ids: [id] }));
  }
  return (GOAL_PACKS[goal.kind] || []).map(p => (Array.isArray(p) ? { ids: p } : p));
}

/** Sauts du programme : ceux du sport, ou le paquet général pour l'explosivité. */
export function goalJumps(goal) {
  if (!goal) return { ids: [], perWeek: 0 };
  if (goal.kind === 'sport') { const perf = sportPerf(sportInfo(goal.sport).id); return { ids: (perf.pack || []).filter(isPly), perWeek: perf.perWeek || 0 }; }
  if (goal.kind === 'power') return { ids: POWER_JUMPS, perWeek: 2 };
  return { ids: [], perWeek: 0 };
}

/** Met en place le programme de l'objectif. */
export function setupGoal(state, goal, today) {
  const pack = goalPack(goal);
  const jumps = goalJumps(goal);
  if (!pack.length && !jumps.ids.length) return { state, goal };
  const coach = (state && state.coach) || {};
  let quests = [...((state && state.quests) || [])];
  const active = quests.filter(q => q.type === 'strength' && !q.paused);
  const add = c => {
    const { quest } = makeQuestFromCatalog(c, { ...state, quests }, today, 'ajouté pour ton objectif');
    quests = [...quests, quest];
    return quest.id;
  };
  const ids = [];
  pack.forEach(p => {
    const have = active.find(q => p.ids.includes(q.catalogId));
    if (have) { ids.push(have.id); return; }
    const c = p.ids.map(cat).find(x => x && doable(x, coach));
    if (!c) return;
    if (p.group) {
      const fg = fineGroupOf(c);
      const same = active.find(q => q.type === 'strength' && fineGroupOf(q) === fg);
      if (same) { ids.push(same.id); return; }
    }
    ids.push(add(c));
  });
  let plyo = coach.plyo;
  if (jumps.ids.length) {
    jumps.ids.filter(id => !quests.some(q => q.catalogId === id)).map(cat).filter(c => c && doable(c, coach)).forEach(add);
    if (jumps.perWeek) plyo = { ...(coach.plyo || {}), perWeek: Math.max(jumps.perWeek, Number((coach.plyo || {}).perWeek) || 0) };
  }
  const age = Number((coach.profile || {}).age) || 0;
  const g = { ...goal, ...(ids.length ? { questIds: [...new Set(ids)] } : {}), ...(goal.kind === 'health' && age >= 60 ? { power: true } : {}) };
  const nextCoach = { ...coach, ...(plyo ? { plyo } : {}), ...(goal.kind === 'sport' && goal.sport ? { sport: goal.sport } : {}) };
  return { state: { ...state, quests, coach: nextCoach }, goal: g };
}
