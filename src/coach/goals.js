// 4.60 (Gabin : « mon objectif c'est perdre du poids, mais j'aimerais aussi m'améliorer en tractions ; plusieurs objectifs,
// et le coach se débrouille pour assembler tout ça ») : objectif principal (coach.mainGoal) + objectifs en plus
// (coach.goals, MAX_EXTRA_GOALS au plus), même forme : { kind, text, questId?, arena?, target?, deadline?, startWeight?, createdAt }.
// Fonctions pures, sans autre import (utilisées par le choix des formes de séries, les séances, le test de max…).
export const GOAL_KINDS = ['strength', 'muscle', 'reps', 'weight', 'general'];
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
export const sameGoal = (a, b) => !!(a && b && a.kind === b.kind && (a.questId || '') === (b.questId || '') && (a.arena || '') === (b.arena || ''));
