// 4.60 (Gabin : « mon objectif c'est perdre du poids, mais j'aimerais aussi m'améliorer en tractions ; plusieurs objectifs,
// et le coach se débrouille pour assembler tout ça ») : objectif principal (coach.mainGoal) + objectifs en plus
// (coach.goals, MAX_EXTRA_GOALS au plus), même forme : { kind, text, questId?, arena?, target?, deadline?, startWeight?, createdAt }.
// Fonctions pures, sans autre import (utilisées par le choix des formes de séries, les séances, le test de max…).
export const GOAL_KINDS = ['strength', 'muscle', 'reps', 'weight', 'general', 'sport', 'power', 'mobility', 'health'];
export const MAX_EXTRA_GOALS = 4;

const valid = g => !!(g && typeof g === 'object' && GOAL_KINDS.includes(g.kind));
export const extraGoals = coach => (coach && Array.isArray(coach.goals) ? coach.goals.filter(valid) : []);
/** Tous les objectifs, le principal d'abord. */
export const allGoals = coach => [...(coach && valid(coach.mainGoal) ? [coach.mainGoal] : []), ...extraGoals(coach)];
const exerciseGoal = g => (g.kind === 'strength' || g.kind === 'reps') && !!g.questId;
/** Objectif qui vise cet exercice (force ou répétitions), le principal d'abord. */
export const goalFor = (coach, questId) => allGoals(coach).find(g => exerciseGoal(g) && g.questId === questId) || null;
/** Exercices visés par un objectif : le coach les met dans chaque séance où ils ont leur place, en premier. */
export const focusQuestIds = coach => [...new Set(allGoals(coach).filter(exerciseGoal).map(g => g.questId))];
/** Groupes musculaires visés par un objectif « plus de muscle ». */
export const muscleGoalArenas = coach => [...new Set(allGoals(coach).filter(g => g.kind === 'muscle' && g.arena).map(g => g.arena))];
/** Objectif de poids (le principal s'il en est un). */
export const weightGoal = coach => allGoals(coach).find(g => g.kind === 'weight' && Number(g.target) > 0) || null;
/** Même cible (même type et même exercice ou groupe) : un objectif en plus la remplace au lieu de s'ajouter. */
export const sameGoal = (a, b) => !!(a && b && a.kind === b.kind && (a.questId || '') === (b.questId || '') && (a.arena || '') === (b.arena || '') && gestureKey(a) === gestureKey(b));
/** 4.74 : objectif sur un geste précis trouvé par le coach ({ kind: 'sport', sport, gesture: { label, ids, sources } }). */
const gestureKey = g => String((g.gesture && g.gesture.label) || '').toLowerCase();
/** 4.65 : objectif « progresser dans mon sport » ({ kind: 'sport', sport, questIds }) : exercices du sport ajoutés à la liste. */
export const sportGoal = coach => allGoals(coach).find(g => g.kind === 'sport') || null;
/** Exercices du programme d'un objectif (sport, souplesse, santé : goalSetup.js) : le coach en met jusqu'à 2 par séance, où ils ont leur place. */
export const packQuestIds = coach => [...new Set(allGoals(coach).filter(g => Array.isArray(g.questIds)).flatMap(g => g.questIds))];
/** Objectif qui demande un exercice explosif par séance (explosivité ; santé après 60 ans : la puissance compte pour l'autonomie, Byrne 2016). */
export const powerGoal = coach => allGoals(coach).find(g => g.kind === 'power' || (g.kind === 'health' && g.power)) || null;
/** 4.65 (Gabin : « 3 répétitions à 100 kg au squat ») : répétitions visées à une charge donnée. Lourd (≤ 6 reps) = travail de force. */
export const goalLoad = g => (g && g.kind === 'reps' && Number(g.load) > 0 ? Number(g.load) : 0);
/** 5.7 : exercices avec un objectif de FORCE (max visé, ou ≤ 6 reps à une charge donnée) : travaillés lourd, quel que soit le cycle. */
export const strengthQuestIds = coach => [...new Set(allGoals(coach).filter(g => g.questId && methodKind(g) === 'strength').map(g => g.questId))];
export const methodKind = g => (!g ? null : goalLoad(g) && (!Number(g.target) || Number(g.target) <= 6) ? 'strength' : g.kind);
