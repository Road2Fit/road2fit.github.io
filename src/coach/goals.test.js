// 4.60 (Gabin : « mon objectif c'est perdre du poids, mais j'aimerais aussi m'améliorer en tractions ; que le coach
// assemble tout ça ») : objectif principal + objectifs en plus.
import { describe, expect, it } from 'vitest';
import { coachDayInfo } from './planning';
import { coachBuildPlanned } from './sessions';
import { coachOverview } from './advice';
import { applyMethods } from './methodChoice';
import { computeExerciseTarget } from './targets';
import { cardioGoalFromMain } from './cardio';
import { allGoals, focusQuestIds } from './goals';
import { applyActions, normalizeActions } from '../ai/actions';
import { setMuscleMode } from '../data/muscles';

const h = (id, date, sets) => ({ id, date, value: 40, sets: sets.length, reps: Math.max(...sets), setDetails: sets, rpe: 8, rpeSet: true, note: '' });
const q = (id, name, category, unit = 'kg') => ({ id, name, category, type: 'strength', unit, goalMode: 'sets_reps', level: 1, startValue: 40, currentValue: 40, goalValue: 80, goalSets: 3, goalReps: 8, setDetails: [8, 8, 8],
  history: Array.from({ length: 8 }, (_, i) => h(`${id}${i}`, `2026-10-${String(10 + i * 2).padStart(2, '0')}`, [8, 8, 8])) });
const QUESTS = [
  q('sq', 'Squat Barre', 'Jambes'), q('lp', 'Presse à Cuisses', 'Jambes'),
  q('bp', 'Développé Couché Barre', 'Pectoraux'), q('inc', 'Développé Incliné Haltères', 'Pectoraux'),
  q('row', 'Rowing Barre Buste Penché', 'Dos'), q('pu', 'Tirage Vertical Poulie Haute', 'Dos'),
  q('ohp', 'Développé Militaire', 'Épaules & Bras'), q('curl', 'Curl Biceps Barre EZ', 'Épaules & Bras'),
  { ...q('trac', 'Tractions Pronation', 'Dos', 'reps'), currentValue: 6, goalValue: 12 },
];
const slot = { start: '18:00', end: '19:30' };
const MONDAY = '2026-11-09';
const base = n => ({
  quests: QUESTS, userWeightKg: 90, weightHistory: [{ id: 'w1', date: '2026-11-01', weightKg: 90 }],
  coach: { sessionsPerWeek: n, sessionMinutes: 45, volleyDays: [], sport: '', matchDates: [], splitMode: 'auto', gymSlots: Object.fromEntries([1, 3, 5, 2, 4, 6].slice(0, n + 1).map(d => [d, slot])), methodStyle: 'variety' },
});
const withGoals = st => applyActions(st, normalizeActions([
  { type: 'main_goal', args: { kind: 'weight', target: 80 } },
  { type: 'main_goal', args: { kind: 'reps', questId: 'trac', target: 15, extra: true } },
], st, MONDAY), MONDAY);
const sessionsOf = (st, until) => {
  const ov = coachOverview(st, MONDAY);
  return ov.plannedAll.filter(p => p.iso < until).map(p => coachBuildPlanned(st, p, coachDayInfo(p.iso, ov.coach), {}));
};

