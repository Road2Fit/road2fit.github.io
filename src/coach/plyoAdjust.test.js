// 4.60.3 (Gabin : séance bas du corps avec sauts : « box jump, je ne peux rien modifier : ni séries, ni reps ; et pas la
// hauteur de la caisse ») : les réglages « Tu décides » d'un exercice de sauts passent avant le plafond de sauts.
import { describe, expect, it } from 'vitest';
import { capPlyoBlock } from './contraction';
import { computeExerciseTarget } from './targets';
import { applyMethods } from './methodChoice';

const box = { id: 'q_box', catalogId: 'ply_box_jump', name: 'Box Jump', category: 'Jambes', type: 'strength', unit: 'reps', goalMode: 'sets_reps', level: 1, startValue: 5, currentValue: 5, goalValue: 8, goalSets: 3, goalReps: 5, setDetails: [5, 5, 5],
  history: [{ id: 'b1', date: '2026-11-20', sets: 3, reps: 5, setDetails: [5, 5, 5], perfCm: 60, rpe: 7, note: '' }] };
const tgt = (q, extra = {}) => ({ ...computeExerciseTarget(q, { today: '2026-12-01' }), ...extra });

describe('sauts réglés par la personne', () => {
  it('plafond de sauts : un exercice réglé garde ses séries, les autres prennent ce qui reste', () => {
    const vert = { questId: 'v', sets: 4, targetReps: [6, 6, 6, 6], restSec: 90 };
    const mine = { questId: 'b', sets: 6, targetReps: [5, 5, 5, 5, 5, 5], restSec: 90, manual: true };
    const out = capPlyoBlock([vert, mine], 40);
    expect(out.find(e => e.questId === 'b').sets).toBe(6); // 30 sauts, gardés
    expect(out.find(e => e.questId === 'v').sets).toBe(1); // 10 restants → 1 série de 6
    // sans réglage : comme avant (le premier d'abord)
    const plain = capPlyoBlock([vert, { ...mine, manual: false }], 40);
    expect(plain.find(e => e.questId === 'v').sets).toBe(4);
  });
  it('séries, reps et hauteur de caisse choisies : appliquées, et la forme « pliométrie » les garde', () => {
    const q = { ...box, coachOverride: { entries: 1, sets: 5, repsDelta: 1, perf: 75 } };
    const e = tgt(q);
    expect(e.sets).toBe(5);
    expect(e.targetReps.every(r => r === 6)).toBe(true);
    expect(e.perf.cm).toBe(75);
    const m = applyMethods({ quests: [q] }, [e], { iso: '2026-12-01' }).exercises[0];
    expect(m.method).toBe('plyo');
    expect(m.plan.map(p => p.reps)).toEqual([6, 6, 6, 6, 6]);
    // sans réglage : la dernière hauteur
    expect(tgt(box).perf.cm).toBe(60);
  });
});

describe('égaliser les reps (4.60.3)', () => {
  const press = { id: 'q_lp', catalogId: 'fp_leg_press', name: 'Presse à Cuisses', category: 'Jambes', type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 100, currentValue: 120, goalValue: 200, goalSets: 4, goalReps: 10, setDetails: [10, 8, 8, 8],
    history: [{ id: 'p1', date: '2026-11-25', value: 120, sets: 4, reps: 10, setDetails: [10, 8, 8, 8], rpe: 8, note: '' }] };
  it('« toujours le même nombre » : la moyenne à chaque série ; « Égaliser » (reps imposées) aussi', () => {
    const base = computeExerciseTarget(press, { today: '2026-12-01' });
    const even = computeExerciseTarget(press, { today: '2026-12-01', evenReps: true });
    expect(new Set(even.targetReps).size).toBe(1);
    expect(even.targetReps[0]).toBe(Math.round(base.targetReps.reduce((t, r) => t + r, 0) / base.targetReps.length));
    const fixed = computeExerciseTarget({ ...press, coachOverride: { entries: 1, reps: [10, 10, 10, 10] } }, { today: '2026-12-01' });
    expect(fixed.targetReps).toEqual([10, 10, 10, 10]);
  });
});
