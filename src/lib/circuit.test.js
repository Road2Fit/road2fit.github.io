// 4.70 (Gabin) : circuits racontés, dictés ou dits au coach IA.
import { describe, expect, it } from 'vitest';
import { aiDictationItems } from '../ai/dictation';
import { computeExerciseTarget } from '../coach/targets';
import { parseSpokenWorkout } from '../voice/parser';
import { calculateStrengthCalories } from './calories';
import { rebuildEntry } from './history';
import { recordSpokenSession } from './voiceRecord';

const W = 82.5;
const say = (t, quests = []) => parseSpokenWorkout(t, quests, W);
const NAMES = { 'Pompes Classiques': 'pompes', 'Tractions Pronation': 'tractions', 'Dips sur Barres Parallèles': 'dips', 'Relevé de Jambes Suspendu': 'jambes', 'Gainage Planche (en secondes)': 'gainage', 'Suspension à la Barre / Dead Hang (en secondes)': 'suspension', 'Squat au Poids du Corps': 'squat pdc', 'Squat Barre': 'squat', 'Course à pied (Endurance)': 'course', 'Développé Couché Barre': 'dc' };
// « pompes 5x10 c5 » = 5 séries de 10, circuit de 5 tours
const short = items => items.map(i => `${NAMES[i.name] || i.name} ${i.type === 'cardio' ? `${i.distanceKm}km/${i.durationMin}min` : new Set(i.setDetails).size === 1 ? `${i.setDetails.length}x${i.setDetails[0]}` : i.setDetails.join('-')}${i.circuit ? ` c${i.circuit.rounds}` : ''}`).join(', ');

describe('circuits dictés (lecture de l’appli)', () => {
  it('la phrase de Gabin', () => {
    const all = 'pompes 5x10 c5, tractions 5x5 c5, dips 5x5 c5, suspension 5x15 c5, jambes 5x10 c5';
    expect(short(say("Si je lui dis que j'ai fait un circuit où je l'ai fait 5 fois 10 pompes, 5 tractions, 5 dips, 15 secondes de dead grip. 10 relevés de jambes."))).toBe(all);
    expect(short(say("j'ai fait un circuit où je l'ai fait cinq fois dix pompes cinq tractions cinq dips quinze secondes de dead hang dix relevés de jambes"))).toBe(all);
    expect(short(say("un circuit de 5 tours : 10 pompes, 5 tractions, 5 dips, 15 secondes suspendu à la barre de traction sans faire de traction et 10 relevés de jambes"))).toBe(all);
  });
  it('le même circuit dit autrement', () => {
    const want = 'pompes 5x10 c5, tractions 5x5 c5, dips 5x6 c5';
    for (const t of [
      '5 tours de 10 pompes 5 tractions et 6 dips',
      '5 rounds : 10 pompes, 5 tractions, 6 dips',
      "j'ai fait 10 pompes, 5 tractions et 6 dips, le tout 5 fois",
      '10 pompes 5 tractions 6 dips que j’ai répété 5 fois',
      '10 pompes, 5 tractions, 6 dips, en 5 tours',
      '10 pompes, 5 tractions, 6 dips, 5 fois de suite',
      '5 fois 10 pompes, 5 tractions, 6 dips',
      '5 fois le circuit suivant : 10 pompes, 5 tractions, 6 dips',
      'circuit : pompes 10, tractions 5, dips 6, 5 tours avec 1 minute de repos entre chaque tour',
      'un circuit avec 10 pompes, 5 tractions, 6 dips que j’ai fait 5 fois',
      'circuit 5 séries : 10 pompes 5 tractions 6 dips',
      'enchaînement de 10 pompes, 5 tractions et 6 dips, 5 tours',
    ]) expect(`${t} => ${short(say(t))}`).toBe(`${t} => ${want}`);
  });
  it('avec le reste de la séance, plusieurs circuits, supersets, course, durée', () => {
    expect(short(say('développé couché 4x8 à 60 kg puis un circuit 3 tours de 10 pompes et 5 tractions, ensuite course 20 minutes'))).toBe('dc 4x8, pompes 3x10 c3, tractions 3x5 c3, course 2.83km/20min');
    const two = say('premier circuit 3 tours de 10 pompes et 10 squats, deuxième circuit 4 tours de 5 tractions et 5 dips');
    expect(short(two)).toBe('pompes 3x10 c3, squat pdc 3x10 c3, tractions 4x5 c4, dips 4x5 c4');
    expect(two[0].circuit.id).not.toBe(two[2].circuit.id);
    expect(short(say('5 fois le circuit : 10 pompes, 8 squats à 60 kg, 30 secondes de gainage'))).toBe('pompes 5x10 c5, squat 5x8 c5, gainage 5x30 c5');
    expect(short(say('4 supersets de 10 tractions et 12 dips'))).toBe('tractions 4x10 c4, dips 4x12 c4');
    const w = say('5 rounds de 400 m de course, 15 pompes et 10 tractions en 25 minutes');
    expect(w[0]).toMatchObject({ distanceKm: 2, circuit: { rounds: 5, min: 25 } });
    expect(short(w.slice(1))).toBe('pompes 5x15 c5, tractions 5x10 c5');
    expect(say('circuit 3 tours 30 secondes de pompes 30 secondes de gainage')[0]).toMatchObject({ setDetails: [10, 10, 10], summary: expect.stringMatching(/estimé pour 30 s/) });
  });
  it('sans circuit : rien ne change', () => {
    expect(short(say('10 pompes 5 fois'))).toBe('pompes 5x10');
    expect(short(say('10 pompes, 5 tractions, 3 dips'))).toBe('pompes 1x10, tractions 1x5, dips 1x3');
    expect(short(say('5 fois 10 pompes et 3 fois 8 tractions, gainage 1 minute'))).toBe('pompes 5x10, tractions 3x8, gainage 1x60');
    expect(short(say('squat 3x8 à 80 kg, tractions 6 6 5, dips 10'))).toBe('squat 3x8, tractions 6-6-5, dips 1x10');
    expect(short(say('circuit 3x10 pompes, 3x8 tractions'))).toBe('pompes 3x10, tractions 3x8');
    expect(say('course 5 tours de piste en 10 minutes')).toHaveLength(1);
    expect(short(say('15 secondes accroché à la barre de traction sans faire de traction'))).toBe('suspension 1x15');
  });
});

