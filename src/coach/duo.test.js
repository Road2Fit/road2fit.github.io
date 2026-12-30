// 4.51 : séance à deux (demande de Gabin) : un plan commun, les charges de chacun.
import { describe, it, expect } from 'vitest';
import { EXERCISE_CATALOG } from '../data/catalog';
import { makeQuestFromCatalog } from '../lib/questFactory';
import { INITIAL_STATE } from '../data/initialState';
import { addDaysISO } from '../lib/dates';
import { buildDuoPart, cleanDuoPlan, duoDiff, duoPainful, duoPlanFrom, planDuo, sameDuo, duoMinutes, duoMissing, duoRest, duoSession, mergeDuoPlan, syncDuos } from './duo';
import { coachBuildCustomSession, coachBuildPlanned, keepSession } from './sessions';
import { computeExerciseTarget } from './targets';
import { profileOpts } from './profiles';

const today = '2026-11-22';
const byId = id => EXERCISE_CATALOG.find(c => c.id === id);
function quest(id, kg, n = 8) {
  const q = makeQuestFromCatalog(byId(id), { ...INITIAL_STATE, quests: [] }, today).quest;
  const history = Array.from({ length: n }, (_, i) => ({ id: `h${id}${i}`, date: addDaysISO(today, -4 * (n - i)), value: kg, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 8 }));
  return { ...q, currentValue: kg, history };
}
const person = (ids, coach = {}) => ({ ...INITIAL_STATE, userWeightKg: 80, quests: ids.map(([id, kg]) => quest(id, kg)), coach: { ...(INITIAL_STATE.coach || {}), ...coach } });

const A = person([['squat', 100], ['bench_press', 80], ['lat_pulldown', 60], ['dips', 0]], { workProfile: 'puissance' });
const B = person([['squat', 60], ['leg_press', 120], ['bench_press', 45], ['lat_pulldown', 40]], { workProfile: 'hypertrophie' });

describe('séance à deux', () => {
  it('la part envoyée ne contient ni charges ni historique', () => {
    const part = buildDuoPart(A, today);
    expect(part.ex).toEqual(expect.arrayContaining(['squat', 'bench_press', 'lat_pulldown']));
    expect(JSON.stringify(part)).not.toMatch(/history|currentValue|"kg"|userWeight/);
  });
  it('plan commun : les exercices des deux sont là, avec le repos du plus exigeant', () => {
    const plan = mergeDuoPlan(B, buildDuoPart(A, today), 'full', today);
    const ids = plan.ex.map(x => x.c);
    expect(ids).toEqual(expect.arrayContaining(['squat', 'bench_press', 'lat_pulldown']));
    // squat lourd (3-5 reps) pour l'un : 4 min pour les deux
    expect(plan.ex.find(x => x.c === 'squat').rest).toBe(240);
    expect(plan.ex.every(x => x.rest >= 90)).toBe(true);
    expect(duoRest(byId('squat'), 4, 10)).toBe(duoRest(byId('squat'), 10, 4));
  });
  it('un exercice douloureux pour l’un n’est jamais proposé', () => {
    const Ahurt = { ...A, coach: { ...A.coach, pains: [{ zone: 'knee', side: 'left' }] } };
    const plan = mergeDuoPlan(B, buildDuoPart(Ahurt, today), 'lower', today);
    expect((plan ? plan.ex : []).map(x => x.c)).not.toContain('squat');
  });
  it('thème « tirer » : que du tirage', () => {
    const plan = mergeDuoPlan(B, buildDuoPart(A, today), 'pull', today);
    expect(plan.ex.map(x => x.c)).toContain('lat_pulldown');
    expect(plan.ex.map(x => x.c)).not.toContain('bench_press');
  });
  it('chacun sa charge et ses répétitions, mêmes séries et même repos', () => {
    const plan = mergeDuoPlan(B, buildDuoPart(A, today), 'full', today);
    const duo = { plan, with: 'Ami' };
    const fill = P => ({ ...P, quests: [...P.quests, ...duoMissing(P, plan).map(id => makeQuestFromCatalog(byId(id), P, today).quest)] });
    const sa = duoSession(fill(A), duo, today);
    const sb = duoSession(fill(B), duo, today);
    const sqA = sa.exercises.find(e => e.catalogId === 'squat');
    const sqB = sb.exercises.find(e => e.catalogId === 'squat');
    expect(Math.max(...sqA.targetReps)).toBeLessThanOrEqual(5);
    expect(Math.min(...sqB.targetReps)).toBeGreaterThanOrEqual(8);
    expect([sqA.sets, sqA.restSec]).toEqual([sqB.sets, sqB.restSec]);
    expect(sqA.targetReps).toHaveLength(sqA.sets);
    expect(sqA.load).toBeGreaterThan(sqB.load);
    expect(sa.exercises.map(e => e.catalogId)).toEqual(sb.exercises.map(e => e.catalogId));
  });
  it('le jour accepté, la séance prévue devient la séance à deux', () => {
    const plan = mergeDuoPlan(B, buildDuoPart(A, today), 'full', today);
    const st = { ...B, coach: { ...B.coach, duos: { [today]: { id: 'x', with: 'Ami', plan } } } };
    const s = coachBuildPlanned(st, { iso: today, templateIdx: 0 }, { iso: today, legsOk: true });
    expect(s.duo).toBeTruthy();
    expect(s.exercises.every(e => e.duo)).toBe(true);
    expect(s.notes[0]).toMatch(/Séance à deux avec Ami/);
  });
});

