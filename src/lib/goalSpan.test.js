import { describe, expect, it } from 'vitest';
import { splitNext } from '../components/GuidedSession';
import { isSwipe } from '../components/BottomCard';
import { currentText, goalLeft, goalLoadText, goalSpan, sparkValues } from './goalSpan';
import { pickNext } from './turns';

const h = (date, value, sets) => ({ id: date, date, value, sets: sets.length, reps: Math.max(...sets), setDetails: sets, goalSets: 3, goalReps: 8, assistanceKg: 0 });
const base = { type: 'strength', goalMode: 'sets_reps', goalSets: 3, goalReps: 8, history: [], currentAssistanceKg: 0, goalAssistanceKg: 0 };

describe('barre d’objectif : départ, toi, objectif', () => {
  it('charge : de vrais kilos', () => {
    const s = goalSpan({ ...base, unit: 'kg', startValue: 60, currentValue: 80, goalValue: 100, setDetails: [8, 8, 8] });
    expect(s).toMatchObject({ startText: '60', nowText: '80 kg', goalText: '100', pct: 50 });
  });
  it('charge atteinte mais séries incomplètes : on compte les séries', () => {
    const s = goalSpan({ ...base, unit: 'kg', startValue: 60, currentValue: 100, goalValue: 100, setDetails: [8, 6, 5] });
    expect(s.goal).toBe(3);
    expect(s.nowText).toContain('série');
    expect(s.pct).toBeLessThan(100);
  });
  it('aide élastique : l’objectif est plus petit que le départ', () => {
    const s = goalSpan({ ...base, name: 'Tractions', unit: 'reps', startValue: 4, currentValue: 6, goalValue: 8, startAssistanceKg: 40, currentAssistanceKg: 20, setDetails: [6, 6, 6] });
    expect(s).toMatchObject({ startText: '40', goalText: '0', pct: 50 });
  });
  it('recul sous le départ : jamais hors de la barre ; entraînement libre : pas de barre', () => {
    expect(goalSpan({ ...base, unit: 'kg', startValue: 60, currentValue: 50, goalValue: 100, setDetails: [8, 8, 8] }).pct).toBe(0);
    expect(goalSpan({ ...base, goalMode: 'free_mode', unit: 'kg' })).toBeNull();
  });
});

describe('tuiles', () => {
  it('valeur du moment et courbe (sans le point de départ, dans l’ordre des dates)', () => {
    const q = { ...base, unit: 'kg', currentValue: 82.5, history: [h('2026-12-08', 80, [8]), h('2026-12-01', 75, [8])] };
    expect(currentText(q)).toEqual({ value: '82,5', unit: 'kg' });
    expect(sparkValues(q)).toEqual([75, 80]);
    expect(sparkValues({ ...q, history: q.history.slice(1) })).toEqual([]);
  });
  it('jamais plus de deux animations à la fois, ceux qui attendent depuis longtemps d’abord', () => {
    const l = [{ id: 1, seen: true, start: 0, last: 5 }, { id: 2, seen: true, start: 0, last: 1 }, { id: 3, seen: false, start: 0, last: 0 }, { id: 4, seen: true, start: 9, last: 0 }];
    expect(pickNext(l, 1).map(x => x.id)).toEqual([2]);
    expect(pickNext(l, 2)).toEqual([]);
  });
});

describe('repos et messages', () => {
  it('le rappel de la suite coupé en deux garde tout le texte', () => {
    ['Série 2/4 · 8 reps à 80 kg', 'Série 3 · Oblique droit · 30 s', 'Série 2/4 · 8 reps · aide 20 kg', 'Ensuite : Squat Barre', 'Superset : Curl · 10 reps à 12 kg'].forEach(t => {
      const { head, sep, main } = splitNext(t);
      expect(head + sep + main).toBe(t);
      expect(head).not.toBe('');
    });
    expect(splitNext('Série 3 · Oblique droit · 30 s').main).toBe('30 s');
  });
  it('glisser : assez loin ou assez vite, des deux côtés', () => {
    expect(isSwipe(100, 900)).toBe(true);
    expect(isSwipe(-50, 60)).toBe(true);
    expect(isSwipe(40, 500)).toBe(false);
    expect(isSwipe(10, 5)).toBe(false);
  });
});

describe('objectif affiché = celui à atteindre, pas la valeur du jour (4.82)', () => {
  const q = { type: 'strength', unit: 'reps', name: 'Tractions Pronation', goalMode: 'sets_reps', goalSets: 3, goalReps: 6, startAssistanceKg: 10, currentAssistanceKg: 10, goalAssistanceKg: 5, currentValue: 8, setDetails: [8, 8, 8, 3, 3], history: [] };
  it('3 × 6 dépassés avec 10 kg d’aide : il reste 5 kg d’aide', () => {
    expect(goalLoadText(q)).toBe('aide 5 kg');
    expect(goalLeft(q)).toEqual({ now: 'aide 10 kg', goal: 'aide 5 kg' });
    expect(goalLeft({ ...q, currentAssistanceKg: 5 })).toBeNull(); // objectif atteint
    expect(goalLeft({ ...q, setDetails: [6, 5, 4] })).toBeNull();
  });
  it('sans aide, lest, charge et tenue', () => {
    expect(goalLoadText({ ...q, goalAssistanceKg: 0 })).toBe('sans aide');
    expect(goalLoadText({ ...q, goalAssistanceKg: 0, currentAssistanceKg: 0 })).toBe('');
    expect(goalLoadText({ ...q, goalAssistanceKg: -10, currentAssistanceKg: -5 })).toBe('lest +10 kg');
    const dc = { ...q, unit: 'kg', name: 'Développé Couché', currentValue: 60, goalValue: 65 };
    expect(goalLeft(dc)).toEqual({ now: '60 kg', goal: '65 kg' });
    expect(goalLoadText({ ...q, timed: true })).toBe('');
  });
});
