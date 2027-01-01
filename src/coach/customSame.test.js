// 5.5.1 (Gabin, vidéo : « juste le fait de cliquer sur modifier les exercices change le pull-over ») : la séance personnalisée est
// EXACTEMENT la séance proposée tant que la personne n'a rien changé, quels que soient ses réglages.
import { afterEach, describe, expect, it } from 'vitest';
import { setMuscleMode } from '../data/muscles';
import { FAST_PULL } from './equipment';
import { setThrows, startArm } from './goalSetup';
import { coachDayInfo } from './planning';
import { coachBuildCustomSession, coachBuildPlanned, keepSession } from './sessions';

const DAY = '2026-11-09';
const hist = (id, v, n) => Array.from({ length: n }, (_, i) => ({ id: `h${id}${i}`, date: `2026-${i < 4 ? '10' : '11'}-0${(i % 4) + 1 + (i < 4 ? 4 : 0)}`, value: v, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 8 }));
const q = (id, name, category, catalogId, n) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 40, currentValue: 40, goalValue: 80, goalSets: 3, goalReps: 8, history: hist(id, 40, n) });
const base = (coach = {}, n = 8) => ({
  quests: [q('sq', 'Squat Barre', 'Jambes', 'squat', n), q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press', n), q('row', 'Rowing Barre Buste Penché', 'Dos', 'barbell_row', n), q('pu', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown', n), q('ohp', 'Développé Militaire', 'Épaules & Bras', 'overhead_press', n), q('cu', 'Curl Biceps Barre', 'Épaules & Bras', 'barbell_curl', n), q('lat', 'Élévations Latérales Haltères', 'Épaules & Bras', 'lateral_raise', n)],
  userWeightKg: 80, weightHistory: [], coach: { sessionsPerWeek: 3, sessionMinutes: 75, volleyDays: [], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: {}, ...coach },
});
const planned = (st, type) => coachBuildPlanned({ ...st, coach: { ...st.coach, dayTypes: { [DAY]: type } } }, { iso: DAY, templateIdx: 0 }, coachDayInfo(DAY, st.coach));
const custom = (st, s, kept = keepSession(st, s), ids = s.exercises.map(e => e.questId)) => coachBuildCustomSession(st, ids, DAY, { sets: kept.sets, base: kept.base });
const view = s => s.exercises.map(e => ({ id: e.questId, sets: e.sets, reps: e.targetReps, load: e.load, assist: e.assist, method: e.method, plan: (e.plan || []).map(p => [p.reps, p.load, p.rest ?? p.restSec]), rest: e.restSec, ss: e.superset ?? e.ss ?? null }));
const volley = (c, n) => setThrows(startArm(base(c, n), 'volley', DAY), false, DAY);
afterEach(() => setMuscleMode('simple'));

describe('« Modifier les exercices » ne change rien tout seul', () => {
  const cases = {
    'volley sans lancer': () => volley({ plyo: { perWeek: 2 } }),
    'volley avec lancer': () => startArm(base({ plyo: { perWeek: 2 } }), 'volley', DAY),
    'explosivité': () => base({ mainGoal: { kind: 'power', text: 'x' } }),
    'plus de muscle': () => base({ mainGoal: { kind: 'muscle', arena: 'Pectoraux', text: 'x' } }),
    'séance courte': () => base({ sessionMinutes: 45 }),
    'variété': () => base({ methodStyle: 'variety' }),
    'variété courte': () => base({ methodStyle: 'variety', sessionMinutes: 45 }),
    'geste en apprentissage': () => volley({}, 1),
  };
  for (const [name, mk] of Object.entries(cases)) for (const mode of ['simple', 'optimized']) for (const type of ['UPPER', 'FB', 'LEGS']) it(`${name}, ${type}, ${mode}`, () => {
    setMuscleMode(mode);
    const st = mk();
    const s = planned(st, type);
    expect(s.exercises.length).toBeGreaterThan(0);
    const c = custom(st, s);
    expect(view(c)).toEqual(view(s));
    expect(view(custom(st, c))).toEqual(view(s)); // et une 2e fois
  });
  it('retirer un exercice ne change pas la façon des autres', () => {
    const st = base({ mainGoal: { kind: 'power', text: 'x' } });
    const s = planned(st, 'FB');
    const kept = keepSession(st, s);
    const first = s.exercises.find(e => e.method === 'explosive');
    const ids = s.exercises.map(e => e.questId).filter(id => id !== first.questId);
    expect(custom(st, s, kept, ids).exercises.map(e => [e.questId, e.method])).toEqual(s.exercises.filter(e => e !== first).map(e => [e.questId, e.method]));
  });
  it('pull-over rapide : les boutons du crayon font ce qu’ils disent, avant et après « Modifier »', () => {
    const st = volley({});
    const s = planned(st, 'UPPER');
    const e0 = s.exercises.find(e => st.quests.find(x => x.id === e.questId).catalogId === FAST_PULL);
    const set = o => ({ ...st, quests: st.quests.map(x => (x.id === e0.questId ? { ...x, coachOverride: { entries: 0, ...o } } : x)) });
    const get = (x, r) => r.exercises.find(e => e.questId === e0.questId);
    const kept = keepSession(st, s);
    for (const build of [x => planned(x, 'UPPER'), x => custom(x, s, kept)]) {
      const up = get(st, build(set({ load: e0.load + 2.5 })));
      expect(up.method).toBe('explosive');
      expect(up.plan[0].load).toBeGreaterThan(e0.plan[0].load);
      const four = get(st, build(set({ sets: 4 })));
      expect([four.sets, four.plan[0].load, four.plan[0].reps]).toEqual([4, e0.plan[0].load, 7]);
    }
    const more = get(st, planned(set({ repsDelta: 1 }), 'UPPER'));
    expect(more.targetReps).toEqual([8, 8, 8]);
    const fixed = get(st, custom(set({ reps: [11, 11, 11] }), s, kept));
    expect([fixed.method, fixed.targetReps, fixed.plan[0].load]).toEqual(['explosive', [8, 8, 8], e0.plan[0].load]);
  });
});