describe('séance à deux : règles de Gabin (4.98)', () => {
  const goalOn = (P, id, kind = 'strength', key = 'goals') => ({ ...P, coach: { ...P.coach, [key]: [{ kind, questId: P.quests.find(q => q.catalogId === id).id, target: 10 }] } });
  const many = ids => person(ids.map(id => [id, 20]), { sessionMinutes: 60 });
  const LIST = ['squat', 'bench_press', 'lat_pulldown', 'leg_press', 'fp_rdl', 'fp_ohp', 'fp_leg_curl_seat', 'fp_hip_thrust_machine', 'fp_face_pull', 'dips', 'pullups', 'fp_calf_seated', 'fp_leg_extension', 'fp_triceps_rope'].filter(byId);
  it('les objectifs des DEUX sont dans la séance, en premier, même s’ils sont seuls à faire l’exercice', () => {
    const a = goalOn(person([['bench_press', 80], ['lat_pulldown', 60], ['fp_hip_thrust_machine', 60]]), 'fp_hip_thrust_machine');
    const b = goalOn(person([['bench_press', 45], ['lat_pulldown', 40], ['leg_press', 100]]), 'leg_press');
    const plan = mergeDuoPlan(b, buildDuoPart(a, today, 45), 'full', today);
    expect(plan.ex.slice(0, 2).map(x => x.c).sort()).toEqual(['fp_hip_thrust_machine', 'leg_press']);
    expect(plan.ex.slice(0, 2).every(x => x.g === 1)).toBe(true);
    const s = duoSession(b, { plan, with: 'Ami' }, today);
    expect(s.exercises.find(e => e.catalogId === 'leg_press').reason).toMatch(/ton objectif/);
  });
  it('objectif de force : la séance à deux garde les reps et la charge habituelles (4.98.1)', () => {
    const a = goalOn(person([['squat', 100]]), 'squat');
    const b = person([['squat', 60]], { workProfile: 'hypertrophie' });
    const plan = mergeDuoPlan(b, buildDuoPart(a, today, 30), 'lower', today);
    const e = duoSession(a, { plan }, today).exercises[0];
    const usual = computeExerciseTarget(a.quests[0], { ...profileOpts(a, today), today });
    expect([e.targetReps[0], e.load]).toEqual([usual.targetReps[0], usual.load]);
    expect(Math.min(...duoSession(b, { plan }, today).exercises[0].targetReps)).toBeGreaterThanOrEqual(8);
  });
  it('la durée choisie décide du nombre d’exercices, sans maximum', () => {
    const P = many(LIST);
    const n = [30, 60, 90, 120].map(m => {
      const plan = mergeDuoPlan(P, buildDuoPart(P, today, m), 'full', today);
      expect(Math.abs(duoSession(P, { plan }, today).estMin - m)).toBeLessThanOrEqual(6);
      return plan.ex.length;
    });
    expect(n[0]).toBeLessThan(n[1]);
    expect(n[1]).toBeLessThan(n[2]);
    expect(n[3]).toBeGreaterThan(8);
  });
  it('sans choix : moyenne des durées habituelles', () => {
    expect(duoMinutes(0, 60, 90)).toBe(75);
    expect(duoMinutes(0, 75, 0)).toBe(75);
    expect(duoMinutes(0, 0, 0)).toBe(60);
    expect(duoMinutes(45, 60, 90)).toBe(45);
  });
  it('sauts : proposés dès que l’un des deux en fait ; techniques : seulement si les deux', () => {
    const base = [['squat', 60], ['bench_press', 45], ['lat_pulldown', 40]];
    const ids = (x, y) => mergeDuoPlan(person([...base, ...y]), buildDuoPart(person([...base, ...x]), today, 120), 'full', today).ex.map(e => e.c);
    expect(ids([['ply_box_jump', 0]], [])[0]).toBe('ply_box_jump');
    expect(ids([], [['ply_box_jump', 0]])).toContain('ply_box_jump');
    for (const id of ['cal_muscle_up', 'wl_power_clean', 'cal_front_lever', 'ply_drop_jump'].filter(byId)) {
      expect(ids([[id, 0]], []), id).not.toContain(id);
      expect(ids([], [[id, 0]]), id).not.toContain(id);
      expect(ids([[id, 0]], [[id, 0]]), id).toContain(id);
    }
  });
  it('un plan accepté avant 4.98 garde ses répétitions communes', () => {
    const old = cleanDuoPlan({ v: 1, theme: 'lower', ex: [{ c: 'squat', sets: 4, reps: 10, rest: 120 }] });
    expect(old.v).toBe(1);
    expect(duoSession(A, { plan: old }, today).exercises[0].targetReps).toEqual([10, 10, 10, 10]);
  });
  it('invitation d’une ancienne version : jamais de saut (douleurs inconnues)', () => {
    const P = person([['squat', 60], ['ply_box_jump', 0]]);
    const { v, ...old } = buildDuoPart(P, today, 60);
    expect(v).toBe(2);
    expect(mergeDuoPlan(P, { ...old, v: 1 }, 'lower', today).ex.map(x => x.c)).toEqual(['squat']);
    const hurt = { ...P, coach: { ...P.coach, pains: [{ zone: 'knee' }] } };
    expect(((mergeDuoPlan(P, buildDuoPart(hurt, today, 60), 'lower', today) || {}).ex || []).map(x => x.c)).not.toContain('ply_box_jump');
  });
  it('part reçue trafiquée ou d’une ancienne version : pas de plantage', () => {
    for (const x of [{ reps: 'x', goals: 3 }, { reps: { squat: 1e9 }, goals: { ex: 'a', arenas: [null, {}] }, min: 'abc', usual: -4 }, { min: { valueOf: 1, toString: 1 }, reps: { squat: { valueOf: 1, toString: 1 } } }, { goals: { ex: [null, '__proto__', 'inconnu'] } }]) {
      const plan = mergeDuoPlan(B, { ex: ['squat', null, 5], ...x }, 'full', today);
      expect(plan.ex.length).toBeGreaterThan(0);
      expect(cleanDuoPlan(plan)).toEqual(plan);
    }
  });
});

