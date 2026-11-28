// 4.50 : séance « Test de max » (demande de Gabin) : séance sûre, déconseillée trop tôt.
import { describe, it, expect } from 'vitest';
import { EXERCISE_CATALOG } from '../data/catalog';
import { makeQuestFromCatalog } from '../lib/questFactory';
import { INITIAL_STATE } from '../data/initialState';
import { addDaysISO } from '../lib/dates';
import { buildMaxTest, adaptAfterAttempt, maxTestPlan, maxTestReadiness, maxTestWarmup, pickMaxLifts } from './maxTest';
import { coachBuildCustomSession, coachBuildPlanned } from './sessions';
import { setDayStyle, toggleDayStyle } from './contraction';
import { warmupSets } from './warmup';
import { computeExerciseTarget } from './targets';
import { applyStrengthSession } from '../lib/sessionRecord';

const today = '2026-11-22';
const byId = id => EXERCISE_CATALOG.find(c => c.id === id);
// exercice avec n séances de 5 reps à `kg`, une par semaine jusqu'à aujourd'hui
function quest(id, kg, n) {
  const q = makeQuestFromCatalog(byId(id), { ...INITIAL_STATE, quests: [] }, today).quest;
  const history = Array.from({ length: n }, (_, i) => ({ id: `h${id}${i}`, date: addDaysISO(today, -7 * (n - i)), value: kg, sets: 3, reps: 5, setDetails: [5, 5, 5], rpe: 8 }));
  return { ...q, currentValue: kg, history };
}
const mk = (level, n = 20, extra = {}) => ({
  ...INITIAL_STATE, userWeightKg: 80,
  quests: [quest('squat', 100, n), quest('bench_press', 80, n), quest('deadlift', 120, n), quest('pullups', 0, n)].filter(Boolean),
  coach: { ...(INITIAL_STATE.coach || {}), experience: level ? { level } : undefined, dayStyles: { [today]: 'max' }, ...extra },
});

describe('qui peut faire un vrai 1RM', () => {
  it('pratiquant avec 20 semaines et le geste rodé : oui', () => {
    expect(maxTestReadiness(mk('advanced'), today).ok).toBe(true);
  });
  it('débutant déclaré depuis moins de 12 semaines : non (test de 5 reps à la place)', () => {
    const r = maxTestReadiness(mk('beginner', 6), today);
    expect(r).toMatchObject({ ok: false, why: 'beginner' });
  });
  it('65 ans et plus : non (Pollock 1991)', () => {
    expect(maxTestReadiness(mk('advanced', 20, { profile: { age: 70 } }), today).why).toBe('age');
  });
  it('exercice fait moins de 6 fois : geste pas encore rodé', () => {
    const s = mk('advanced');
    expect(maxTestReadiness(s, today, quest('bench_press', 80, 3))).toMatchObject({ ok: false, why: 'sessions' });
  });
});

describe('séance de test', () => {
  const di = { iso: today, legsOk: true };
  it('jour « Test de max » : plusieurs exercices de muscles différents, tous types, avec les consignes de sécurité', () => {
    const s = coachBuildPlanned(mk('advanced'), { iso: today, templateIdx: 0 }, di);
    expect(s.style).toBe('max');
    expect(s.exercises.length).toBeGreaterThan(0);
    expect(s.exercises.length).toBeGreaterThanOrEqual(4);
    expect(s.exercises.length).toBeLessThanOrEqual(6);
    expect(s.exercises.every(e => e.method === 'max_test')).toBe(true);
    expect(s.exercises.filter(e => e.kind === 'load').every(e => e.maxMode === '1rm')).toBe(true);
    // tractions au poids du corps : le plus de répétitions possible
    const pu = s.exercises.find(e => e.catalogId === 'pullups');
    expect(pu.maxMode).toBe('reps');
    expect(pu.plan).toHaveLength(1);
    expect(pu.plan[0].kind).toBe('amrap');
    expect(s.notes.join(' ')).toMatch(/Sécurité/);
    expect(s.estMin).toBeGreaterThan(20);
    expect(s.estMin).toBeLessThan(90);
  });
  it('débutant : test de 5 reps, et la note dit pourquoi', () => {
    const s = coachBuildPlanned(mk('beginner', 6), { iso: today, templateIdx: 0 }, di);
    expect(s.exercises.filter(e => e.kind === 'load').every(e => e.maxMode === '5rm' && e.plan.every(p => p.reps === 5))).toBe(true);
    expect(s.notes.join(' ')).toMatch(/Pas de vrai test à 1 répétition/);
  });
  it('jambes interdites (veille de match) : pas de squat ni de soulevé de terre', () => {
    const lifts = pickMaxLifts(mk('advanced'), { legsOk: false });
    expect(lifts.map(q => q.catalogId)).not.toContain('squat');
    expect(lifts.map(q => q.catalogId)).not.toContain('deadlift');
  });
  it('essais : 95 %, 100 %, puis record ; échauffement en montée, toujours sous le 1er essai', () => {
    const e = { name: 'Développé couché', catalogId: 'bench_press', arena: 'Pectoraux', kind: 'load', load: 100, method: 'max_test', maxMode: '1rm' };
    const plan = maxTestPlan(e, '1rm');
    expect(plan.map(p => p.load)).toEqual([95, 100, 102.5]);
    expect(plan.every(p => p.reps === 1 && p.rest >= 180)).toBe(true);
    const w = warmupSets(e, [{ arena: 'Pectoraux' }]);
    expect(w).toEqual(maxTestWarmup(e));
    expect(w.length).toBeGreaterThanOrEqual(3);
    w.forEach((x, i) => { expect(x.load).toBeLessThan(95); if (i) expect(x.load).toBeGreaterThan(w[i - 1].load); });
  });
  it('essai manqué : le suivant un peu sous l’essai manqué ; deux manqués : on arrête', () => {
    const it0 = { name: 'Développé couché', catalogId: 'bench_press', arena: 'Pectoraux', kind: 'load', load: 100, method: 'max_test' };
    const plan = maxTestPlan(it0, '1rm');
    const it1 = { ...it0, plan };
    const d = { load: 100, loads: plan.map(p => p.load), reps: plan.map(p => p.reps) };
    const a = adaptAfterAttempt(it1, d, 1, 0);
    expect(a.next).toBeLessThan(100);
    expect(a.next).toBeGreaterThanOrEqual(95);
    expect(adaptAfterAttempt(it1, d, 1, 1)).toBeNull();
    const b = adaptAfterAttempt(it1, { ...d, reps: [0, 1, 1] }, 1, 0);
    expect(b.stop).toBe(true);
  });
});

