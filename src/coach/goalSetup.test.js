// 4.65 (Gabin : « un objectif progresser musculairement dans mon sport » ; « 3 répétitions à 100 kg en squat » ;
// « un maximum d'objectifs, cohérents avec des programmes d'entraînement »).
import { describe, expect, it } from 'vitest';
import { coachDayInfo } from './planning';
import { coachBuildPlanned } from './sessions';
import { coachOverview } from './advice';
import { goalProgress } from './goal';
import { goalPlan } from './longTerm';
import { methodKind, packQuestIds } from './goals';
import { setupGoal, goalPack } from './goalSetup';
import { applyActions, applyUndo, normalizeActions, undoSnapshot } from '../ai/actions';
import { setMuscleMode } from '../data/muscles';

const h = (id, date, sets, value = 90, extra = {}) => ({ id, date, value, sets: sets.length, reps: Math.max(...sets), setDetails: sets, rpe: 8, rpeSet: true, note: '', ...extra });
const q = (id, name, category, catalogId, unit = 'kg') => ({ id, catalogId, name, category, type: 'strength', unit, goalMode: 'sets_reps', level: 1, startValue: 40, currentValue: 40, goalValue: 80, goalSets: 3, goalReps: 8, setDetails: [8, 8, 8],
  history: Array.from({ length: 8 }, (_, i) => h(`${id}${i}`, `2026-10-${String(10 + i * 2).padStart(2, '0')}`, [8, 8, 8], 40)) });
const QUESTS = [
  q('sq', 'Squat Barre', 'Jambes', 'squat'), q('lp', 'Presse à Cuisses', 'Jambes', 'leg_press'),
  q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press'), q('row', 'Rowing Barre Buste Penché', 'Dos', 'barbell_row'),
  q('pu', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown'), q('ohp', 'Développé Militaire', 'Épaules & Bras', 'overhead_press'),
];
const slot = { start: '18:00', end: '19:30' };
const MONDAY = '2026-11-09';
const base = () => ({
  quests: QUESTS, userWeightKg: 80, weightHistory: [],
  coach: { sessionsPerWeek: 3, sessionMinutes: 60, volleyDays: [], sport: '', matchDates: [], splitMode: 'auto', gymSlots: { 1: slot, 3: slot, 5: slot }, profile: { age: 30 } },
});

describe('objectif de répétitions à une charge (« 3 reps à 100 kg au squat »)', () => {
  const sq = { ...QUESTS[0], history: [h('a', '2026-11-01', [5, 5, 4], 90), h('b', '2026-11-05', [2, 3, 1], 100, { setLoads: [100, 95, 100] })] };
  const st = { ...base(), quests: [sq] };
  const goal = { kind: 'reps', questId: 'sq', target: 3, load: 100 };
  it('seules les séries à 100 kg ou plus comptent', () => {
    const p = goalProgress(st, goal, MONDAY);
    expect(p.current).toBe(2); // le 3 était à 95 kg
    expect(p.label).toContain('100 kg');
  });
  it('sans série à la charge : estimation d’après le max', () => {
    const p = goalProgress({ ...st, quests: [{ ...sq, history: [sq.history[0]] }] }, goal, MONDAY);
    expect(p.current).toBeNull();
    expect(p.label).toContain('≈');
    expect(goalPlan({ ...st, quests: [{ ...sq, history: [sq.history[0]] }] }, goal, MONDAY).estimated).toBe(true);
  });
  it('lourd = travaillé comme un objectif de force', () => {
    expect(methodKind(goal)).toBe('strength');
    expect(methodKind({ kind: 'reps', questId: 'sq', target: 15, load: 40 })).toBe('reps');
    expect(methodKind({ kind: 'reps', questId: 'sq', target: 15 })).toBe('reps');
  });
  it('le coach IA comprend la charge', () => {
    const acts = normalizeActions([{ type: 'main_goal', args: { kind: 'reps', questId: 'sq', target: 3, load: 100 } }], st, MONDAY);
    const out = applyActions(st, acts, MONDAY);
    expect(out.coach.mainGoal).toMatchObject({ kind: 'reps', target: 3, load: 100 });
    expect(out.coach.mainGoal.text).toBe('Squat Barre : 3 répétitions à 100 kg');
  });
});

describe('objectifs avec programme', () => {
  setMuscleMode('simple');
  it('sport (football) : exercices du sport ajoutés, sauts réglés, sport enregistré', () => {
    const { state, goal } = setupGoal(base(), { kind: 'sport', sport: 'football' }, MONDAY);
    expect(state.coach.sport).toBe('football');
    expect(state.coach.plyo.perWeek).toBeGreaterThanOrEqual(2);
    expect(goal.questIds.length).toBe(goalPack(goal).length);
    const cats = state.quests.map(x => x.catalogId);
    expect(cats).toContain('fp_leg_curl_lying');
    expect(cats.some(c => String(c).startsWith('ply_'))).toBe(true);
    // pas en double
    expect(new Set(cats).size).toBe(cats.length);
  });
  it('santé : un mouvement déjà suivi du même muscle n’est pas ajouté en double', () => {
    const { state, goal } = setupGoal(base(), { kind: 'health' }, MONDAY);
    expect(goal.questIds).toContain('sq'); // squat déjà suivi : pas de squat goblet en plus
    expect(state.quests.some(x => x.catalogId === 'fp_goblet')).toBe(false);
    expect(goal.power).toBeUndefined();
    const old = setupGoal({ ...base(), coach: { ...base().coach, profile: { age: 67 } } }, { kind: 'health' }, MONDAY);
    expect(old.goal.power).toBe(true);
  });
  it('au plus 2 exercices du programme par séance, qui tournent', () => {
    const st0 = base();
    const acts = normalizeActions([{ type: 'main_goal', args: { kind: 'mobility' } }], st0, MONDAY);
    const st = applyActions(st0, acts, MONDAY);
    const ids = packQuestIds(st.coach);
    expect(ids.length).toBe(4);
    const ov = coachOverview(st, MONDAY);
    const ss = ov.plannedAll.filter(p => p.iso < '2026-11-16').map(p => coachBuildPlanned(st, p, coachDayInfo(p.iso, ov.coach), {}));
    expect(ss.length).toBeGreaterThanOrEqual(2);
    const seen = new Set();
    ss.forEach(s => {
      const inS = s.exercises.filter(e => ids.includes(e.questId)).map(e => e.questId);
      expect(inS.length, s.date).toBeLessThanOrEqual(2);
      inS.forEach(i => seen.add(i));
    });
    expect(seen.size).toBeGreaterThanOrEqual(1);
    // Annuler retire les exercices ajoutés
    const back = applyUndo(st, undoSnapshot(st0, acts));
    expect(back.quests.length).toBe(st0.quests.length);
    expect(back.coach.mainGoal).toBeUndefined();
  });
  it('explosivité : un gros exercice explosif par séance et des sauts', () => {
    const st0 = base();
    const st = applyActions(st0, normalizeActions([{ type: 'main_goal', args: { kind: 'power' } }], st0, MONDAY), MONDAY);
    expect(st.coach.plyo.perWeek).toBe(2);
    const ov = coachOverview(st, MONDAY);
    const p = ov.plannedAll.find(x => x.iso >= MONDAY);
    const s = coachBuildPlanned(st, p, coachDayInfo(p.iso, ov.coach), {});
    expect(s.exercises.filter(e => e.method === 'explosive').length).toBe(1);
  });
});