describe('séance à deux : synchronisation', () => {
  const plan = { v: 1, theme: 'full', ex: [{ c: 'squat', sets: 4, reps: 7, rest: 150 }, { c: 'leg_press', sets: 3, reps: 9, rest: 90 }] };
  const mk = id => (id ? makeQuestFromCatalog(id, A, today).quest : null);
  it('acceptée : le jour est ajouté, les exercices manquants aussi ; annulée : tout est retiré', () => {
    const rows = [{ id: 'd1', date: '2026-11-26', status: 'accepted', other_name: 'Ami', plan }];
    const s1 = syncDuos(A, rows, today, mk);
    expect(s1.coach.duos['2026-11-26']).toMatchObject({ id: 'd1', with: 'Ami', extra: true });
    expect(s1.coach.gymExtra).toContain('2026-11-26');
    expect(s1.quests.some(q => q.catalogId === 'leg_press')).toBe(true);
    expect(syncDuos(s1, rows, today, mk)).toBe(s1);
    const s2 = syncDuos(s1, [{ ...rows[0], status: 'cancelled' }], today, mk);
    expect(s2.coach.duos).toEqual({});
    expect(s2.coach.gymExtra || []).not.toContain('2026-11-26');
  });
});

describe('séance à deux : coach IA', () => {
  it('action duo : durée gardée si elle est raisonnable', async () => {
    const { normalizeActions } = await import('../ai/actions');
    const act = minutes => normalizeActions([{ type: 'duo', args: JSON.stringify({ friend: 'Paul', date: '2026-11-26', minutes }) }], A, today)[0];
    expect(act(45).args.minutes).toBe(45);
    expect(act(45).label).toMatch(/45 min/);
    expect(act(999).args.minutes).toBeUndefined();
  });
  it('action duo comprise (ami, date, thème), sans rien changer aux réglages', async () => {
    const { normalizeActions, applyActions } = await import('../ai/actions');
    const acts = normalizeActions([{ type: 'duo', label: '', args: JSON.stringify({ friend: 'Paul', date: '2026-11-26', theme: 'push' }) }], A, today);
    expect(acts[0]).toMatchObject({ type: 'duo', args: { friend: 'Paul', date: '2026-11-26', theme: 'push' } });
    expect(acts[0].label).toMatch(/Inviter Paul/);
    expect(applyActions(A, acts, today)).toEqual(A);
    expect(normalizeActions([{ type: 'duo', args: JSON.stringify({ friend: 'Paul', date: '2020-01-01' }) }], A, today)).toEqual([]);
  });
});

