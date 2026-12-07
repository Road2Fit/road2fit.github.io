// 4.63 : actions du coach sur la séance EN COURS.
import { describe, expect, it } from 'vitest';
import { applyLive, liveContext, normalizeLive } from './liveSession';

const g0 = () => ({
  startedAt: Date.now() - 20 * 60000, idx: 0, phase: 'run',
  items: [
    { questId: 'q_b', name: 'Développé Couché', kind: 'load', load: 60 },
    { questId: 'q_p', name: 'Tractions', kind: 'assisted', assist: 15 },
  ],
  data: {
    q_b: { reps: [8, 8, 8, 8], done: [true, true, false, false], loads: [60, 60, 60, 60], assists: [0, 0, 0, 0], load: 60, assist: 0 },
    q_p: { reps: [8, 8, 8], done: [false, false, false], loads: [0, 0, 0], assists: [15, 15, 15], load: 0, assist: 15 },
  },
});
const state = { quests: [{ id: 'q_b', type: 'strength' }, { id: 'q_p', type: 'strength' }, { id: 'q_c', type: 'strength', name: 'Curl' }] };

describe('coach pendant la séance', () => {
  it('contexte : séries faites et restantes, exercice en cours', () => {
    const t = liveContext(g0());
    expect(t).toMatch(/SÉANCE EN COURS/);
    expect(t).toMatch(/▶ q_b \| Développé Couché \| faites : 8 reps × 60 kg, 8 reps × 60 kg \| restantes : 8 reps × 60 kg, 8 reps × 60 kg/);
    expect(t).toMatch(/q_p \| Tractions \| pas commencé/);
  });
  it('« trop lourd » : seules les séries restantes baissent', () => {
    const a = normalizeLive({ type: 'live_load', args: { questId: 'q_b', load: 55 } }, g0(), state);
    const g = applyLive(g0(), a);
    expect(g.data.q_b.loads).toEqual([60, 60, 55, 55]);
    expect(a.label).toMatch(/55 kg/);
  });
  it('séries restantes : 1 seule de 6 ; les faites ne bougent pas', () => {
    const g = applyLive(g0(), normalizeLive({ type: 'live_sets', args: { questId: 'q_b', sets: 1, reps: 6 } }, g0(), state));
    expect(g.data.q_b.reps).toEqual([8, 8, 6]);
    expect(g.data.q_b.done).toEqual([true, true, false]);
    const more = applyLive(g0(), normalizeLive({ type: 'live_sets', args: { questId: 'q_p', sets: 4 } }, g0(), state));
    expect(more.data.q_p.reps).toHaveLength(4);
  });
  it('retirer : pas commencé → disparaît ; commencé → séries faites gardées', () => {
    const a = applyLive(g0(), normalizeLive({ type: 'live_remove', args: { questId: 'q_p' } }, g0(), state));
    expect(a.items.map(x => x.questId)).toEqual(['q_b']);
    const b = applyLive(g0(), normalizeLive({ type: 'live_remove', args: { questId: 'q_b' } }, g0(), state));
    expect(b.data.q_b.reps).toEqual([8, 8]);
    expect(b.data.q_b.done.every(Boolean)).toBe(true);
  });
  it('vérifications : exercice hors séance refusé, ajout d’un exercice déjà présent refusé', () => {
    expect(normalizeLive({ type: 'live_load', args: { questId: 'q_x', load: 50 } }, g0(), state)).toBeNull();
    expect(normalizeLive({ type: 'live_add', args: { questId: 'q_b' } }, g0(), state)).toBeNull();
    expect(normalizeLive({ type: 'live_add', args: { questId: 'q_c', sets: 3, reps: 12 } }, g0(), state).label).toMatch(/Ajouter Curl/);
  });
});
