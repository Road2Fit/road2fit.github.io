import { describe, expect, it } from 'vitest';
import { entryTime, guidedOrder, inOrder } from './entryOrder';
import { dayCardData } from './dayCard';

const T = 1767000000000;
const x = (name, entry, o = {}) => ({ quest: { id: name, name, category: 'Dos', type: 'strength', unit: 'kg', ...o }, entry: { id: 'e', value: 10, setDetails: [8], ...entry }, setsArr: o.type === 'cardio' ? [] : [8], comparison: {} });

describe('ordre de réalisation', () => {
  it('heure de l’entrée, sinon celle de son identifiant (anciennes entrées)', () => {
    expect(entryTime({ at: 5, id: `h_${T}_q` })).toBe(5);
    expect(entryTime({ id: `h_${T}_q_abc` })).toBe(T);
    expect(entryTime({ id: `h_voice_${T}_0.123` })).toBe(T);
    expect(entryTime({ id: `h_coach_${T.toString(36)}_2` })).toBe(T + 2);
    expect(entryTime({ id: 'vieux' })).toBe(0);
    expect(inOrder([x('a', {}), x('b', {})]).map(i => i.quest.name)).toEqual(['a', 'b']);
  });
  it('séance guidée : première série encore validée ; coché après coup = après l’exercice d’avant ; exercice repris (id#2) = sa 1re fois', () => {
    const g = {
      startedAt: T, items: ['c', 'a', 'b', 'd', 'c#2'].map(questId => ({ questId, ...(questId === 'c#2' ? { baseId: 'c' } : {}) })),
      data: { c: { done: [true] }, a: { done: [false, true] }, b: { done: [true] }, d: { done: [false] }, 'c#2': { done: [true] } },
      times: [{ q: 'c', j: 0, t: T + 900 }, { q: 'a', j: 0, t: T + 10 }, { q: 'a', j: 1, t: T + 300 }, { q: 'c#2', j: 0, t: T + 2000 }],
    };
    const o = guidedOrder(g);
    expect(o).toEqual({ c: T + 900, a: T + 300, b: T + 301 });
  });
  it('affiche : exercices, cardio et circuit dans l’ordre fait', () => {
    const items = [
      x('Curl', { at: T + 50 }), x('Squat', { at: T + 20 }), x('Tractions', { at: T + 30 }),
      x('Course', { at: T + 10, durationMin: 20 }, { type: 'cardio', unit: 'min' }),
      x('Dips', { at: T + 41, circuit: { id: 'k', rounds: 3, pos: 1 } }), x('Pompes', { at: T + 40, circuit: { id: 'k', rounds: 3, pos: 0 } }),
    ];
    const d = dayCardData({ date: '2026-12-29', items, totalKcal: 0, totalSets: 5, totalReps: 40 });
    expect(d.blocks.flatMap(b => b.rows.map(r => r.name))).toEqual(['Course', 'Squat', 'Tractions', 'Pompes', 'Dips', 'Curl']);
    expect(d.blocks.map(b => b.title.split(' ')[0])).toEqual(['Cardio', 'Exercices', 'Circuit', 'Exercices']);
    const two = dayCardData({ date: '2026-12-29', items: items.slice(0, 3), totalKcal: 0, totalSets: 3, totalReps: 24 });
    expect(two.blocks.map(b => b.title)).toEqual(['']);
  });
});