describe('séance à deux : plan reçu malveillant', () => {
  it('éléments invalides, doublons, cardio, valeurs folles, trop d’exercices : filtrés sans planter', async () => {
    const bad = { theme: '__proto__', ex: [null, 5, 'x', { c: 'toString' }, { c: 'squat', sets: 99, reps: -3, rest: 1e9 }, { c: 'squat' }, ...EXERCISE_CATALOG.filter(c => c.type === 'strength').slice(0, 40).map(c => ({ c: c.id }))] };
    const p = cleanDuoPlan(bad);
    expect(p.theme).toBe('auto');
    expect(p.ex.length).toBeLessThanOrEqual(30);
    expect(p.ex[0]).toEqual({ c: 'squat', sets: 10, reps: 1, rest: 600 });
    expect(new Set(p.ex.map(x => x.c)).size).toBe(p.ex.length);
    expect(cleanDuoPlan({ ex: [null] })).toBeNull();
    expect(cleanDuoPlan({ v: 2, min: { valueOf: 1, toString: 1 }, ex: [{ c: 'squat', sets: { valueOf: 1, toString: 1 } }] })).toMatchObject({ min: 0, ex: [{ sets: 3 }] });
    const s1 = syncDuos(A, [{ id: 'z', date: '2026-11-27', status: 'accepted', plan: bad }], today, c => makeQuestFromCatalog(c, A, today).quest);
    expect(s1.quests.length - A.quests.length).toBeLessThanOrEqual(30);
    expect(() => syncDuos(A, [{ id: 'y', date: '2026-11-27', status: 'accepted', plan: { ex: [null] } }], today, () => null)).not.toThrow();
  });
});

