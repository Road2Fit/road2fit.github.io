// 4.73 (Gabin) : exercices du geste d'attaque dans la catégorie Volley, en priorité dans les séances haut du corps / corps entier.
import { afterEach, describe, expect, it } from 'vitest';
import { coachContext } from '../ai/context';
import { applyActions, normalizeActions } from '../ai/actions';
import { sportExercises } from '../components/ExercisePicker';
import { EXERCISE_CATALOG } from '../data/catalog';
import { sportArmIds } from '../data/sportPerf';
import { setMuscleMode } from '../data/muscles';
import { coachDayInfo } from './planning';
import { coachBuildPlanned } from './sessions';
import { armOn, startArm } from './goalSetup';

const DAY = '2026-11-09';
const slot = { start: '18:00', end: '19:30' };
const q = (id, name, category, catalogId) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 40, currentValue: 40, goalValue: 80, goalSets: 3, goalReps: 8, history: [{ id: `h${id}`, date: '2026-11-02', value: 40, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 8 }] });
const base = (coach = {}) => ({
  quests: [q('sq', 'Squat Barre', 'Jambes', 'squat'), q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press'), q('row', 'Rowing Barre Buste Penché', 'Dos', 'barbell_row'), q('pu', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown'), q('ohp', 'Développé Militaire', 'Épaules & Bras', 'overhead_press'), q('cu', 'Curl Barre', 'Épaules & Bras', 'barbell_curl')],
  userWeightKg: 80, weightHistory: [], coach: { sessionsPerWeek: 3, sessionMinutes: 60, volleyDays: [], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: { 1: slot, 3: slot, 5: slot }, ...coach },
});
const build = (st, type) => coachBuildPlanned({ ...st, coach: { ...st.coach, dayTypes: { [DAY]: type } } }, { iso: DAY, templateIdx: 0 }, coachDayInfo(DAY, st.coach));
const arms = (st, s) => s.exercises.filter(e => sportArmIds('volley').includes((st.quests.find(x => x.id === e.questId) || {}).catalogId));
afterEach(() => setMuscleMode('simple'));

describe('geste d’attaque au volley', () => {
  it('tous les exercices existent et sont dans la catégorie Volley ; un autre sport n’en a pas', () => {
    const ids = sportExercises('volley').ids;
    for (const id of sportArmIds('volley')) { expect(EXERCISE_CATALOG.some(c => c.id === id), id).toBe(true); expect(ids, id).toContain(id); }
    expect(ids).toContain('ply_approach_jump');
    expect(sportArmIds('football')).toEqual([]);
  });
  it('mise en place : exercices ajoutés, objectif sport en plus, sauts et objectif principal inchangés, rien en double', () => {
    const st = startArm(base({ mainGoal: { kind: 'weight', target: 78, text: 'Poids : 78 kg' }, plyo: { perWeek: 1 } }), 'volley', DAY);
    expect(armOn(st, 'volley')).toBe(true);
    expect(st.coach.mainGoal.kind).toBe('weight');
    expect(st.coach.goals.map(g => g.kind)).toEqual(['sport']);
    expect(st.coach.plyo.perWeek).toBe(1);
    const again = startArm(st, 'volley', DAY);
    expect(again.quests.length).toBe(st.quests.length);
    expect(again.coach.goals.length).toBe(1);
  });
  for (const mode of ['simple', 'optimized']) for (const type of ['UPPER', 'FB']) it(`${type} (${mode}) : un lancer en premier et 2 exercices du geste, durée tenue`, () => {
    setMuscleMode(mode);
    const st = startArm(base(), 'volley', DAY);
    const s = build(st, type);
    const a = arms(st, s);
    expect(s.exercises[0].questId).toBe(a[0].questId);
    expect(a.filter(e => /^ply_/.test(st.quests.find(x => x.id === e.questId).catalogId)).length).toBe(1);
    expect(a.length).toBeGreaterThanOrEqual(3);
    expect(s.exercises.length).toBeGreaterThan(a.length); // le reste de la séance est toujours là
    expect(s.estMin).toBeLessThanOrEqual(70);
    expect(s.notes.join(' ')).toMatch(/geste d’attaque/);
  });
  it('rien sans l’objectif sport ; rien un jour de jambes ; pas de lancer la veille d’un match', () => {
    const st = startArm(base(), 'volley', DAY);
    expect(build({ ...st, coach: { ...st.coach, mainGoal: null, goals: [] } }, 'UPPER').notes.join(' ')).not.toMatch(/geste d’attaque/);
    expect(build(st, 'LEGS').notes.join(' ')).not.toMatch(/geste d’attaque/);
    const m = build({ ...st, coach: { ...st.coach, matchDates: ['2026-11-10'] } }, 'UPPER');
    expect(m.exercises.some(e => /Lancer/.test(e.name))).toBe(false);
    expect(arms(st, m).length).toBeGreaterThanOrEqual(2);
  });
  it('coach IA : la liste est dans le contexte ; l’objectif sport l’installe', () => {
    const st = base();
    expect(coachContext(st, DAY)).toMatch(/PRIORITAIRES du geste d’attaque.*catalogId ply_x_spike_throw/);
    const out = applyActions(st, normalizeActions([{ type: 'main_goal', args: { kind: 'sport', sport: 'volley' } }], st, DAY), DAY);
    expect(armOn(out, 'volley')).toBe(true);
    expect(coachContext(out, DAY)).toMatch(/Priorité DÉJÀ en place/);
    expect(coachContext(base({ sport: 'football' }), DAY)).not.toMatch(/PRIORITAIRES du geste/);
  });
});