describe('plusieurs objectifs', () => {
  setMuscleMode('simple');
  it('perdre du poids (principal) + tractions (en plus) : les deux sont gardés', () => {
    const st = withGoals(base(3));
    expect(st.coach.mainGoal.kind).toBe('weight');
    expect(st.coach.goals).toHaveLength(1);
    expect(allGoals(st.coach).map(g => g.kind)).toEqual(['weight', 'reps']);
    expect(focusQuestIds(st.coach)).toEqual(['trac']);
    // le poids reste l'objectif du cardio
    expect(cardioGoalFromMain(st)).toBe('weight');
  });
  it('full body : les tractions sont dans CHAQUE séance, en premier (hors sauts / tests)', () => {
    const st = withGoals(base(3));
    const ss = sessionsOf(st, '2026-11-16');
    expect(ss.length).toBeGreaterThanOrEqual(2);
    ss.forEach(s => {
      const ids = s.exercises.map(e => e.questId);
      expect(ids, s.date).toContain('trac');
      expect(ids[0], s.date).toBe('trac');
    });
    // sans l'objectif en plus, elles ne sont pas toujours là
    const without = sessionsOf(base(3), '2026-11-16');
    expect(without.some(s => !s.exercises.some(e => e.questId === 'trac') || s.exercises[0].questId !== 'trac')).toBe(true);
  });
  it('split : les tractions seulement les jours où le dos travaille', () => {
    const st = withGoals(base(6));
    const ss = sessionsOf(st, '2026-11-16');
    const legs = ss.filter(s => s.type === 'LEGS');
    legs.forEach(s => expect(s.exercises.map(e => e.questId)).not.toContain('trac'));
    const pull = ss.filter(s => s.type === 'PULL');
    pull.forEach(s => expect(s.exercises[0].questId).toBe('trac'));
  });
  it('forme de séries de l’objectif sur l’exercice visé (objectif en plus)', () => {
    const st = withGoals(base(3));
    const e = computeExerciseTarget(QUESTS.find(x => x.id === 'trac'), { today: MONDAY });
    const m = applyMethods(st, [e], { iso: MONDAY }).exercises[0];
    expect(['amrap', 'rest_pause']).toContain(m.method);
  });
  it('retirer : l’objectif en plus part ; retirer le principal fait monter l’objectif en plus', () => {
    const st = withGoals(base(3));
    const a = applyActions(st, normalizeActions([{ type: 'main_goal', args: { clear: true, extra: true, questId: 'trac' } }], st, MONDAY), MONDAY);
    expect(a.coach.goals).toEqual([]);
    expect(a.coach.mainGoal.kind).toBe('weight');
    const b = applyActions(st, normalizeActions([{ type: 'main_goal', args: { clear: true } }], st, MONDAY), MONDAY);
    expect(b.coach.mainGoal.questId).toBe('trac');
    expect(b.coach.goals).toEqual([]);
  });
});

describe('objectif sans chiffre visé (4.60.1)', () => {
  it('tractions « juste faire mieux, petit à petit » : accepté sans cible, texte clair', () => {
    const st = base(3);
    const acts = normalizeActions([{ type: 'main_goal', args: { kind: 'reps', questId: 'trac', extra: true } }], st, MONDAY);
    expect(acts).toHaveLength(1);
    const g = applyActions(st, acts, MONDAY).coach.goals[0];
    expect(g.target).toBeUndefined();
    expect(g.text).toBe('Tractions Pronation : plus de répétitions, petit à petit');
  });
});

describe('objectif de répétitions au poids du corps (4.60.2)', () => {
  it('tractions : 10 reps avec aide ne comptent pas, 8 sans aide au test de max oui', async () => {
    const { goalProgress } = await import('./goal');
    const trac = { ...QUESTS.find(x => x.id === 'trac'), history: [
      { id: 'a', date: '2026-11-22', sets: 4, reps: 10, setDetails: [10, 10, 10, 8], assistanceKg: 20, note: '' },
      { id: 'b', date: '2026-11-26', sets: 1, reps: 8, setDetails: [8], assistanceKg: 0, method: 'max_test', note: '' },
      { id: 'c', date: '2026-11-28', sets: 4, reps: 10, setDetails: [8, 10, 8, 8], assistanceKg: 10, note: '' },
      { id: 'd', date: '2026-11-29', sets: 2, reps: 9, setDetails: [9, 6], setAssists: [10, 0], assistanceKg: 0, note: '' },
    ] };
    const p = goalProgress({ quests: [trac] }, { kind: 'reps', questId: 'trac' }, '2026-12-01');
    expect(p.current).toBe(8);
    expect(p.label).toMatch(/sans aide : 8 reps/);
    const none = goalProgress({ quests: [{ ...trac, history: trac.history.filter(e => e.id === 'a') }] }, { kind: 'reps', questId: 'trac' }, '2026-12-01');
    expect(none.current).toBeNull();
    expect(none.label).toMatch(/sans aide/);
  });
});
