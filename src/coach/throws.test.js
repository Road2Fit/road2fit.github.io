// 5.5 (Gabin : les lancers font du bruit dans une salle) : réglage « Lancers possibles », pull-over rapide à la place.
import { afterEach, describe, expect, it } from 'vitest';
import { applyActions, normalizeActions } from '../ai/actions';
import { coachContext } from '../ai/context';
import { EXERCISE_CATALOG } from '../data/catalog';
import { setMuscleMode } from '../data/muscles';
import { missingPlyo, plyoQuests } from './contraction';
import { FAST_PULL, doable, isThrow } from './equipment';
import { armOn, setThrows, startArm } from './goalSetup';
import { coachDayInfo } from './planning';
import { coachRateSession } from './rating';
import { coachBuildPlanned } from './sessions';

const DAY = '2026-11-09';
const slot = { start: '18:00', end: '19:30' };
const q = (id, name, category, catalogId) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 40, currentValue: 40, goalValue: 80, goalSets: 3, goalReps: 8, history: [{ id: `h${id}`, date: '2026-11-02', value: 40, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 8 }] });
const base = (coach = {}) => ({
  quests: [q('sq', 'Squat Barre', 'Jambes', 'squat'), q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press'), q('row', 'Rowing Barre Buste Penché', 'Dos', 'barbell_row'), q('pu', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown'), q('ohp', 'Développé Militaire', 'Épaules & Bras', 'overhead_press')],
  userWeightKg: 80, weightHistory: [], coach: { sessionsPerWeek: 3, sessionMinutes: 60, volleyDays: [], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: { 1: slot, 3: slot, 5: slot }, ...coach },
});
const build = (st, type, coach = {}) => coachBuildPlanned({ ...st, coach: { ...st.coach, ...coach, dayTypes: { [DAY]: type } } }, { iso: DAY, templateIdx: 0 }, coachDayInfo(DAY, { ...st.coach, ...coach }));
const cid = (st, e) => st.quests.find(x => x.id === e.questId).catalogId;
afterEach(() => setMuscleMode('simple'));

describe('lancers possibles : non', () => {
  for (const mode of ['simple', 'optimized']) for (const type of ['UPPER', 'FB']) for (const plyo of [0, 2]) it(`${type} (${mode}, sauts ${plyo}) : aucun lancer, pull-over léger et rapide en premier, note d’au moins 8`, () => {
    setMuscleMode(mode);
    const st = setThrows(startArm(base({ plyo: { perWeek: plyo } }), 'volley', DAY), false, DAY);
    const s = build(st, type);
    const ids = s.exercises.map(e => cid(st, e));
    expect(ids.some(isThrow)).toBe(false);
    expect(ids[0]).toBe(FAST_PULL);
    expect(ids.filter(x => x === FAST_PULL).length).toBe(1);
    const e = s.exercises[0];
    expect(e.method).toBe('explosive');
    expect(e.plan.length).toBeGreaterThanOrEqual(3);
    e.plan.forEach(p => { expect(p.reps).toBeGreaterThanOrEqual(6); expect(p.reps).toBeLessThanOrEqual(8); });
    expect(s.notes.join(' ')).toMatch(/Pull-over/);
    const r = coachRateSession({ ...st, coach: { ...st.coach, dayTypes: { [DAY]: type } } }, s, DAY);
    expect(r.score, JSON.stringify(r).slice(0, 400)).toBeGreaterThanOrEqual(8);
  });
  it('rien ne change sur « oui » ou sans réponse', () => {
    const st = startArm(base(), 'volley', DAY);
    const a = build(st, 'UPPER'), b = build(setThrows(st, true, DAY), 'UPPER');
    expect(a.exercises.map(e => e.questId)).toEqual(b.exercises.map(e => e.questId));
    expect(isThrow(cid(st, a.exercises[0]))).toBe(true);
  });
  it('les lancers restent dans la liste ; le coach n’en ajoute plus ; le pull-over est ajouté une seule fois', () => {
    const st = startArm(base(), 'volley', DAY);
    const n = setThrows(st, false, DAY);
    expect(n.quests).toEqual(st.quests);
    expect(plyoQuests(n).some(x => isThrow(x.catalogId))).toBe(false);
    expect(missingPlyo({ quests: [], coach: n.coach }, 'volley').some(isThrow)).toBe(false);
    expect(doable(EXERCISE_CATALOG.find(c => c.id === 'ply_mb_slam'), n.coach)).toBe(false);
    const without = { ...st, quests: st.quests.filter(x => x.catalogId !== FAST_PULL) };
    const m = setThrows(without, false, DAY);
    expect(m.quests.filter(x => x.catalogId === FAST_PULL).map(x => x.history)).toEqual([[]]);
    expect(setThrows(m, false, DAY).quests.length).toBe(m.quests.length);
    expect(armOn(setThrows(startArm(base({ throwsOk: false }), 'volley', DAY), false, DAY), 'volley')).toBe(true);
    expect(setThrows(base({ sport: 'football' }), false, DAY).quests.length).toBe(5);
  });
  it('choix de la personne gardés : un lancer choisi pour ce jour, des séries réglées à la main', () => {
    const st = setThrows(startArm(base(), 'volley', DAY), false, DAY);
    const slam = st.quests.find(x => x.catalogId === 'ply_x_ball_overhead');
    const s = build(st, 'UPPER', { exStyles: { [DAY]: { [slam.id]: 'normal' } } });
    expect(s.exercises.some(e => e.questId === slam.id)).toBe(true);
  });
  it('coach IA : lit et change le réglage', () => {
    const st = startArm(base(), 'volley', DAY);
    const out = applyActions(st, normalizeActions([{ type: 'settings', args: { throwsOk: false } }], st, DAY), DAY);
    expect(out.coach.throwsOk).toBe(false);
    const c = coachContext(out, DAY);
    expect(c).toMatch(/\(throwsOk\) : non/);
    expect(c).toMatch(/LANCERS PAS POSSIBLES/);
    expect(c).not.toMatch(/PRIORITAIRES du geste[^\n]*Lancer de Ballon/);
  });
});