describe('test lesté', () => {
  it('dips lestés : essais lestés puis max de reps au poids du corps', () => {
    const d = quest('dips', 0, 20);
    const dips = { ...d, currentAssistanceKg: -20, history: d.history.map(h => ({ ...h, assistanceKg: -20 })) };
    const s0 = mk('advanced');
    const st = { ...s0, quests: [...s0.quests.filter(q => q.catalogId !== 'dips'), dips] };
    const s = coachBuildPlanned(st, { iso: today, templateIdx: 0 }, { iso: today, legsOk: true });
    const e = s.exercises.find(x => x.catalogId === 'dips');
    expect(e.maxMode).toBe('lest');
    const lests = e.plan.filter(p => p.kind === 'max').map(p => -p.assist);
    expect(lests[0]).toBeGreaterThan(20);
    expect(lests[1]).toBeGreaterThan(lests[0]);
    expect(e.plan[e.plan.length - 1]).toMatchObject({ kind: 'amrap', assist: 0 });
    const w = warmupSets(e, []);
    expect(w[0]).toMatchObject({ assist: 0 });
    expect(w.every(x => -x.assist < lests[0])).toBe(true);
  });
});

describe('enregistrement et réglages', () => {
  it('le test ne change pas la charge de travail ; un essai manqué ne compte pas', () => {
    const q = quest('bench_press', 80, 10);
    const r = applyStrengthSession(q, { date: today, setDetails: [1, 1, 0], loads: [90, 95, 97.5], rpe: 9, calories: 20, method: 'max_test', kinds: ['max', 'max', 'max'] });
    expect(r.quest.currentValue).toBe(80);
    expect(r.entry.value).toBe(95);
    expect(r.entry.method).toBe('max_test');
  });
  it('« Test de max » se fait seul : il remplace les autres façons de travailler du jour', () => {
    expect(setDayStyle({}, today, ['iso', 'max'], today)).toEqual({ [today]: 'max' });
    expect(toggleDayStyle({ dayStyles: { [today]: 'iso' } }, today, 'max', today)).toEqual({ [today]: 'max' });
    expect(toggleDayStyle({ dayStyles: { [today]: 'max' } }, today, 'iso', today)).toEqual({ [today]: 'iso' });
  });
});