const ai = (extra, o = {}) => ({ kind: 'strength', questId: '', catalogId: '', customName: '', sets: [], method: 'straight', durationMin: 0, distanceKm: 0, rpe: 0, note: '', circuit: 0, rounds: 0, circuitMinutes: 0, ...extra, ...o });
const set = (reps, o = {}) => ({ reps, kg: 0, assistKg: 0, seconds: 0, kind: 'work', ...o });

describe('circuits lus par le coach IA', () => {
  const state = { userWeightKg: W, xp: 0, quests: [] };
  const C = { circuit: 1, rounds: 5 };
  it('un tour écrit par le coach IA, multiplié par l’appli', () => {
    const items = aiDictationItems({ items: [ai({ catalogId: 'pushups', customName: 'Pompes', sets: [set(10)] }, C), ai({ catalogId: 'fp_dead_hang', sets: [set(0, { seconds: 15 })] }, C), ai({ kind: 'cardio', catalogId: 'running_endurance', customName: 'Course', distanceKm: 0.4 }, C), ai({ customName: 'Curl', sets: [set(10, { kg: 12 })] })] }, state);
    expect(items.map(i => i.setDetails || i.distanceKm)).toEqual([[10, 10, 10, 10, 10], [15, 15, 15, 15, 15], 2, [10]]);
    expect(items.map(i => !!i.circuit)).toEqual([true, true, true, false]);
  });
  it('reps différentes selon les tours : gardées telles quelles', () => {
    const items = aiDictationItems({ items: [ai({ customName: 'Pompes', sets: [set(21), set(15), set(9)] }, { circuit: 1, rounds: 3 }), ai({ customName: 'Tractions', sets: [set(21), set(15), set(9)] }, { circuit: 1, rounds: 3 })] }, state);
    expect(items[0]).toMatchObject({ setDetails: [21, 15, 9], circuit: { rounds: 3 } });
  });
  it('tours oubliés par le coach IA : repris de la lecture de l’appli', () => {
    const t = '5 tours de 10 pompes et 5 tractions';
    const heard = say(t);
    const items = aiDictationItems({ items: heard.map((h, k) => ai({ customName: h.name, sets: [set([10, 5][k])] })) }, state, heard);
    expect(items.map(i => i.setDetails.length)).toEqual([5, 5]);
    expect(items[0].circuit.rounds).toBe(5);
  });
});

describe('circuit enregistré', () => {
  it('Journal : exercices reliés ; charge habituelle et objectif du coach inchangés ; calories sans longs repos', () => {
    const q = { id: 'q1', catalogId: 'x', name: 'Tractions Pronation', type: 'strength', unit: 'reps', category: 'Dos', goalSets: 3, goalReps: 8, currentValue: 8, currentAssistanceKg: 0, setDetails: [8, 8, 8], history: [{ id: 'a', date: '2026-12-20', value: 8, sets: 3, reps: 8, setDetails: [8, 8, 8], assistanceKg: 0, rpe: 7 }] };
    const state = { userWeightKg: W, xp: 0, quests: [q] };
    const before = computeExerciseTarget(q, { today: '2026-12-27' });
    const res = recordSpokenSession(state, say('5 tours de 10 pompes et 5 tractions', [q]), '2026-12-26').state.quests;
    const t = res.find(x => x.id === 'q1');
    const p = res.find(x => /Pompes/.test(x.name));
    expect(t.history).toHaveLength(2);
    expect(t.history[1].circuit).toMatchObject({ rounds: 5 });
    expect(t.history[1].circuit.id).toBe(p.history[0].circuit.id);
    expect(t).toMatchObject({ currentValue: 8, setDetails: [8, 8, 8] });
    expect(computeExerciseTarget(t, { today: '2026-12-27' }).reps).toEqual(before.reps);
    const sets = [5, 5, 5, 5, 5];
    expect(t.history[1].calories).toBeLessThan(calculateStrengthCalories({ unit: 'reps', setDetails: sets, userWeightKg: W }));
    expect(rebuildEntry(t, t.history[1], { rpe: 7 }, W).calories).toBe(t.history[1].calories);
  });
  it('durée totale dite : elle fixe les calories (7,5 MET, 25 min ≈ 223 kcal)', () => {
    const items = say('5 tours de 10 pompes, 5 tractions et 5 dips en 25 minutes');
    expect(items.reduce((s, i) => s + i.calories, 0)).toBeGreaterThan(218);
    expect(items.reduce((s, i) => s + i.calories, 0)).toBeLessThan(228);
  });
});
