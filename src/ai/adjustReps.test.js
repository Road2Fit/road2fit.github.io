// 4.59 (Gabin : « je lui ai demandé de mettre mes dips en 6, 6, 6, 6 ; appliqué, mais la séance n'a pas changé ») :
// le coach IA impose séries et répétitions, et rien ne les écrase ensuite (progression, forme de séries).
import { describe, expect, it } from 'vitest';
import { applyActions, normalizeActions } from './actions';
import { computeExerciseTarget } from '../coach/targets';
import { applyMethods } from '../coach/methodChoice';

const TODAY = '2026-12-01';
const dips = { id: 'q_dips', catalogId: 'fp_dips', name: 'Dips', category: 'Pectoraux', type: 'strength', unit: 'reps', goalMode: 'sets_reps', level: 1, startValue: 8, currentValue: 10, goalValue: 15, goalSets: 3, goalReps: 10, setDetails: [10, 10, 9],
  history: [{ id: 'h1', date: '2026-11-28', value: 10, sets: 3, reps: 10, setDetails: [10, 10, 9], rpe: 8, note: '' }] };
const state = { quests: [dips], coach: { methodStyle: 'variety' } };

describe('séries imposées par le coach IA', () => {
  it('« dips en 6, 6, 6, 6 » : 4 séries de 6, forme de séries laissée telle quelle', () => {
    const acts = normalizeActions([{ type: 'adjust', args: { questId: 'q_dips', reps: [6, 6, 6, 6] } }], state, TODAY);
    expect(acts).toHaveLength(1);
    const next = applyActions(state, acts, TODAY);
    const q = next.quests[0];
    const e = computeExerciseTarget(q, { today: TODAY });
    expect(e.targetReps).toEqual([6, 6, 6, 6]);
    expect(e.sets).toBe(4);
    const m = applyMethods(next, [e], { iso: TODAY, dayStyle: ['ecc'] }).exercises[0];
    expect(m.targetReps).toEqual([6, 6, 6, 6]);
    expect(m.plan).toBeFalsy();
  });
  it('un nombre + des séries : « 5 séries de 8 »', () => {
    const acts = normalizeActions([{ type: 'adjust', args: { questId: 'q_dips', sets: 5, reps: 8 } }], state, TODAY);
    const e = computeExerciseTarget(applyActions(state, acts, TODAY).quests[0], { today: TODAY });
    expect(e.targetReps).toEqual([8, 8, 8, 8, 8]);
  });
});
