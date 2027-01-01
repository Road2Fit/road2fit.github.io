// 5.8 (Gabin : « on utilise l'analyse du coach IA au début, et après il n'y a plus besoin »)
import { afterEach, describe, expect, it } from 'vitest';
import { setMuscleMode } from '../data/muscles';
import { addDaysISO } from '../lib/dates';
import { addLessons, dropLesson, lessonText, liveLessons, logReview, needsReview, renewLessons, switchLessons } from './lessons';
import { coachDayInfo } from './planning';
import { activeProfile } from './profiles';
import { saveReview, teach } from './review';
import { computeExerciseTarget } from './targets';
import { coachBuildCustomSession, coachBuildPlanned, keepSession } from './sessions';

const DAY = '2027-01-03'; const NEXT = '2027-01-06'; const NOW = '2027-01-02';
const h = (id, date, value, reps, rpe = 8) => ({ id, date, value, sets: reps.length, reps: reps[0], setDetails: reps, rpe });
const q = (id, name, category, catalogId, history) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 20, currentValue: history.length ? history[history.length - 1].value : 20, goalValue: 200, goalSets: 3, goalReps: 10, history });
const state = (coach = {}) => ({
  userWeightKg: 80, weightHistory: [],
  quests: [
    q('sq', 'Squat Barre', 'Jambes', 'squat', [h('a', '2026-12-31', 60, [9, 9, 9])]),
    q('rdl', 'Soulevé de Terre Roumain', 'Jambes', 'fp_rdl', [h('b', '2026-12-29', 40, [10, 10, 10])]),
    q('lc', 'Leg Curl Assis', 'Jambes', 'fp_leg_curl_seat', [h('c', '2026-12-31', 55, [10, 10, 10])]),
    q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press', [h('d', '2026-12-29', 45, [10, 10, 10])]),
    q('pu', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown', [h('e', '2026-12-29', 50, [10, 10, 10])]),
  ],
  coach: { sessionsPerWeek: 3, sessionMinutes: 75, volleyDays: [], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: {}, evenReps: true, workProfile: 'hypertrophie', dayTypes: { [DAY]: 'FB', [NEXT]: 'FB' }, ...coach },
});
const plan = (st, iso = DAY, o = {}) => coachBuildPlanned(st, { iso, templateIdx: 0 }, coachDayInfo(iso, st.coach), o);
const get = (s, id) => s.exercises.find(e => e.questId === id);
const view = s => s.exercises.map(e => [e.questId, e.sets, e.targetReps, e.load, e.restSec, e.method]);
/** L'IA a corrigé la séance de DAY : ce qui est gardé. */
const reviewedBy = (st, changes) => {
  const s = plan(st);
  const c = saveReview(st.coach, DAY, { sig: s.review.sig, changes }, NOW);
  return { ...st, coach: addLessons(c, teach(st, s, changes, { iso: DAY, today: NOW }), NOW) };
};
const done = (st, id, e) => ({ ...st, quests: st.quests.map(x => (x.id === id ? { ...x, history: [...x.history, h(`n${x.history.length}`, e.date, e.load, e.reps, e.rpe || 8)] } : x)) });
afterEach(() => setMuscleMode('simple'));

describe('l’appli retient les corrections du coach IA', () => {
  it('répétitions : rien de changé le jour même, appliqué seul la fois d’après, charge suivant les séances', () => {
    setMuscleMode('optimized');
    const st0 = state();
    const st = reviewedBy(st0, [{ type: 'set', questId: 'pu', reps: 6, load: 55, why: 'Plus lourd.', n: 1 }]);
    expect(st.coach.lessons).toMatchObject([{ kind: 'reps', questId: 'pu', reps: 6 }]);
    expect(JSON.stringify(st.coach.lessons)).not.toContain('55'); // jamais une charge retenue
    expect(get(plan(st), 'pu').targetReps[0]).toBe(6);
    const after = done(st, 'pu', { date: DAY, load: 55, reps: [6, 6, 6] });
    const e = get(plan(after, NEXT), 'pu');
    expect(Math.max(...e.targetReps)).toBeLessThanOrEqual(7);
    expect(e.load).toBe(55);
    expect(get(plan(done(st0, 'pu', { date: DAY, load: 55, reps: [6, 6, 6] }), NEXT), 'pu').targetReps[0]).toBeGreaterThanOrEqual(8); // sans la règle
  });
  it('huit séances de suite : la charge progresse sans jamais s’emballer', () => {
    setMuscleMode('optimized');
    let st = reviewedBy(state(), [{ type: 'set', questId: 'pu', reps: 6, load: 55, why: 'x', n: 1 }]);
    let d = DAY; let last = 50;
    for (let i = 0; i < 8; i++) {
      const e = get(plan({ ...st, coach: { ...st.coach, dayTypes: { [d]: 'FB' } } }, d), 'pu');
      expect(e.load).toBeLessThanOrEqual(last * 1.1 + 0.01);
      last = e.load;
      st = done(st, 'pu', { date: d, load: e.load, reps: e.targetReps });
      d = addDaysISO(d, 4);
    }
    expect(last).toBeLessThan(70);
  });
  it('« 2 séries suffisent » : seulement si le muscle a déjà autant travaillé dans la semaine', () => {
    setMuscleMode('optimized');
    const st = reviewedBy(state(), [{ type: 'set', questId: 'rdl', sets: 2, why: 'Déjà assez.', n: 1 }]);
    const [l] = st.coach.lessons;
    expect(l).toMatchObject({ kind: 'sets', dir: -1, sets: 2, before: 6 });
    expect(get(plan(st, NEXT), 'rdl').sets).toBeGreaterThan(2); // le 6 : 3 séries seulement dans les 6 jours d'avant
    const busy = done(done(st, 'lc', { date: '2027-01-04', load: 55, reps: [10, 10, 10] }), 'lc', { date: '2027-01-02', load: 55, reps: [10, 10, 10] });
    const s = plan(busy, NEXT);
    expect(s.exercises.filter(e => e.questId === 'rdl').every(e => e.sets === 2)).toBe(true);
    // muscle au repos depuis une semaine, séance allégée ou semaine de compétition : cas du jour, rien n'est retenu
    const rest = { ...state(), quests: state().quests.map(x => ({ ...x, history: x.history.map(y => ({ ...y, date: '2026-12-23' })) })) };
    expect(teach(rest, plan(rest), [{ type: 'set', questId: 'rdl', sets: 1, why: 'x' }], { iso: DAY, today: NOW })).toEqual([]);
    const sets = [{ type: 'set', questId: 'rdl', sets: 2, why: 'x' }];
    expect(teach(state(), { ...plan(state()), light: true }, sets, { iso: DAY, today: NOW })).toEqual([]);
    expect(teach(state(), plan(state()), sets, { iso: DAY, today: NOW, matchWeek: true })).toEqual([]);
  });
  it('objectifs changés, règle annulée, effacée ou trop vieille : plus appliquée', () => {
    setMuscleMode('optimized');
    const st = reviewedBy(state(), [{ type: 'set', questId: 'pu', reps: 6, load: 55, why: 'x', n: 1 }]);
    const reps = s => get(s, 'pu').targetReps[0];
    expect(reps(plan(st, NEXT))).toBe(6);
    expect(reps(plan({ ...st, coach: switchLessons(st.coach, DAY, true) }, NEXT))).toBeGreaterThan(6);
    expect(reps(plan({ ...st, coach: switchLessons(switchLessons(st.coach, DAY, true), DAY, false) }, NEXT))).toBe(6);
    expect(reps(plan({ ...st, coach: dropLesson(st.coach, st.coach.lessons[0].id) }, NEXT))).toBeGreaterThan(6);
    expect(reps(plan({ ...st, coach: { ...st.coach, goals: [{ kind: 'muscle', arena: 'Dos', text: 'x' }] } }, NEXT))).toBeGreaterThan(6);
    expect(reps(plan({ ...st, coach: { ...st.coach, lessons: st.coach.lessons.map(l => ({ ...l, at: '2026-08-01' })) } }, NEXT))).toBeGreaterThan(6);
  });
  it('douleur, semaine allégée, compétition : la règle n’alourdit jamais ; les séries restent celles du profil', () => {
    setMuscleMode('optimized');
    const rules = [{ type: 'set', questId: 'sq', reps: 4, why: 'x' }, { type: 'set', questId: 'bp', reps: 4, why: 'x' }];
    const plain = state(); const st = reviewedBy(plain, rules);
    const load = (x, id, o) => (get(plan(x, NEXT, o), id) || {}).load;
    expect(load(st, 'sq')).toBeGreaterThan(load(plain, 'sq')); // en temps normal, elle sert
    for (const o of [{ deload: true }, { tired: true }]) for (const id of ['sq', 'bp']) expect(load(st, id, o)).toBe(load(plain, id, o));
    expect(load(st, 'sq', { matchWeek: true })).toBe(load(plain, 'sq', { matchWeek: true }));
    const pains = [{ zone: 'knee', side: 'left', since: NOW }, { zone: 'shoulder', side: 'left', since: NOW }];
    const hurt = x => ({ ...x, coach: { ...x.coach, pains } });
    for (const id of ['sq', 'bp']) expect(load(hurt(st), id)).toBe(load(hurt(plain), id));
    const auto = { ...plain, quests: plain.quests.map(x => ({ ...x, goalSets: 2 })), coach: { ...plain.coach, workProfile: 'auto' } };
    const b = s => get(s, 'bp').sets;
    expect(b(plan(reviewedBy(auto, [{ type: 'set', questId: 'bp', reps: 8, why: 'x' }]), NEXT))).toBe(b(plan(auto, NEXT)));
  });
  it('isolation : jamais sous 8 répétitions', () => {
    const st0 = state(); st0.quests.push(q('lat', 'Élévations Latérales Haltères', 'Épaules & Bras', 'lateral_raise', [h('z', '2026-12-29', 5, [13, 13, 13])]));
    const e = computeExerciseTarget(st0.quests[5], { profile: 'hypertrophie', learned: { lat: 5 }, today: NEXT });
    expect(Math.min(...e.targetReps)).toBeGreaterThanOrEqual(8);
  });
  it('règle contraire : la relecture du jour reste valable, la nouvelle prend la suite', () => {
    setMuscleMode('optimized');
    const mk = (kind, x, day) => ({ kind, type: 'FB', day, at: day, frame: '', why: 'x', before: 3, ...x });
    let c = addLessons({}, [mk('swap', { questId: 'A', newQuestId: 'B' }, '2026-12-20')], '2026-12-20');
    c = addLessons(c, [mk('swap', { questId: 'B', newQuestId: 'A' }, DAY)], NOW);
    expect(c.lessons.map(l => l.until || '')).toEqual([DAY, '']);
    expect(liveLessons(c)).toHaveLength(1);
    expect(new Set(c.lessons.map(l => l.id)).size).toBe(2);
  });
  it('une relecture qui approuve prolonge les règles', () => {
    const st = reviewedBy(state(), [{ type: 'set', questId: 'pu', reps: 6, why: 'x' }]);
    const r = renewLessons(st.coach, plan(st), activeProfile(st, DAY).id, '2027-02-20').lessons[0];
    expect(r).toMatchObject({ at: '2027-02-20', day: DAY, id: st.coach.lessons[0].id });
  });
  it('un réglage de la personne passe toujours devant', () => {
    const st = reviewedBy(state(), [{ type: 'set', questId: 'pu', reps: 6, sets: 3, load: 55, why: 'x', n: 1 }]);
    st.quests.find(x => x.id === 'pu').coachOverride = { entries: 1, load: 40, reps: [12, 12] };
    expect(get(plan(st, NEXT), 'pu')).toMatchObject({ load: 40, targetReps: [12, 12] });
  });
  it('« Modifier les exercices » : même séance avec les règles ; règle apprise ensuite = séance gardée inchangée', () => {
    setMuscleMode('optimized');
    const st0 = state();
    const st = reviewedBy(st0, [{ type: 'set', questId: 'pu', reps: 6, sets: 3, load: 55, why: 'x', n: 1 }, { type: 'set', questId: 'bp', sets: 3, why: 'y', n: 1 }]);
    const s = plan(st, NEXT);
    const open = (x, kept) => coachBuildCustomSession(x, s.exercises.map(e => e.questId), NEXT, kept);
    expect(view(open(st, keepSession(st, s)))).toEqual(view(s));
    const s0 = plan(st0, NEXT);
    const k0 = keepSession(st0, s0);
    const ids = s0.exercises.map(e => e.questId);
    expect(view(coachBuildCustomSession(st, ids, NEXT, k0))).toEqual(view(coachBuildCustomSession(st0, ids, NEXT, k0)));
  });
  it('une seule règle par sujet ; texte clair', () => {
    const st = reviewedBy(state(), [{ type: 'set', questId: 'pu', reps: 6, why: 'x' }, { type: 'set', questId: 'pu', reps: 5, why: 'y' }]);
    expect(st.coach.lessons).toHaveLength(1);
    expect(lessonText(st.coach.lessons[0], st.quests)).toBe('Tirage Vertical Poulie Haute : autour de 5 répétitions');
  });
});

describe('quand rappeler l’IA', () => {
  const st = state(); const s = plan(st); const p = activeProfile(st, DAY).id;
  it('nouvelle : oui ; approuvée : non ; corrigée : encore, 2 fois au plus ; 6 semaines après : un seul contrôle', () => {
    expect(needsReview(st.coach, s, p, NOW)).toBe(true);
    const ok = logReview(st.coach, s, p, true, NOW);
    expect(needsReview(ok, s, p, NOW)).toBe(false);
    expect(needsReview(ok, s, p, addDaysISO(NOW, 43))).toBe(true);
    let c = st.coach;
    for (let i = 0; i < 2; i++) { expect(needsReview(c, s, p, NOW)).toBe(true); c = logReview(c, s, p, false, NOW); }
    expect(needsReview(c, s, p, NOW)).toBe(false);
    const later = addDaysISO(NOW, 43);
    expect(needsReview(c, s, p, later)).toBe(true);
    expect(needsReview(logReview(c, s, p, false, later), s, p, later)).toBe(false);
  });
  it('objectif, profil, douleur ou 2 exercices nouveaux : oui ; 1 seul : non ; séance allégée : jamais', () => {
    const ok = logReview(st.coach, s, p, true, NOW);
    expect(needsReview({ ...ok, goals: [{ kind: 'muscle', arena: 'Dos', text: 'x' }] }, s, p, NOW)).toBe(true);
    expect(needsReview(ok, s, 'puissance', NOW)).toBe(true);
    expect(needsReview({ ...ok, pains: [{ zone: 'knee', side: 'left', since: NOW }] }, s, p, NOW)).toBe(true);
    const plus = n => ({ ...s, exercises: [...s.exercises, ...Array.from({ length: n }, (_, i) => ({ questId: `x${i}` }))] });
    expect(needsReview(ok, plus(1), p, NOW)).toBe(false);
    expect(needsReview(ok, plus(2), p, NOW)).toBe(true);
    expect(needsReview(st.coach, { ...s, light: true }, p, NOW)).toBe(false);
  });
});
