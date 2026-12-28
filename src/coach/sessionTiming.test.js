// 4.75 (Gabin) : la durée estimée s'adapte au rythme réel, séance après séance.
import { afterEach, describe, expect, it } from 'vitest';
import { exerciseMinutes, sessionMinutes, setWorkSec } from './methods';
import { BASE_PACE, currentPace, learnPace, paceText, setPace } from './pace';
import { measureSession } from './sessionTiming';
import { mergeStates } from '../sync/merge';

const T0 = 1766000000000;
const items = n => Array.from({ length: n }, (_, i) => ({ questId: `q${i}`, name: 'Exercice', sets: 3, targetReps: [8, 8, 8], restSec: 120 }));
/** Séance jouée avec un vrai rythme : k = séries et repos, change et start en minutes. */
function play({ k = 1, change = 1, start = 5, its = items(5), skip = 0, at = T0, noise = () => 0 }) {
  let t = at + (start + change) * 60000; const times = []; const data = {};
  its.slice(0, its.length - skip).forEach((it, n) => {
    if (n) t += change * 60000;
    data[it.questId] = { reps: [8, 8, 8], done: [true, true, true] };
    for (let j = 0; j < 3; j++) { t += (k * (setWorkSec(8) + (j ? it.restSec : 0)) + noise()) * 1000; times.push({ q: it.questId, j, t }); }
  });
  its.slice(its.length - skip).forEach(it => { data[it.questId] = { reps: [8, 8, 8], done: [false, false, false] }; });
  return { startedAt: at, items: its, data, times };
}
const day = i => `2026-12-${String(i + 1).padStart(2, '0')}`;
afterEach(() => setPace(null));

describe('durée réelle d’une séance', () => {
  it('retrouve le rythme joué, et la durée réelle', () => {
    const g = play({ k: 1.3, change: 3, start: 9 });
    const m = measureSession(g, day(0));
    expect(m.set).toBeCloseTo(1.3, 1); expect(m.change).toBeCloseTo(3, 1); expect(m.start).toBeCloseTo(9, 1);
    expect(m.min).toBe(Math.round((g.times.at(-1).t - T0) / 60000));
    expect(m.est).toBe(sessionMinutes(items(5)));
  });
  it('séance écourtée : comparée aux séries faites seulement', () => {
    const m = measureSession(play({ skip: 3 }), day(0));
    expect(Math.abs(m.min - m.est)).toBeLessThanOrEqual(1);
  });
  it('téléphone oublié 40 min : pas compté ; séries cochées après coup, ou séance trop courte : pas de mesure', () => {
    const g = play({});
    g.times.slice(7).forEach(e => { e.t += 40 * 60000; });
    const m = measureSession(g, day(0));
    expect(Math.abs(m.min - m.est)).toBeLessThanOrEqual(4);
    expect(m.set).toBeCloseTo(1, 1);
    const f = play({}); f.times.forEach((e, i) => { e.t = T0 + 60000 + i * 2000; });
    expect(measureSession(f, day(0))).toBe(null);
    expect(measureSession(play({ its: items(1) }), day(0))).toBe(null);
    expect(measureSession({ ...play({}), times: undefined }, day(0))).toBe(null);
  });
  it('retour en arrière, exercice remplacé, test de max : rien ne casse, le test ne sert pas à apprendre', () => {
    const g = play({}); g.times.push({ ...g.times[4], t: g.times[4].t - 5000 });
    g.items = g.items.filter(x => x.questId !== 'q1'); delete g.data.q1;
    expect(measureSession(g, day(0)).set).toBeCloseTo(1, 1);
    const h = play({}); h.items = h.items.map(x => ({ ...x, method: 'max_test' }));
    const m = measureSession(h, day(0));
    expect(m.set).toBe(undefined); expect(m.est).toBe(null);
  });
});

describe('apprentissage petit à petit', () => {
  it('rien de mesuré : durées inchangées', () => {
    expect(learnPace([])).toEqual(BASE_PACE); expect(paceText()).toBe('');
    expect(exerciseMinutes(items(1)[0])).toBeCloseTo((3 * setWorkSec(8) + 240) / 60 + 1);
  });
  it('l’erreur baisse de séance en séance jusqu’à moins de 5 %, même avec des séances irrégulières', () => {
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
    let times = []; const err = [];
    for (let i = 0; i < 12; i++) {
      setPace({ sessionTimes: times, coach: {} });
      const m = measureSession(play({ k: 1.25, change: 2.5, start: 8, at: T0 + i * 86400000, noise: () => rnd() * 40 }), day(i));
      err.push(Math.abs(m.est - m.min) / m.min);
      times = [...times, m];
    }
    expect(err[0]).toBeGreaterThan(0.2);
    expect(err[2]).toBeLessThan(err[0] / 2);
    expect(Math.max(...err.slice(8))).toBeLessThan(0.05);
  });
  it('une séance inhabituelle ne fait pas sursauter ; la personne peut couper l’adaptation', () => {
    const calm = Array.from({ length: 8 }, (_, i) => ({ id: `t_${i}`, date: day(i), set: 1, change: 1, start: 5 }));
    const p = learnPace([...calm, { id: 't_9', date: day(9), set: 2, change: 8, start: 20 }]);
    expect(p.set).toBeLessThanOrEqual(1.21);
    const st = { sessionTimes: [{ id: 't_1', date: day(1), set: 1.5, change: 3, start: 5 }], coach: {} };
    setPace(st); expect(currentPace().set).toBeGreaterThan(1.2); expect(paceText()).toContain('1 séance mesurée');
    setPace({ ...st, coach: { paceOff: true } }); expect(currentPace()).toEqual(BASE_PACE);
  });
  it('deux appareils : les séances mesurées sont réunies', () => {
    const a = { id: 't_1', date: day(1), min: 50 }; const b = { id: 't_2', date: day(2), min: 60 };
    const base = { quests: [], sessionTimes: [] };
    const r = mergeStates(base, { ...base, sessionTimes: [a] }, { ...base, sessionTimes: [b] });
    expect((r.state || r.merged || r).sessionTimes.map(x => x.id).sort()).toEqual(['t_1', 't_2']);
  });
});
