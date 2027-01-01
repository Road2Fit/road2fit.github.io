// 5.7 (Gabin) : le coach relit sa séance, la corrige et s'en souvient. Cas réel : squat 2 × 10 à 60 kg avec un objectif de 120 kg.
import { afterEach, describe, expect, it } from 'vitest';
import { setMuscleMode } from '../data/muscles';
import { normalizeReview, reviewFacts } from '../ai/review';
import { coachDayInfo } from './planning';
import { coachRateSession } from './rating';
import { applyChanges, countTry, judgeReview, learn, reviewSig, saveReview, selfReview } from './review';
import { coachBuildCustomSession, coachBuildPlanned, keepSession } from './sessions';

const DAY = '2027-01-03';
const h = (id, date, value, reps, rpe = 9) => ({ id, date, value, sets: reps.length, reps: reps[0], setDetails: reps, rpe });
const q = (id, name, category, catalogId, history, more = {}) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 20, currentValue: (history[history.length - 1] || {}).value || 20, goalValue: 200, goalSets: 3, goalReps: 10, history, ...more });
const state = (coach = {}) => ({
  userWeightKg: 80, weightHistory: [], maxRecords: { sq: { kg: 100, date: '2026-11-26' } },
  quests: [
    q('sq', 'Squat Barre', 'Jambes', 'squat', [h('a', '2026-12-28', 60, [8, 8, 8], 8), h('b', '2026-12-31', 60, [9, 9, 9])]),
    q('rdl', 'Soulevé de Terre Roumain', 'Jambes', 'fp_rdl', [h('c', '2026-12-28', 40, [10, 10, 10])]),
    q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press', [h('d', '2026-12-28', 45, [11, 11, 11])]),
    q('ext', 'Leg Extension', 'Jambes', 'fp_leg_ext', [h('e', '2026-12-31', 60, [20, 15, 15], 8)]),
    q('pu', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown', [h('f', '2026-12-28', 50, [10, 10, 10])]),
  ],
  coach: { sessionsPerWeek: 3, sessionMinutes: 90, volleyDays: [], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: {}, cycleWeeks: 4, cycleStart: '2026-12-14', cycleProfiles: ['hypertrophie'], evenReps: true,
    goals: [{ kind: 'strength', text: 'Squat 120', target: 120, questId: 'sq' }], dayTypes: { [DAY]: 'FB' }, ...coach },
});
const plan = (st, o = {}) => coachBuildPlanned(st, { iso: DAY, templateIdx: 0 }, coachDayInfo(DAY, st.coach), o);
const get = (s, id) => s.exercises.find(e => e.questId === id);
const ctx = (st, s) => ({ iso: DAY, allowed: new Set(st.quests.map(x => x.id)) });
afterEach(() => setMuscleMode('simple'));

describe('objectif de force', () => {
  it('squat lourd malgré le cycle hypertrophie ; les autres exercices gardent leur cycle', () => {
    setMuscleMode('optimized');
    const s = plan(state());
    expect(get(s, 'sq').load).toBe(65);
    expect(get(s, 'sq').sets).toBeGreaterThanOrEqual(3);
    expect(new Set(get(s, 'sq').targetReps)).toEqual(new Set([5]));
    expect(Math.min(...get(s, 'bp').targetReps)).toBeGreaterThanOrEqual(8);
    expect(Math.min(...get(plan(state({ goals: [] })), 'sq').targetReps)).toBeGreaterThanOrEqual(8);
  });
  it('semaine allégée : pas plus lourd ; réglage de la personne gardé', () => {
    expect(get(plan(state(), { deload: true }), 'sq').load).toBeLessThanOrEqual(60);
    const st = state();
    st.quests[0].coachOverride = { entries: 2, load: 60, reps: [10, 10] };
    const s = plan(st);
    expect(get(s, 'sq')).toMatchObject({ load: 60, targetReps: [10, 10] });
    expect(selfReview(st, s).changes).toEqual([]);
    expect(selfReview(st, s).points.some(p => /Squat/.test(p.text) && /ton réglage/.test(p.fix))).toBe(true);
  });
  it('séance personnalisée gardée d’avant la correction : le squat redevient faisable (jamais 10 reps à la charge lourde)', () => {
    const st = state();
    const c = coachBuildCustomSession(st, ['sq', 'rdl', 'bp'], DAY, { sets: { sq: 2, rdl: 2, bp: 3 }, base: { sq: { m: 'straight', reps: [10, 10] }, rdl: { m: 'straight', reps: [11, 11] } } });
    expect(get(c, 'sq')).toMatchObject({ sets: 3, load: 65, targetReps: [5, 5, 5] });
    expect(get(c, 'rdl').targetReps).toEqual([11, 11]);
  });
});

describe('critique', () => {
  // la séance que Gabin a fait analyser : squat 2 × 10 à 60 kg, soulevé de terre roumain 2 × 11
  const light = st => coachLike(st, [['sq', 2, 10, 60], ['rdl', 2, 11, 40], ['bp', 4, 11, 45], ['pu', 4, 10, 50]]);
  const coachLike = (st, list) => {
    const s = coachBuildCustomSession(st, list.map(x => x[0]), DAY, {});
    return { ...s, exercises: list.map(([id, sets, reps, load]) => ({ ...get(s, id), sets, targetReps: Array(sets).fill(reps), load, method: 'straight', plan: null, baseSets: undefined, baseReps: undefined })) };
  };
  it('retrouve les conclusions de l’analyse : squat trop léger, 2 séries suffisantes, rowing absent', () => {
    setMuscleMode('optimized');
    const st = state();
    st.quests.push(q('lc', 'Leg Curl Assis', 'Jambes', 'fp_leg_curl_seat', [h('g', '2026-12-31', 55, [22, 11, 15, 20])]));
    const s = light(st);
    const r = selfReview(st, s);
    expect(r.changes).toMatchObject([{ type: 'set', questId: 'sq', sets: 3, reps: 5, load: 65 }]);
    expect(r.points.some(p => p.level === 'ok' && /suffisent/.test(p.text))).toBe(true);
    expect(r.ideas[0].name).toMatch(/rowing|tirage/i);
    const fixed = applyChanges(st, s, r.changes, ctx(st, s));
    expect(get(fixed.session, 'sq')).toMatchObject({ sets: 3, load: 65, targetReps: [5, 5, 5] });
    expect(coachRateSession(st, s, DAY).score).toBeLessThan(coachRateSession(st, fixed.session, DAY).score);
  });
  it('les séances du coach n’ont plus rien à corriger (règle 5.3.1)', () => {
    for (const mode of ['simple', 'optimized']) for (const type of ['FB', 'LEGS', 'UPPER']) {
      setMuscleMode(mode);
      const st = state({ dayTypes: { [DAY]: type } });
      expect(selfReview(st, plan(st)).changes).toEqual([]);
    }
  });
});

describe('corrections du coach IA : garde-fous', () => {
  const run = (st, changes) => { const s = plan(st); return { s, ...applyChanges(st, s, changes, ctx(st, s)) }; };
  it('jamais plus de 10 % au-dessus du déjà fait, jamais au-delà du max connu', () => {
    const r = run(state(), [{ type: 'set', questId: 'bp', load: 200, reps: 8, why: 'x' }]);
    expect(get(r.session, 'bp').load).toBeLessThanOrEqual(50);
  });
  it('réglage de la personne, exercice d’un objectif, exercice inconnu, correction périmée : refusés', () => {
    const st = state();
    st.quests[2].coachOverride = { entries: 1, sets: 4 };
    const r = run(st, [{ type: 'set', questId: 'bp', sets: 2, why: 'x' }, { type: 'drop', questId: 'sq', why: 'x' }, { type: 'add', newQuestId: 'zzz', why: 'x' }, { type: 'set', questId: 'rdl', sets: 4, why: 'x', n: 9 }]);
    expect(r.applied).toEqual([]);
    expect(r.session).toBe(r.s);
  });
  it('jamais plus lourd que prévu : longue pause, douleur, compétition, hausse déjà faite par l’appli', () => {
    const ask = [{ type: 'set', questId: 'sq', load: 200, reps: 5, why: 'x' }];
    const sq = (st, o = {}) => { const s = plan(st); return [get(s, 'sq').load, get(applyChanges(st, s, ask, { ...ctx(st, s), ...o }).session, 'sq').load]; };
    const old = state();
    old.quests[0].history = [h('a', '2026-09-28', 80, [8, 8, 8], 8)];
    const pain = state({ pains: [{ zone: 'knee', side: 'left', since: '2026-12-20' }] });
    for (const [a, b] of [sq(old), sq(state(), { matchWeek: true }), sq(state())]) expect(b).toBeLessThanOrEqual(a);
    if (get(plan(pain), 'sq')) { const [a, b] = sq(pain); expect(b).toBeLessThanOrEqual(a); }
  });
  it('corrections absurdes bornées', () => {
    const r = run(state(), [{ type: 'set', questId: 'bp', load: 10, reps: 30, why: 'x' }]);
    const e = get(r.session, 'bp');
    expect(e.load).toBeGreaterThanOrEqual(35);
    expect(Math.max(...e.targetReps)).toBeLessThanOrEqual(18);
  });
  it('correction refusée ou réduite : ni verdict, ni conclusion retenue', () => {
    const st = state(); const s = plan(st);
    const rev = ch => judgeReview(st, s, { verdict: 'J’ai tout monté', points: ['p'], changes: ch, ideas: [], learn: ['l'], forget: [] }, ctx(st, s));
    expect(rev([{ type: 'set', questId: 'bp', load: 200, why: 'x' }])).toMatchObject({ verdict: '', learn: [], blocked: 1 });
    expect(rev([{ type: 'drop', questId: 'sq', why: 'x' }])).toMatchObject({ verdict: '', changes: [], learn: [], blocked: 1 });
    expect(rev([{ type: 'set', questId: 'pu', sets: 3, why: 'x' }])).toMatchObject({ verdict: 'J’ai tout monté', learn: ['l'] });
  });
  it('« j’ajoute un rowing » sans l’ajouter : phrase retirée, le reste gardé', () => {
    const st = state(); const s = plan(st);
    const j = (verdict, changes = []) => judgeReview(st, s, { verdict, points: [], changes, ideas: [], learn: ['Ajout d’un tirage le 3 janvier.', 'Squat : max autour de 76 kg.'], forget: [] }, ctx(st, s));
    expect(j("Bonne séance. J'ajoute seulement un rowing.")).toMatchObject({ verdict: 'Bonne séance.', learn: ['Squat : max autour de 76 kg.'] });
    expect(j('Bonne séance. Je n’ai rien changé. Pense à ajouter un rowing.').verdict).toBe('Bonne séance. Je n’ai rien changé. Pense à ajouter un rowing.');
    expect(j('Je passe à 3 séries.', [{ type: 'set', questId: 'pu', sets: 3, why: 'x' }]).verdict).toBe('Je passe à 3 séries.');
  });
  it('séance gardée puis fatigue, exercice refait ou charge réglée : la correction ne laisse rien de périmé', () => {
    const st = state();
    const base = { pu: { m: 'straight', reps: [15, 15, 15, 15], rv: 'x', n: 1, load: 52.5 } };
    const make = (x, o = {}) => get(coachBuildCustomSession(x, ['sq', 'bp', 'pu'], DAY, { base, ...o }), 'pu');
    expect(make(st).load).toBe(52.5);
    expect(make(st, { deload: true }).load).toBeLessThan(50);
    const again = state();
    again.quests.find(x => x.id === 'pu').history.push(h('z', '2027-01-02', 55, [9, 9, 9]));
    expect(Math.max(...make(again).targetReps)).toBeLessThan(15);
    const hand = state();
    hand.quests.find(x => x.id === 'pu').coachOverride = { entries: 1, load: 60 };
    expect(make(hand).load).toBe(60);
    expect(Math.max(...make(hand).targetReps)).toBeLessThan(15);
  });
  it('les essais se comptent avant la demande', () => {
    const c = countTry({ reviews: { [DAY]: { sig: 's', tries: 1 } } }, DAY, 1);
    expect(c.reviews[DAY]).toEqual({ sig: 's', tries: 2 });
    expect(saveReview(c, DAY, { sig: 't' }, '2027-01-01').reviews[DAY]).toEqual({ sig: 't', tries: 2 });
    expect(countTry({}, DAY, -1).reviews[DAY].tries).toBe(0);
  });
  it('réponse de l’IA nettoyée', () => {
    const st = state({ insights: [{ id: 'i1', text: 'vieux', at: '2026-12-01' }] });
    const s = plan(st);
    const n = normalizeReview(st, s, { verdict: 'v', points: ['p', 3], changes: [{ type: 'set', questId: 'rdl', sets: 99, reps: 0, load: -4, why: 'x' }, { type: 'set', questId: 'rdl', newQuestId: '', sets: 3, reps: 0, load: 0, why: 'ok' }, { type: 'drop', questId: 'nope', why: 'x' }, null], ideas: [{ catalogId: 'faux', why: 'x' }, { catalogId: 'barbell_row', why: 'tirage' }], learn: ['  a  '], forget: ['i1', 'autre'] });
    expect(n.changes).toEqual([{ type: 'set', questId: 'rdl', sets: 3, why: 'ok', n: 1 }]);
    expect(n.ideas.map(i => i.catalogId)).toEqual(['barbell_row']);
    expect(n.forget).toEqual(['i1']);
    expect(normalizeReview(st, s, null).changes).toEqual([]);
  });
  it('enregistrée, appliquée à la séance, gardée par « Modifier les exercices », annulable, oubliée si la séance change', () => {
    const st = state();
    const s0 = plan(st);
    const review = { sig: s0.review.sig, changes: [{ type: 'set', questId: 'pu', reps: 8, load: 52.5, why: 'plus lourd', n: 1 }] };
    const withR = r => ({ ...st, coach: saveReview(st.coach, DAY, r, '2027-01-01') });
    const s1 = plan(withR(review));
    expect(get(s1, 'pu')).toMatchObject({ load: 52.5, change: 'review' });
    expect(s1.review.ai).toHaveLength(1);
    expect(s1.review.sig).toBe(s0.review.sig);
    const k = keepSession(withR(review), s1);
    const c = coachBuildCustomSession(withR(review), s1.exercises.map(e => e.questId), DAY, k);
    const view = s => s.exercises.map(e => [e.questId, e.sets, e.targetReps, e.load, e.restSec, e.method, e.reason]);
    expect(view(c)).toEqual(view(s1));
    expect(get(plan(withR({ ...review, off: true })), 'pu').load).toBe(get(s0, 'pu').load);
    expect(get(plan(withR({ ...review, sig: 'autre' })), 'pu').load).toBe(get(s0, 'pu').load);
    expect(reviewSig({ ...st, coach: { ...st.coach, goals: [] } }, s0)).not.toBe(s0.review.sig);
  });
  it('mémoire : pas de doublon, 12 au plus, oubli possible', () => {
    let c = learn({}, ['Squat : lourd.', 'squat lourd'], [], DAY);
    c = learn(c, ['Squat lourd'], [], DAY);
    expect(c.insights.filter(i => /squat/i.test(i.text)).length).toBeLessThanOrEqual(2);
    for (let i = 0; i < 20; i++) c = learn(c, [`note ${i}`], [], DAY);
    expect(c.insights).toHaveLength(12);
    expect(learn(c, [], [c.insights[0].id], DAY).insights).toHaveLength(11);
  });
  it('les faits envoyés disent tout ce qu’il faut pour raisonner', () => {
    setMuscleMode('optimized');
    const st = state();
    const t = reviewFacts(st, plan(st));
    expect(t).toMatch(/record saisi le 2026-11-26 100 kg/);
    expect(t).toMatch(/Quadriceps 9 \+ /);
  });
});
