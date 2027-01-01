// 5.3 (Gabin : « c'est pas normal que le coach puisse proposer des séances à 6,5 ; au moins 8 de base, et si l'utilisateur change, il prévient »)
import { afterAll, describe, expect, it } from 'vitest';
import { setMuscleMode } from '../data/muscles';
import { EXERCISE_CATALOG } from '../data/catalog';
import { coachOverview } from './advice';
import { pushPull, totalSets, weakSide } from './choice';
import { startArm } from './goalSetup';
import { focusQuestIds } from './goals';
import { coachRateSession } from './rating';
import { coachBuildCustomSession } from './sessions';
import { live, makeProfile } from './simulation';

afterAll(() => setMuscleMode('simple'));
const lives = Array.from({ length: 70 }, (_, i) => live(makeProfile(i + 1), 4));
const all = lives.flat();
// ce jour-là, la personne a imposé un thème ou une façon de travailler : le coach obéit et prévient
const imposed = x => !!(x.session.chosenType || (x.session.styles && x.session.styles.length));

// profil inspiré de la capture de Gabin : volley, geste d'attaque, objectifs squat et tractions, sauts, créneau de 90 min
function volleyer(minutes) {
  const ids = ['squat', 'pullups', 'bench_press', 'dips', 'fp_rdl', 'fp_hip_thrust_bar', 'fp_face_pull', 'fp_hammer_curl', 'ply_approach_jump', 'ply_block_jump', 'ply_pogo', 'fp_leg_curl_lying'];
  const quests = ids.map(id => EXERCISE_CATALOG.find(c => c.id === id)).map((c, i) => {
    const v = c.unit === 'kg' ? 45 : 8; const date = `2026-10-${20 + (i % 9)}`;
    return { id: `q_${c.id}`, catalogId: c.id, name: c.name, category: c.category, type: 'strength', unit: c.unit, goalMode: 'sets_reps', level: 1, startValue: v, currentValue: v, goalValue: v * 2, goalSets: 3, goalReps: 8, setDetails: [8, 8, 8], history: [{ id: date, date, value: v, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 8 }] };
  });
  const sl = { start: '11:00', end: '12:30' };
  const coach = { sessionsPerWeek: 3, sessionMinutes: minutes, volleyDays: [4, 5], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: { 1: sl, 3: sl, 0: sl }, plyo: { perWeek: 1 }, mainGoal: { kind: 'strength', questId: 'q_squat', target: 120, text: 'Squat' }, goals: [{ kind: 'reps', questId: 'q_pullups', target: 15, text: 'Tractions' }] };
  setMuscleMode('pro');
  return startArm({ quests, userWeightKg: 80, weightHistory: [], muscleMode: 'pro', coach }, 'volley', '2026-11-02');
}

describe('tirage / poussée et durée (5.3.1, capture de Gabin)', () => {
  it.each([75, 90])('%i min : équilibré d’office malgré le repos-pause sur les tractions', minutes => {
    for (const x of live(volleyer(minutes), 3)) {
      const q = Object.fromEntries(x.state.quests.map(y => [y.id, y]));
      const n = pushPull(x.session.exercises, e => q[e.questId] || e);
      expect(weakSide(n), JSON.stringify(n)).toBe(null);
      expect(x.rating.score).toBeGreaterThanOrEqual(8);
    }
  });
  it('durée réglée plus courte que le créneau : le coach le dit, sans parler de séance « allégée »', () => {
    const s75 = coachOverview(volleyer(75), '2026-11-02').session;
    expect(s75.notes.join(' ')).toMatch(/réglée sur 75 min/);
    expect(s75.notes.join(' ')).not.toMatch(/allégée|Séance ajustée/);
    const s90 = coachOverview(volleyer(90), '2026-11-02').session;
    expect(s90.notes.join(' ')).not.toMatch(/réglée sur/);
    expect(s90.estMin).toBeGreaterThan(s75.estMin);
  });
});

describe('le coach choisit', () => {
  it('ses propres séances ont toujours au moins 8 sur 10', () => {
    const own = all.filter(x => !imposed(x));
    expect(own.length).toBeGreaterThan(500);
    expect(own.filter(x => x.rating.score < 8).map(x => `${x.iso} ${x.rating.score} ${x.rating.items.filter(i => i.level !== 'ok').map(i => i.text).join(' / ')}`)).toEqual([]);
  });
  it('5.3.1 : le coach ne se fait pas de remarque qu’il pouvait corriger lui-même (tirage / poussée, volume, ordre)', () => {
    const say = /Beaucoup plus de|Séance chargée|isolation passent|Tu pousses/;
    const bad = all.filter(x => !imposed(x)).flatMap(x => x.rating.items.filter(i => i.level !== 'ok' && say.test(i.text)).map(i => `${x.iso} ${i.text} ${x.session.exercises.map(e => `${e.name} ${e.sets}`).join(', ')}`));
    expect(bad).toEqual([]);
  });
  it('8 exercices au plus (9 à partir de 90 min), volume utile, jamais moins de 2 séries par gros exercice', () => {
    for (const x of all.filter(y => y.session.style !== 'max')) {
      expect(x.session.exercises.length).toBeLessThanOrEqual(x.session.target >= 85 ? 9 : 8);
      expect(totalSets(x.session.exercises)).toBeLessThanOrEqual(24);
      x.session.exercises.filter(e => e.compound).forEach(e => expect(e.sets, e.name).toBeGreaterThanOrEqual(2));
    }
  });
  it('un exercice visé par un objectif n’est jamais laissé de côté', () => {
    for (const x of all) {
      focusQuestIds(x.state.coach).forEach(id => expect(x.session.leftOut || []).not.toContain(id));
    }
    expect(all.some(x => (x.session.leftOut || []).length)).toBe(true); // le test sert à quelque chose : il y a bien des choix
  });
  it('ce qui est laissé de côté revient : en 4 semaines, chaque grand muscle est travaillé', () => {
    lives.forEach((l, i) => {
      if (l.length < 6) return;
      const names = new Set(l.flatMap(x => x.session.exercises.map(e => e.questId)));
      expect(['q_squat', 'q_deadlift', 'q_fp_rdl', 'q_fp_leg_press', 'q_fp_hip_thrust_bar'].some(id => names.has(id)), `jambes ${i}`).toBe(true);
      expect(['q_bench_press', 'q_incline_dumbbell', 'q_dips'].some(id => names.has(id)), `poussée ${i}`).toBe(true);
      expect(['q_barbell_row', 'q_lat_pulldown', 'q_pullups', 'q_fp_seated_row'].some(id => names.has(id)), `tirage ${i}`).toBe(true);
    });
  });
  it('si la personne ajoute trop d’exercices, le coach prévient et la note baisse', () => {
    const x = all.find(y => y.session.exercises.length >= 7 && y.state.quests.length > 16 && !imposed(y));
    setMuscleMode(x.state.muscleMode);
    const ids = x.state.quests.filter(q => !/^ply_/.test(q.catalogId)).map(q => q.id).slice(0, 15);
    const mine = coachRateSession(x.state, coachBuildCustomSession(x.state, ids, x.iso), x.iso);
    expect(mine.score).toBeLessThan(x.rating.score);
    expect(mine.items.some(i => i.level === 'warn' && /c’est beaucoup/.test(i.text))).toBe(true);
  });
});