describe('séance à deux modifiée (4.98.1, Gabin : « j’ai changé un exercice et ça m’a changé le squat »)', () => {
  const P0 = person([['squat', 60], ['leg_press', 100], ['fp_leg_curl_seat', 30], ['fp_hip_thrust_machine', 35], ['fp_calf_seated', 40]], { workProfile: 'auto' });
  const view = s => Object.fromEntries(s.exercises.map(e => [e.questId, [e.sets, e.targetReps.join('-'), e.load, e.restSec, e.method]]));
  const setup = (v = 2) => {
    const plan = v === 2 ? mergeDuoPlan(P0, buildDuoPart(P0, today, 60), 'lower', today)
      : { v: 1, theme: 'lower', ex: ['squat', 'leg_press', 'fp_leg_curl_seat'].map(c => ({ c, sets: 3, reps: 5, rest: 200 })) };
    // un ancien réglage de séries sur le squat : la séance à deux l'ignore, l'échange ne doit pas le faire revenir
    const quests = P0.quests.map(q => (q.catalogId === 'squat' ? { ...q, coachOverride: { sets: 5, entries: q.history.length } } : q));
    const st = { ...P0, quests, coach: { ...P0.coach, duos: { [today]: { id: 'x', with: 'Ami', plan } } } };
    return { st, s: coachBuildPlanned(st, { iso: today, templateIdx: 0 }, { iso: today, legsOk: true }) };
  };
  const rebuild = (st, p) => coachBuildCustomSession(st, p.questIds, today, { sets: p.sets, base: p.base, duo: p.duo });
  for (const v of [1, 2]) {
    it(`plan v${v} : échanger un exercice ne change aucun autre`, () => {
      const { st, s } = setup(v);
      const ids = s.exercises.map(e => e.questId);
      const p = { ...keepSession(st, s), questIds: ids };
      const same = rebuild(st, p);
      expect(view(same)).toEqual(view(s));
      expect(same.duo.with).toBe('Ami');
      const extra = quest('fp_abductors', 30);
      const st2 = { ...st, quests: [...st.quests, extra] };
      const out = rebuild(st2, { ...p, questIds: [...ids.slice(0, -1), extra.id], sets: { ...p.sets, [extra.id]: 3 } });
      const before = view(s); const after = view(out);
      for (const id of ids.slice(0, -1)) expect(after[id], id).toEqual(before[id]);
      expect(after[extra.id][0]).toBe(3);
      expect(after[extra.id][3]).toBeGreaterThanOrEqual(90);
    });
  }
  it('le crayon ne change que l’exercice touché, et son réglage est appliqué', () => {
    const { st, s } = setup();
    const p = { ...keepSession(st, s), questIds: s.exercises.map(e => e.questId) };
    const hip = st.quests.find(q => q.catalogId === 'fp_hip_thrust_machine');
    const touch = o => ({ ...st, quests: st.quests.map(q => (q.id === hip.id ? { ...q, coachOverride: { entries: q.history.length, ...o } } : q)) });
    const a = view(rebuild(touch({ load: 20 }), p)); const b = view(s);
    expect(a[hip.id]).toEqual([b[hip.id][0], b[hip.id][1], 20, b[hip.id][3], 'straight']);
    for (const id of Object.keys(b).filter(i => i !== hip.id)) expect(a[id]).toEqual(b[id]);
    expect(view(rebuild(touch({ reps: [6, 6, 6, 6] }), p))[hip.id].slice(0, 2)).toEqual([4, '6-6-6-6']);
  });
  it('invitation annulée : la séance perso n’est plus « à deux »', () => {
    const { st, s } = setup();
    const p = { ...keepSession(st, s), questIds: s.exercises.map(e => e.questId) };
    expect(rebuild({ ...st, coach: { ...st.coach, duos: {} } }, p).duo).toBeUndefined();
  });
  it('coach IA : retirer un exercice garde la séance à deux', async () => {
    const { normalizeActions, applyActions } = await import('../ai/actions');
    const { nextSessionOf } = await import('./sessionDiff');
    const { st } = setup();
    const st1 = { ...st, coach: { ...st.coach, gymExtra: [today] } };
    const s = nextSessionOf(st1, today);
    expect(s.duo).toBeTruthy();
    const keep = s.exercises.slice(0, -1).map(e => ({ questId: e.questId }));
    const acts = normalizeActions([{ type: 'session', label: '', args: JSON.stringify({ date: today, exercises: keep }) }], st1, today);
    const r = applyActions(st1, acts, today);
    const out = nextSessionOf(r.state || r, today);
    expect(out.duo.with).toBe('Ami');
    const b = view(s); const a = view(out);
    expect(Object.keys(a)).toHaveLength(keep.length);
    for (const id of Object.keys(a)) expect(a[id]).toEqual(b[id]);
  });
});