describe('4.51.3 : charges du test et séance personnalisée', () => {
  it('développé couché : 3 × 8 à 40 kg aujourd’hui après des séances plus légères → 5 reps vers 43 kg, pas 32,5', () => {
    const q = quest('bench_press', 30, 10); // séances anciennes à 30 kg
    const fresh = { id: 'hnow', date: today, value: 40, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 8 };
    const b = mk('beginner', 6);
    const st = { ...b, coach: { ...b.coach, dayStyles: { [addDaysISO(today, 4)]: 'max' } }, quests: [{ ...q, currentValue: 40, history: [...q.history, fresh] }] };
    const s = coachBuildPlanned(st, { iso: addDaysISO(today, 4), templateIdx: 0 }, { iso: addDaysISO(today, 4), legsOk: true });
    const e = s.exercises[0];
    expect(e.maxMode).toBe('5rm');
    const loads = e.plan.map(p => p.load);
    expect(loads[1]).toBeGreaterThanOrEqual(42.5); // 40 × (1 + 8/30) / (1 + 5/30) ≈ 43,4
    expect(loads[1]).toBeLessThanOrEqual(45);
    expect(loads).toHaveLength(3);
  });
  it('séance personnalisée un jour « Test de max » : les exercices choisis restent des tests', () => {
    const st = mk('advanced');
    const ids = st.quests.map(q => q.id);
    const s = coachBuildCustomSession(st, ids, today, {});
    expect(s.maxTest).toBeTruthy();
    expect(s.exercises.every(e => e.method === 'max_test')).toBe(true);
    const iso = { ...st, coach: { ...st.coach, dayStyles: { [today]: 'iso' } } };
    const s2 = coachBuildCustomSession(iso, ids, today, {});
    expect(s2.exercises.some(e => e.method === 'iso_pause')).toBe(true);
  });
});

describe('4.53.2 : charge ou aide du test choisies à la main', () => {
  it('tractions à 20 kg d’aide → sans aide ; lest ; charge du développé couché ; oublié après le test', () => {
    const pu = { ...quest('pullups', 0, 10), currentAssistanceKg: 20 };
    const base = mk('advanced');
    const run = q => buildMaxTest({ ...base, quests: [q] }, [computeExerciseTarget(q, { today })], today).exercises[0];
    expect(run(pu).assist).toBeGreaterThan(0);
    expect(run({ ...pu, maxTestAssist: 0 }).assist).toBe(0);
    const lest = run({ ...pu, maxTestAssist: -10 });
    expect(lest.maxMode).toBe('lest');
    expect(-lest.plan[1].assist).toBe(10);
    const b = run({ ...quest('bench_press', 80, 10), maxTestLoad: 100 });
    expect(b.load).toBe(100);
    expect(b.plan[1].load).toBe(100);
    const r = applyStrengthSession({ ...pu, maxTestAssist: 0 }, { date: today, setDetails: [9], rpe: 9, calories: 10, method: 'max_test' });
    expect(r.quest.maxTestAssist).toBeUndefined();
  });
});

describe('4.53.3 : jambes au test de max', () => {
  it('veille de volley : pas de jambes, sauf si la personne choisit « Bas du corps »', () => {
    const thu = '2026-11-26';
    const st0 = mk('advanced', 20, { sport: 'volley', volleyDays: [5], dayStyles: { [thu]: 'max' } });
    const di = { iso: thu, legsOk: false, legsWhy: 'volley demain' };
    const s0 = coachBuildPlanned(st0, { iso: thu, templateIdx: 0 }, di);
    expect(s0.exercises.map(e => e.catalogId)).not.toContain('squat');
    expect(s0.notes.join(' ')).toMatch(/Bas du corps/);
    const st1 = { ...st0, coach: { ...st0.coach, dayTypes: { [thu]: 'LEGS' } } };
    const s1 = coachBuildPlanned(st1, { iso: thu, templateIdx: 0 }, di);
    expect(s1.exercises.map(e => e.catalogId)).toContain('squat');
    expect(s1.notes.join(' ')).toMatch(/tu as choisi de les tester/);
  });
});

describe('4.57 : 1RM, 3RM ou 5RM au choix', () => {
  it('développé couché : 3RM choisi → essais de 3 reps, charge entre le 1RM et le 5RM ; 1RM choisi par un débutant → fait, avec avertissement', () => {
    const b = quest('bench_press', 80, 10);
    const run = (q, st) => buildMaxTest({ ...st, quests: [q] }, [computeExerciseTarget(q, { today })], today);
    const adv = mk('advanced');
    const one = run(b, adv).exercises[0];
    const three = run({ ...b, maxTestReps: 3 }, adv).exercises[0];
    const five = run({ ...b, maxTestReps: 5 }, adv).exercises[0];
    expect(one.maxMode).toBe('1rm');
    expect(three.maxMode).toBe('3rm');
    expect(three.plan.every(p => p.reps === 3)).toBe(true);
    expect(three.plan[1].load).toBeLessThan(one.plan[1].load);
    expect(three.plan[1].load).toBeGreaterThan(five.plan[1].load);
    expect(five.maxMode).toBe('5rm');
    expect(maxTestWarmup(three).length).toBeGreaterThan(1);
    const beg = mk('beginner', 6);
    const forced = run({ ...quest('bench_press', 80, 6), maxTestReps: 1 }, beg);
    expect(forced.exercises[0].maxMode).toBe('1rm');
    expect(forced.notes.join(' ')).toMatch(/c’est ton choix/);
    expect(run(quest('bench_press', 80, 6), beg).exercises[0].maxMode).toBe('5rm');
  });
});
