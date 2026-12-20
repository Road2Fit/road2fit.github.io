// 4.64.5 (Gabin : « retire les pompes et ajoute des élévations latérales » : l'aperçu montrait les pompes retirées, mais
// pas d'élévations latérales, et des séries en plus sur les autres exercices, qu'il n'avait pas demandées)
import { describe, expect, it } from 'vitest';
import { applyActions, applyUndo, normalizeActions, undoSnapshot } from './actions';
import { nextSessionOf } from '../coach/sessionDiff';

const TODAY = '2026-11-09'; // lundi
const slot = { start: '18:00', end: '19:30' };
const h = (id, date, value, sets) => ({ id, date, value, sets: sets.length, reps: sets[0], setDetails: sets, rpe: 8, note: '' });
const q = (id, catalogId, name, category, unit, value, extra = {}) => ({ id, catalogId, name, category, type: 'strength', unit, goalMode: 'sets_reps', level: 1, startValue: value, currentValue: value, goalValue: value * 2, goalSets: 3, goalReps: 9, setDetails: [9, 9, 9], history: [h(`${id}_h`, '2026-11-05', value, [9, 9, 9])], ...extra });
const QUESTS = [
  q('q_push', 'pushups', 'Pompes Classiques', 'Pectoraux', 'reps', 10),
  q('q_pull', 'pullups', 'Tractions Pronation', 'Dos', 'reps', 9),
  q('q_bench', 'bench_press', 'Développé Couché Barre', 'Pectoraux', 'kg', 45.5),
  q('q_dips', 'dips', 'Dips sur Barres Parallèles', 'Épaules & Bras', 'reps', 9),
];
const state = { quests: QUESTS, userWeightKg: 80, coach: { sessionsPerWeek: 3, sessionMinutes: 60, volleyDays: [], sport: '', matchDates: [], gymSlots: { 1: slot, 3: slot, 5: slot } } };
const line = e => `${e.sets}x${(e.baseReps || e.targetReps).join('-')}`;

describe('coach IA : séance sans pompes, avec un exercice nouveau', () => {
  const before = nextSessionOf(state, TODAY);
  const keep = before.exercises.filter(e => e.questId !== 'q_push');

  it('exercice nouveau donné par son catalogId : créé et mis dans la séance ; séries des autres inchangées', () => {
    const acts = normalizeActions([{ type: 'session', args: { date: TODAY, exercises: [
      ...keep.map(e => ({ questId: e.questId, sets: e.sets + 2 })), { catalogId: 'fp_lateral_db', sets: 3 }] } }], state, TODAY);
    expect(acts).toHaveLength(1);
    const next = applyActions(state, acts, TODAY);
    const lat = next.quests.find(x => x.catalogId === 'fp_lateral_db');
    expect(lat).toBeTruthy();
    const after = nextSessionOf(next, TODAY);
    const ids = after.exercises.map(e => e.questId);
    expect(ids).not.toContain('q_push');
    expect(ids).toContain(lat.id);
    keep.forEach(e => expect(line(after.exercises.find(x => x.questId === e.questId)), e.name).toBe(line(e)));
    // annuler retire l'exercice créé
    const undone = applyUndo(next, undoSnapshot(state, acts));
    expect(undone.quests.some(x => x.catalogId === 'fp_lateral_db')).toBe(false);
  });

  it('add_exercise + session dans la même réponse (ce qu\'a fait le coach) : l\'exercice ajouté entre aussi dans la séance', () => {
    const acts = normalizeActions([
      { type: 'session', args: { date: TODAY, exercises: keep.map(e => ({ questId: e.questId, sets: 4 })) } },
      { type: 'add_exercise', args: { catalogId: 'fp_lateral_db' } },
    ], state, TODAY);
    const next = applyActions(state, acts, TODAY);
    expect(next.quests.filter(x => x.catalogId === 'fp_lateral_db')).toHaveLength(1);
    const after = nextSessionOf(next, TODAY);
    const lat = next.quests.find(x => x.catalogId === 'fp_lateral_db');
    expect(after.exercises.map(e => e.questId)).toContain(lat.id);
    keep.forEach(e => expect(line(after.exercises.find(x => x.questId === e.questId)), e.name).toBe(line(e)));
  });
});