describe('proposer une séance à deux modifiée (4.99)', () => {
  const plan = { v: 2, theme: 'lower', min: 60, ex: [{ c: 'squat', sets: 3, reps: 8, rest: 210, g: 1 }, { c: 'leg_press', sets: 3, reps: 10, rest: 150 }, { c: 'fp_leg_curl_seat', sets: 3, reps: 10, rest: 90 }] };
  const plank = { ...makeQuestFromCatalog(byId('fp_plank'), INITIAL_STATE, today).quest, id: 'plk' };
  const custom = { id: 'perso', name: 'Mon exercice', type: 'strength', unit: 'kg', goalSets: 3, goalReps: 8, currentValue: 10, history: [] };
  const P0 = person([['squat', 60], ['leg_press', 100], ['fp_leg_curl_seat', 30]]);
  const ids = P0.quests.map(q => q.id);
  const mk = p => ({ ...P0, quests: [...P0.quests, plank, custom], coach: { ...P0.coach, duos: { [today]: { id: 'x', with: 'Ami', plan } }, plan: { date: today, sets: {}, base: {}, ...p } } });
  const build = st => coachBuildCustomSession(st, st.coach.plan.questIds, today, { sets: st.coach.plan.sets, base: st.coach.plan.base, duo: planDuo(st.coach, st.coach.plan) });
  it('exercice en plus, en moins, séries, ordre : tout part, sans mes charges ni mes répétitions', () => {
    const st = mk({ questIds: [ids[1], ids[0], 'plk', 'perso'], sets: { [ids[0]]: 4 } });
    const { plan: out, alone } = duoPlanFrom(st, build(st), plan);
    expect(out.ex.map(x => [x.c, x.sets])).toEqual([['leg_press', 3], ['squat', 4], ['fp_plank', 3]]);
    expect(out.ex[1]).toMatchObject({ reps: 8, rest: 210, g: 1 });
    expect(alone).toEqual(['Mon exercice']);
    expect(JSON.stringify(out)).not.toMatch(/load|perso|value/);
    expect(cleanDuoPlan(out)).toEqual(out);
    expect(duoDiff(plan, out).map(d => d.t)).toEqual(['sets', 'add', 'del', 'order']);
    // accepté : l'autre a l'exercice en plus, et la même séance
    const friend = person([['squat', 40]]);
    const rows = [{ id: 'x', date: today, status: 'accepted', other_name: 'Moi', plan: out }];
    const f = syncDuos(friend, rows, today, c => makeQuestFromCatalog(c, friend, today).quest);
    expect(duoSession(f, f.coach.duos[today], today).exercises.map(e => [e.catalogId, e.sets])).toEqual(out.ex.map(x => [x.c, x.sets]));
    // chez moi : ma version laisse la place à la séance commune ; l'exercice pas partagé reste récupérable
    const me = syncDuos(st, rows, today, () => null);
    expect(me.coach.plan).toBeNull();
    expect(me.coach.planBackup.questIds).toContain('perso');
  });
  it('même plan avec les clés dans un autre ordre (sauvegarde en ligne) : ma version modifiée reste', () => {
    const st = mk({ questIds: [ids[0]], sets: {} });
    const flip = o => (Array.isArray(o) ? o.map(flip) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).reverse().map(([k, v]) => [k, flip(v)])) : o);
    const s2 = { ...st, coach: { ...st.coach, duos: flip(st.coach.duos) } };
    const out = syncDuos(s2, [{ id: 'x', date: today, status: 'accepted', other_name: 'Ami', plan }], today, () => null);
    expect(out).toBe(s2);
    const renamed = syncDuos(s2, [{ id: 'x', date: today, status: 'accepted', other_name: 'Amie', plan }], today, () => null);
    expect(renamed.coach.plan).toEqual(st.coach.plan);
  });
  it('sans modification : rien à envoyer', () => {
    const st = mk({ questIds: ids, sets: {} });
    expect(sameDuo(duoPlanFrom(st, build(st), plan).plan, plan)).toBe(true);
    expect(duoDiff(plan, plan)).toEqual([]);
  });
  it('séance dictée ou autre jour : pas une séance à deux ; plan reçu trafiqué : pas de plantage', () => {
    const c = mk({ questIds: ids }).coach;
    expect(planDuo(c, { ...c.plan, dictated: true })).toBeNull();
    expect(planDuo(c, { ...c.plan, date: '2026-11-25' })).toBeNull();
    for (const x of [null, {}, { ex: 'a' }, { ex: [null, { c: '__proto__' }, { c: 'squat', sets: {} }] }]) { duoDiff(plan, x); duoPainful(P0, x); duoPlanFrom(P0, { exercises: [] }, x); }
  });
  it('douleur : l’exercice proposé est signalé', () => {
    const hurt = { ...P0, coach: { ...P0.coach, pains: [{ zone: 'knee' }] } };
    expect(duoPainful(hurt, plan)).toContain(byId('squat').name);
    expect(duoPainful(P0, plan)).toEqual([]);
  });
});
