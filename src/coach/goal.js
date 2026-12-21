// Objectif principal donné au coach (coach.mainGoal) : où en est la personne. Fonctions pures.
// mainGoal = { kind: 'strength' | 'muscle' | 'reps' | 'weight' | 'general', text, questId?, arena?, target?, deadline?, startWeight?, createdAt }
import { coachBalance } from './advice';
import { coachRealEntries, coachSetsOf } from './settings';
import { estimateQuestMax } from '../lib/maxima';
import { addDaysISO } from '../lib/dates';
import { isTimedQuest } from '../lib/quests';
import { entryLoads } from '../lib/setLoads';

import { goalLoad } from './goals';

export { GOAL_KINDS } from './goals';

const lastWeight = state => {
  const w = (state.weightHistory || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
  return w ? Number(w.weightKg) : Number(state.userWeightKg) || 0;
};

/** { current, target, unit, pct (0-100 ou null), label, weeksLeft } */
export function goalProgress(state, goal, today) {
  if (!goal || !goal.kind) return null;
  const weeksLeft = goal.deadline ? Math.max(0, Math.ceil((Date.parse(`${goal.deadline}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 604800000)) : null;
  const q = goal.questId ? (state.quests || []).find(x => x.id === goal.questId) : null;
  const target = Number(goal.target) || 0;
  const out = (current, unit, label) => ({ current, target, unit, label, weeksLeft, pct: target > 0 && current !== null ? Math.max(0, Math.min(100, Math.round((current / target) * 100))) : null });
  if (goal.kind === 'strength' && q) {
    const est = estimateQuestMax(q, state, { useRpe: true, today });
    const cur = est && !est.empty && est.estimate ? Math.round(est.estimate * 2) / 2 : null;
    return out(cur, 'kg', cur ? `Max estimé : ${cur} kg${target ? ` sur ${target} kg visés` : ''}` : 'Max estimé après quelques séances');
  }
  if (goal.kind === 'reps' && q) {
    const since = addDaysISO(today, -90);
    // 4.60.2 (Gabin : « 10 reps, c'était avec de l'aide ; ma meilleure série c'est 8 sans aide, au test de max ») :
    // exercice au poids du corps (tractions, dips…) : un objectif de répétitions se compte SANS aide ni lest
    const bw = q.unit !== 'kg' && !isTimedQuest(q);
    const assistOf = (e, i) => (Array.isArray(e.setAssists) && e.setAssists[i] !== undefined ? Number(e.setAssists[i]) || 0 : Number(e.assistanceKg) || 0);
    const bestOf = list => list.reduce((b, e) => Math.max(b, ...coachSetsOf(e, 1, 0).map((r, i) => (!bw || assistOf(e, i) === 0 ? Number(r) || 0 : 0))), 0);
    const recent = coachRealEntries(q).filter(e => e.date >= since);
    // 4.65 : répétitions à une charge donnée (« 3 reps à 100 kg ») : seules les séries faites à cette charge ou plus comptent
    const load = goalLoad(goal);
    if (load && q.unit === 'kg') {
      const kgs = e => entryLoads(e);
      const best = recent.reduce((b, e) => { const L = kgs(e); return Math.max(b, ...coachSetsOf(e, 1, 0).map((r, i) => ((Number(L[i]) || 0) >= load - 0.01 ? Number(r) || 0 : 0))); }, 0);
      const fmt = String(load).replace('.', ',');
      if (best) return out(best, 'reps', `Meilleure série à ${fmt} kg ou plus : ${best} rep${best > 1 ? 's' : ''}${target ? ` sur ${target} visée${target > 1 ? 's' : ''}` : ''}`);
      const est = estimateQuestMax(q, state, { useRpe: true, today });
      const max = est && !est.empty && est.estimate ? est.estimate : 0;
      const can = max > load ? Math.floor(30 * (max / load - 1)) : 0;
      return { ...out(null, 'reps', max ? `Pas encore de série à ${fmt} kg : d’après ton max estimé (${Math.round(max * 2) / 2} kg), ${can ? `≈ ${can} rep${can > 1 ? 's' : ''} possible${can > 1 ? 's' : ''}` : 'pas encore une rep'}.` : `Pas encore de série à ${fmt} kg.`), estimate: can };
    }
    const best = bestOf(recent);
    const free = bw ? ' sans aide' : '';
    if (!best && bw && recent.length) return out(null, 'reps', 'Pas encore de série sans aide ni lest : elle comptera dès la première.');
    return out(best || null, 'reps', best ? `Meilleure série${free} : ${best} reps${target ? ` sur ${target} visées` : ''}` : 'Pas encore de séance récente');
  }
  if (goal.kind === 'muscle' && goal.arena) {
    const row = coachBalance(state, today, { noSport: true }).rows.find(r => r.arena === goal.arena); // 4.67 : l'objectif « plus de muscle » compte la musculation seule
    const t = target || (row ? row.band.good : 10);
    const cur = row ? row.avg : 0;
    return { ...out(cur, 'séries / semaine', `${goal.arena} : ${String(cur).replace('.', ',')} séries par semaine (repère ${t}+)`), target: t, pct: Math.max(0, Math.min(100, Math.round((cur / t) * 100))) };
  }
  if (goal.kind === 'weight' && target) {
    const cur = lastWeight(state);
    const start = Number(goal.startWeight) || cur;
    const done = start !== target ? Math.max(0, Math.min(100, Math.round(((start - cur) / (start - target)) * 100))) : 100;
    return { current: cur, target, unit: 'kg', weeksLeft, pct: done, label: `${cur} kg aujourd’hui, objectif ${target} kg` };
  }
  return { current: null, target: 0, unit: '', pct: null, weeksLeft, label: '' };
}
