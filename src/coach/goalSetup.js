// 4.65 : objectifs qui mettent en place un petit programme (demande de Gabin : « progresser musculairement dans mon sport »,
// puis « un maximum d'objectifs, cohérents avec des programmes d'entraînement, sans options indigestes »).
// setupGoal(state, goal, today) → { state, goal } : ajoute les exercices du programme (s'ils manquent), règle les sauts,
// et garde dans goal.questIds les exercices que le coach place ensuite dans les séances (2 au plus par séance, sessions.js).
// Rien n'est retiré : la personne garde ses exercices ; « Annuler » du coach IA retire ceux ajoutés.
import { EXERCISE_CATALOG } from '../data/catalog';
import { sportInfo } from '../data/sports';
import { sportArmIds, sportPerf } from '../data/sportPerf';
import { fineGroupOf } from '../data/muscles';
import { makeQuestFromCatalog } from '../lib/questFactory';
import { FAST_PULL, doable } from './equipment';
import { MAX_EXTRA_GOALS, allGoals, extraGoals, sameGoal } from './goals';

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
    return [...new Set([...(perf.pack || []).filter(id => !isPly(id)), ...sportArmIds(sp.id).filter(id => !isPly(id)), ...(sp.exercises || [])])].filter(cat).map(id => ({ ids: [id] }));
  }
  return (GOAL_PACKS[goal.kind] || []).map(p => (Array.isArray(p) ? { ids: p } : p));
}

/** Sauts du programme : ceux du sport, ou le paquet général pour l'explosivité. */
export function goalJumps(goal) {
  if (!goal) return { ids: [], perWeek: 0 };
  if (goal.kind === 'sport') { const perf = sportPerf(sportInfo(goal.sport).id); return { ids: [...(perf.pack || []), ...sportArmIds(sportInfo(goal.sport).id)].filter(isPly), perWeek: perf.perWeek || 0 }; }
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

/** Exercices du geste du sport (volley : l'attaque) pas encore suivis et faisables là où la personne s'entraîne. */
export function missingArm(state, sport) {
  const have = new Set(((state && state.quests) || []).map(q => q.catalogId));
  return sportArmIds(sport).filter(id => !have.has(id)).map(cat).filter(c => c && doable(c, (state && state.coach) || {}));
}
/** Le coach donne-t-il déjà la priorité au geste de ce sport ? (objectif « progresser dans mon sport » + au moins un exercice suivi) */
export const armOn = (state, sport) => sportArmIds(sport).length > 0 && !missingArm(state, sport).length
  && allGoals((state && state.coach) || {}).some(g => g.kind === 'sport' && !g.gesture && (g.sport || (state.coach || {}).sport) === sport);

/**
 * 4.73 (Gabin : « me les proposer en priorité si je veux m'améliorer au volley ») : ajoute les exercices du geste et l'objectif
 * « Progresser au volley » s'il n'existe pas (en plus de l'objectif principal). Les sauts et le reste ne changent pas.
 */
export function startArm(state, sport, today) {
  let quests = [...(state.quests || [])];
  missingArm(state, sport).forEach(c => { quests = [...quests, makeQuestFromCatalog(c, { ...state, quests }, today, 'ajouté pour ton objectif').quest]; });
  const coach = { ...(state.coach || {}), sport, armAsked: sport };
  if (!allGoals(coach).some(g => g.kind === 'sport' && !g.gesture && (g.sport || sport) === sport)) {
    const goal = { kind: 'sport', sport, text: `Progresser ${sportInfo(sport).au}`, createdAt: today };
    if (!coach.mainGoal) coach.mainGoal = goal;
    else if (coach.mainGoal.kind === 'sport' && !coach.mainGoal.gesture) coach.mainGoal = goal; // un autre sport : remplacé
    else coach.goals = [...(coach.goals || []).filter(g => !sameGoal(g, goal)), goal];
  }
  return { ...state, quests, coach };
}

/**
 * 5.5 : lancers possibles ou non dans la salle. « Non » : si la personne travaille un geste de sport dont le programme contient le
 * pull-over poulie (volley), il est ajouté d'office à ses exercices pour prendre la place du lancer (rien en double).
 */
export function setThrows(state, ok, today) {
  const coach = { ...(state.coach || {}), throwsOk: !!ok };
  const next = { ...state, coach };
  const wants = !ok && allGoals(coach).some(g => g.kind === 'sport' && !g.gesture && sportArmIds(g.sport || coach.sport).includes(FAST_PULL));
  const c = cat(FAST_PULL);
  if (!wants || !c || !doable(c, coach) || (state.quests || []).some(q => q.catalogId === FAST_PULL)) return next;
  return { ...next, quests: [...(state.quests || []), makeQuestFromCatalog(c, next, today, 'ajouté pour remplacer le lancer').quest] };
}

/** Objectif en plus qui serait remplacé par un nouveau (déjà MAX_EXTRA_GOALS) : dit à la personne AVANT d'appliquer. */
export function goalPushedOut(state, goal) {
  const c = (state && state.coach) || {};
  const ex = extraGoals(c).filter(g => !sameGoal(g, goal));
  return c.mainGoal && !sameGoal(c.mainGoal, goal) && ex.length >= MAX_EXTRA_GOALS ? ex[0] : null;
}
export const gestureGoal = (program, today) => ({
  kind: 'sport', sport: program.sport || 'autre', text: program.title, createdAt: today,
  gesture: { label: program.title, ids: program.items.filter(i => i.catalogId).map(i => i.catalogId), sources: program.sources || [] },
});

/**
 * 4.74 (Gabin : le coach cherche les exercices d'un geste et les intègre à la routine) : ajoute les exercices du programme et
 * un objectif « geste » ; les séances leur donnent la priorité (sessions.js, armPrograms). Sport habituel et sauts inchangés.
 */
export function startGesture(state, program, today) {
  const goal = gestureGoal(program || { items: [] }, today);
  if (!goal.gesture.ids.length) return state;
  let quests = [...(state.quests || [])];
  goal.gesture.ids.filter(id => !quests.some(q => q.catalogId === id)).map(cat).filter(Boolean)
    .forEach(c => { quests = [...quests, makeQuestFromCatalog(c, { ...state, quests }, today, 'ajouté pour ton objectif').quest]; });
  const coach = { ...(state.coach || {}) };
  if (!coach.mainGoal || sameGoal(coach.mainGoal, goal)) coach.mainGoal = goal;
  else coach.goals = [...extraGoals(coach).filter(g => !sameGoal(g, goal)), goal].slice(-MAX_EXTRA_GOALS);
  return { ...state, quests, coach };
}
