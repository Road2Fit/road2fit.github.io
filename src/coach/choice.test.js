// 5.3 (Gabin : « c'est pas normal que le coach puisse proposer des séances à 6,5 ; au moins 8 de base, et si l'utilisateur change, il prévient »)
import { afterAll, describe, expect, it } from 'vitest';
import { setMuscleMode } from '../data/muscles';
import { totalSets } from './choice';
import { focusQuestIds } from './goals';
import { coachRateSession } from './rating';
import { coachBuildCustomSession } from './sessions';
import { live, makeProfile } from './simulation';

afterAll(() => setMuscleMode('simple'));
const lives = Array.from({ length: 70 }, (_, i) => live(makeProfile(i + 1), 4));
const all = lives.flat();
// ce jour-là, la personne a imposé un thème ou une façon de travailler : le coach obéit et prévient
const imposed = x => !!(x.session.chosenType || (x.session.styles && x.session.styles.length));

describe('le coach choisit', () => {
  it('ses propres séances ont toujours au moins 8 sur 10', () => {
    const own = all.filter(x => !imposed(x));
    expect(own.length).toBeGreaterThan(500);
    expect(own.filter(x => x.rating.score < 8).map(x => `${x.iso} ${x.rating.score} ${x.rating.items.filter(i => i.level !== 'ok').map(i => i.text).join(' / ')}`)).toEqual([]);
  });
  it('8 exercices au plus, volume utile, jamais moins de 2 séries par gros exercice', () => {
    for (const x of all.filter(y => y.session.style !== 'max')) {
      expect(x.session.exercises.length).toBeLessThanOrEqual(8);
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
