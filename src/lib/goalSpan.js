import { assistText } from './assist';
import { evaluateQuestProgress } from './progress';
import { getSetDetailsArray, isStartEntry, isTimedQuest } from './quests';

// Barres « départ, toi, objectif » (4.80) et petites courbes des tuiles : de vraies valeurs, jamais un pourcentage abstrait.
const num = x => Number(x) || 0;
const fmt = n => String(Math.round(num(n) * 10) / 10).replace('.', ',');
const best = q => Math.max(num(q.currentValue), ...(getSetDetailsArray(q, Math.max(1, num(q.goalSets) || 3), Math.max(1, num(q.goalReps) || 6)) || []).map(num));

/** → { start, now, goal, unit, pct (0-100), startText, nowText, goalText } ou null (entraînement libre). */
export function goalSpan(q) {
  if (!q || q.goalMode === 'free_mode') return null;
  const ev = evaluateQuestProgress(q);
  const make = (start, now, goal, unit, text = v => fmt(v)) => {
    const s = (goal - start) * (now - start) < 0 ? now : start; // parti plus bas que prévu : la barre commence là où tu es
    const pct = goal === s ? 100 : Math.max(0, Math.min(100, Math.round(((now - s) / (goal - s)) * 100)));
    return { start: s, now, goal, unit, pct, startText: text(s), nowText: `${text(now)} ${unit}`.trim(), goalText: text(goal) };
  };
  if (q.type === 'cardio') return make(num(q.startValue), num(q.currentValue), num(q.goalValue), q.unit);
  const sets = () => make(0, Math.min(ev.validatedSets || 0, ev.goalSets || 1), ev.goalSets || 1, (ev.goalSets || 1) > 1 ? 'séries réussies' : 'série réussie');
  const mode = q.goalMode || 'sets_reps';
  if (q.unit === 'kg' && mode !== 'reps_only') {
    if (num(q.currentValue) >= num(q.goalValue) && ev.percent < 100) return sets();
    return make(num(q.startValue), num(q.currentValue), num(q.goalValue), 'kg');
  }
  const goalReps = Math.max(1, num(q.goalReps) || num(q.goalValue) || 6);
  if (!isTimedQuest(q) && q.unit === 'reps') {
    const [a, c, g] = [num(q.startAssistanceKg), num(q.currentAssistanceKg), num(q.goalAssistanceKg)];
    if (c > g) return make(Math.max(a, c), c, g, 'kg d’aide');
  }
  const now = best(q);
  if (now >= goalReps && ev.percent < 100) return sets();
  const start = num(q.startValue);
  return make(start < goalReps ? start : 0, now, goalReps, isTimedQuest(q) ? 's' : 'reps');
}

/** Aide, lest ou charge de l'OBJECTIF (jamais la valeur actuelle : 4.82) : « aide 5 kg », « sans aide », « lest +10 kg », « 80 kg », ou ''. */
export function goalLoadText(q) {
  if (!q || q.type !== 'strength' || isTimedQuest(q) || q.goalMode === 'free_mode' || q.goalMode === 'weight_only') return '';
  if (q.unit === 'kg') return num(q.goalValue) ? `${fmt(q.goalValue)} kg` : '';
  const g = num(q.goalAssistanceKg);
  if (g) return assistText(g);
  return num(q.currentAssistanceKg) > 0 ? 'sans aide' : '';
}

/** Séries et répétitions réussies, mais pas encore avec l'aide / la charge de l'objectif : { now, goal } en texte, sinon null. */
export function goalLeft(q) {
  if (!q || q.type !== 'strength' || isTimedQuest(q) || (q.goalMode && q.goalMode !== 'sets_reps')) return null;
  const ev = evaluateQuestProgress(q);
  if (ev.isBossDefeated || ev.validatedSets < ev.goalSets) return null;
  const now = q.unit === 'kg' ? `${fmt(q.currentValue)} kg` : assistText(q.currentAssistanceKg);
  const goal = goalLoadText(q) || 'poids du corps';
  return now === goal ? null : { now, goal };
}

/** Où en est l'exercice, en gros sur sa tuile : « 80 kg », « 8 reps », « 45 s », « 5,2 km ». */
export function currentText(q) {
  if (q.type === 'cardio') {
    const last = (q.history || []).filter(e => !isStartEntry(e)).slice(-1)[0];
    const v = num(last ? last.value : q.currentValue);
    return v ? { value: fmt(v), unit: q.unit } : null;
  }
  if (q.unit === 'kg') return num(q.currentValue) ? { value: fmt(q.currentValue), unit: 'kg' } : null;
  const v = best(q);
  return v ? { value: fmt(v), unit: isTimedQuest(q) ? 's' : 'reps' } : null;
}

/** Dernières valeurs (8 au plus) pour la petite courbe ; [] s'il n'y a pas encore de quoi tracer. */
export function sparkValues(q) {
  const list = (q.history || []).filter(e => !isStartEntry(e)).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const vals = list.map(e => (q.type === 'cardio' || q.unit === 'kg' ? num(e.value) : Math.max(num(e.reps), ...(e.setDetails || []).map(num)))).filter(v => v > 0).slice(-8);
  return vals.length > 1 ? vals : [];
}
