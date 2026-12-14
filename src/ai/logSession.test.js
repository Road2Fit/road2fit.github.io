// 4.64 (Gabin : « si je dis ma séance à mon coach, j'aimerais qu'il puisse l'enregistrer ; j'ai essayé et ça n'a pas marché ») :
// action log_session = séance déjà faite racontée au coach IA, enregistrée comme une dictée, annulable.
import { describe, expect, it } from 'vitest';
import { applyActions, applyUndo, normalizeActions, undoSnapshot } from './actions';

const TODAY = '2026-12-14';
const pompes = { id: 'q_pompes', catalogId: 'pushups', name: 'Pompes Classiques', category: 'Pectoraux', type: 'strength', unit: 'reps', goalMode: 'sets_reps', level: 1, startValue: 10, currentValue: 15, goalValue: 20, goalSets: 3, goalReps: 15, setDetails: [15, 15, 15], currentAssistanceKg: 0,
  history: [{ id: 'h1', date: '2026-12-10', value: 15, sets: 3, reps: 15, setDetails: [15, 15, 15], rpe: 7 }] };
const state = { xp: 0, quests: [pompes], coach: {}, userWeightKg: 80 };
const act = (args) => normalizeActions([{ type: 'log_session', label: '', args: JSON.stringify(args) }], state, TODAY);

describe('le coach IA enregistre une séance racontée', () => {
  it('exercice existant + exercice du catalogue, puis Annuler', () => {
    const acts = act({ date: TODAY, items: [
      { kind: 'strength', questId: 'q_pompes', catalogId: '', customName: '', sets: [{ reps: 12, kg: 0, assistKg: 0, seconds: 0, kind: 'work' }] },
      { kind: 'strength', questId: '', catalogId: 'pullups', customName: '', sets: [8, 8, 7].map(r => ({ reps: r, kg: 0, assistKg: 0, seconds: 0, kind: 'work' })) },
    ] });
    expect(acts).toHaveLength(1);
    expect(acts[0].label).toMatch(/Pompes Classiques.*12/);
    const snap = undoSnapshot(state, acts);
    const next = applyActions(state, acts, TODAY);
    const p = next.quests.find(q => q.id === 'q_pompes');
    expect(p.history.at(-1)).toMatchObject({ date: TODAY, setDetails: [12] });
    const t = next.quests.find(q => q.catalogId === 'pullups');
    expect(t.history[0].setDetails).toEqual([8, 8, 7]);
    expect(next.xp).toBeGreaterThan(0);
    const back = applyUndo(next, snap);
    expect(back.quests).toHaveLength(1);
    expect(back.quests[0].history).toHaveLength(1);
    expect(back.quests[0].setDetails).toEqual([15, 15, 15]);
  });
  it('date future ou trop ancienne : aujourd\'hui ; rien de lisible : pas d\'action', () => {
    const a = act({ date: '2027-01-01', items: [{ kind: 'strength', questId: 'q_pompes', sets: [{ reps: 10, kg: 0, assistKg: 0, seconds: 0, kind: 'work' }] }] });
    expect(a[0].args.date).toBe(TODAY);
    expect(act({ date: TODAY, items: [{ kind: 'strength', questId: 'nope', catalogId: '', customName: '', sets: [] }] })).toHaveLength(0);
  });
});
