// 4.67 (Gabin : « compter les séances de sport (volley…) et le cardio dans l'équilibre des muscles, au prorata ;
// peut-être moins de séances jambes parce que le volley les utilise déjà »).
import { describe, expect, it } from 'vitest';
import { sportMusclesOf, SETS_PER_HOUR } from '../data/sportMuscles';
import { sportLoad, sportSetsOf, sportCovered, effortFactor } from './sportLoad';
import { coachBalance, coachOverview } from './advice';
import { coachBuildPlanned } from './sessions';
import { coachDayInfo } from './planning';
import { EXERCISE_CATALOG } from '../data/catalog';
import { setMuscleMode } from '../data/muscles';

const MONDAY = '2026-11-09';
const h = (id, date, sets, value = 40) => ({ id, date, value, sets: sets.length, reps: Math.max(...sets), setDetails: sets, rpe: 7, note: '' });
const sq = (id, name, category, catalogId) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 40, currentValue: 40, goalValue: 80, goalSets: 4, goalReps: 8, setDetails: [8, 8, 8, 8],
  history: ['2026-10-14', '2026-10-21', '2026-10-28', '2026-11-04'].flatMap((d, i) => [h(`${id}${i}a`, d, [8, 8, 8, 8]), h(`${id}${i}b`, d.replace(/(\d\d)$/, m => String(+m + 2).padStart(2, '0')), [8, 8, 8, 8])]) });
const volley = (sessions, min = 120, rpe = 7) => ({ id: 'vb', catalogId: 'volleyball', name: 'Volley-ball', category: 'Volley-ball', type: 'cardio', unit: 'min', cardioMode: 'volleyball',
  history: Array.from({ length: sessions }, (_, i) => ({ id: `v${i}`, date: `2026-10-${String(13 + i * 3).padStart(2, '0')}`, value: min, durationMin: min, rpe })) });
const slot = { start: '18:00', end: '19:30' };
const base = quests => ({ quests, userWeightKg: 80, weightHistory: [],
  coach: { sessionsPerWeek: 3, sessionMinutes: 60, volleyDays: [], sport: '', matchDates: [], splitMode: 'auto', gymSlots: { 1: slot, 3: slot, 5: slot }, profile: { age: 30 } } });

describe('sport et cardio dans l’équilibre des muscles', () => {
  it('chaque activité cardio / sport du catalogue a ses muscles', () => {
    const none = EXERCISE_CATALOG.filter(c => c.type === 'cardio' && !Object.keys(sportMusclesOf(c)).length).map(c => c.id);
    expect(none).toEqual([]);
  });
  it('volley : jambes, épaules, abdos ; course : surtout mollets ; au prorata de la durée et de l’effort', () => {
    const v = sportMusclesOf({ catalogId: 'volleyball' });
    expect(v.Quadriceps).toBe(1); expect(v.Épaules).toBe(1); expect(v.Abdominaux).toBeGreaterThan(0);
    expect(sportMusclesOf({ catalogId: 'running_endurance' }).Mollets).toBe(1);
    const e = { durationMin: 120, rpe: 6, quest: { catalogId: 'volleyball', unit: 'min' } };
    expect(sportSetsOf(e).Quadriceps).toBeCloseTo(2 * SETS_PER_HOUR);
    expect(sportSetsOf({ ...e, durationMin: 60 }).Quadriceps).toBeCloseTo(SETS_PER_HOUR);
    expect(effortFactor(9)).toBe(1.5); expect(effortFactor(3)).toBe(0.5); expect(effortFactor()).toBe(1);
    expect(sportSetsOf({ ...e, quest: { name: 'Match de foot', unit: 'min' } }).Quadriceps).toBeGreaterThan(0); // exercice perso : d'après le nom
  });
  it('l’onglet Équilibre compte le sport (« dont sport »), l’objectif muscle non', () => {
    setMuscleMode('optimized');
    const st = base([volley(8)]);
    const row = coachBalance(st, MONDAY).rows.find(r => r.arena === 'Quadriceps');
    // 8 séances × 2 h × 1,5 × (7/6) / 4 semaines = 7
    expect(row.sport).toBe(7); expect(row.strength).toBe(0); expect(row.avg).toBe(7);
    expect(coachBalance(st, MONDAY, { noSport: true }).rows.find(r => r.arena === 'Quadriceps').avg).toBe(0);
    expect(sportLoad(st, MONDAY).list[0]).toMatchObject({ name: 'Volley-ball', minutes: 960, n: 8 });
    // mode simple : les jambes ne comptent qu'une fois (le muscle le plus sollicité, pas la somme)
    setMuscleMode('simple');
    expect(coachBalance(st, MONDAY).rows.find(r => r.arena === 'Jambes').sport).toBe(7);
    setMuscleMode('optimized');
  });
  it('le coach met une série de moins aux jambes quand muscu + volley atteignent la cible', () => {
    setMuscleMode('optimized');
    const strength = [sq('sq', 'Squat Barre', 'Jambes', 'squat'), sq('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press'), sq('row', 'Rowing Barre Buste Penché', 'Dos', 'barbell_row'), sq('ohp', 'Développé Militaire', 'Épaules & Bras', 'overhead_press')];
    const build = st => { const ov = coachOverview(st, MONDAY); const p = ov.plannedAll[0]; return coachBuildPlanned(st, p, coachDayInfo(p.iso, ov.coach), {}); };
    const without = build(base(strength));
    const withV = base([...strength, volley(8)]);
    expect(sportCovered(withV, MONDAY).has('Quadriceps')).toBe(true);
    const s = build(withV);
    const a = without.exercises.find(e => e.questId === 'sq'), b = s.exercises.find(e => e.questId === 'sq');
    expect(b.sets).toBe(a.sets - 1);
    expect(s.notes.join(' ')).toMatch(/Ton sport et ton cardio font déjà bien travailler Quadriceps/);
    // le développé couché (pas sollicité par le volley à ce point) garde ses séries
    expect(s.exercises.find(e => e.questId === 'bp').sets).toBe(without.exercises.find(e => e.questId === 'bp').sets);
  });
});
