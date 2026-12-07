// 4.61 : vue long terme (tendances sur 12 semaines, projection des objectifs, semaines à venir).
import { describe, expect, it } from 'vitest';
import { exerciseTrend, goalPlan, longTermText, weeksAhead } from './longTerm';
import { addDaysISO } from '../lib/dates';

const TODAY = '2026-12-08'; // mardi
const days = n => Array.from({ length: n }, (_, i) => addDaysISO(TODAY, -7 * (n - 1 - i) - 1));
const e = (id, date, sets, x = {}) => ({ id, date, value: 0, sets: sets.length, reps: Math.max(...sets), setDetails: sets, rpe: 8, note: '', ...x });
// développé couché : 50 kg → 60 kg en 10 semaines, 3 × 8
const bench = { id: 'q_b', name: 'Développé Couché Barre', category: 'Pectoraux', type: 'strength', unit: 'kg', goalSets: 3, goalReps: 8,
  history: days(10).map((d, i) => e(`b${i}`, d, [8, 8, 8], { value: 50 + i * (10 / 9) })) };
// tractions : aide 25 kg → 10 kg, 3 × 8 ; puis une série de 5 sans aide
const pull = { id: 'q_p', name: 'Tractions Pronation', category: 'Dos', type: 'strength', unit: 'reps', goalSets: 3, goalReps: 8, currentAssistanceKg: 10,
  history: [...days(8).map((d, i) => e(`p${i}`, d, [8, 8, 8], { assistanceKg: 25 - i * 2 })), e('p9', addDaysISO(TODAY, -1), [5], { assistanceKg: 0 })] };
// curl : bloqué à 12 kg × 10 depuis 6 séances
const curl = { id: 'q_c', name: 'Curl Haltères', category: 'Épaules & Bras', type: 'strength', unit: 'kg', goalSets: 3, goalReps: 10,
  history: days(6).map((d, i) => e(`c${i}`, d, [10, 10, 10], { value: 12 })) };
const state = (coach = {}) => ({ quests: [bench, pull, curl], weightHistory: [{ id: 'w', date: '2026-11-01', weightKg: 80 }], coach });

describe('vue long terme', () => {
  it('développé couché : une valeur par semaine, tendance à la hausse', () => {
    const t = exerciseTrend(bench, state(), TODAY);
    expect(t.weekly).toHaveLength(12);
    expect(t.weekly.filter(v => v !== null).length).toBe(10);
    expect(t.status).toBe('up');
    expect(t.slope).toBeGreaterThan(1); // ≈ +1,1 kg de charge × 1,27 par semaine
    expect(t.change4).toBeGreaterThan(0);
  });
  it('curl bloqué : « stagne »', () => {
    expect(exerciseTrend(curl, state(), TODAY).status).toBe('stall');
  });
  it('tractions : reps sans aide estimées d’après la force (même avec des séances à l’élastique)', () => {
    const t = exerciseTrend(pull, state(), TODAY);
    expect(t.freeBest).toBe(5);
    expect(t.freeRepsSlope).toBeGreaterThan(0);
  });
  it('objectif de force avec date : rythme nécessaire, statut, étapes', () => {
    const p = goalPlan(state(), { kind: 'strength', questId: 'q_b', target: 100, deadline: addDaysISO(TODAY, 56), text: 'DC 100 kg' }, TODAY);
    expect(p.rate).toBeGreaterThan(0);
    expect(p.required).toBeGreaterThan(p.rate); // 100 kg en 8 semaines : trop rapide
    expect(p.status).toBe('behind');
    expect(p.milestones.length).toBeGreaterThan(0);
    const easy = goalPlan(state(), { kind: 'strength', questId: 'q_b', target: 80, text: 'DC 80 kg' }, TODAY);
    expect(easy.status).toBe('up');
    expect(easy.eta > TODAY).toBe(true);
  });
  it('objectif de reps sans aide aux tractions : rythme en reps par semaine', () => {
    const p = goalPlan(state(), { kind: 'reps', questId: 'q_p', target: 12, text: 'Tractions 12' }, TODAY);
    expect(p.unit).toBe('reps');
    expect(p.rate).toBeGreaterThan(0);
  });
  it('8 semaines à venir et texte pour le coach IA', () => {
    const st = state({ deloadWeeks: [addDaysISO('2026-12-07', 21)], workProfile: 'hypertrophie', mainGoal: { kind: 'strength', questId: 'q_b', target: 80, text: 'DC 80 kg' } });
    const w = weeksAhead(st, TODAY, 8);
    expect(w).toHaveLength(8);
    expect(w[3].deload).toBe(true);
    const txt = longTermText(st, TODAY);
    expect(txt).toMatch(/Progression sur 12 semaines/);
    expect(txt).toMatch(/q_c \| Curl Haltères .*STAGNE/);
    expect(txt).toMatch(/Projection des objectifs/);
    expect(txt).toMatch(/ALLÉGÉE/);
  });
});
