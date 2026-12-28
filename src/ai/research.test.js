// 4.74 (Gabin) : le coach cherche les meilleurs exercices d'un geste (ici le tir au football), les ajoute et les met dans les séances.
import { afterEach, describe, expect, it } from 'vitest';
import { applyActions, applyUndo, normalizeActions, undoSnapshot } from './actions';
import { coachContext } from './context';
import { normalizeLiveActions } from './live';
import { normalizeResearch, programText, researchProfile } from './research';
import { goalPushedOut, gestureGoal, startArm, startGesture } from '../coach/goalSetup';
import { coachDayInfo } from '../coach/planning';
import { coachBuildPlanned } from '../coach/sessions';
import { setMuscleMode } from '../data/muscles';

const DAY = '2026-11-09';
const slot = { start: '18:00', end: '19:30' };
const q = (id, name, category, catalogId) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, startValue: 40, currentValue: 40, goalValue: 80, goalSets: 3, goalReps: 8, history: [{ id: `h${id}`, date: '2026-11-02', value: 40, setDetails: [8, 8, 8] }] });
const base = (coach = {}) => ({
  quests: [q('sq', 'Squat Barre', 'Jambes', 'squat'), q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press'), q('row', 'Rowing Barre Buste Penché', 'Dos', 'barbell_row'), q('pu', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown')],
  userWeightKg: 80, weightHistory: [], coach: { sessionsPerWeek: 3, sessionMinutes: 60, volleyDays: [], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: { 1: slot, 3: slot, 5: slot }, ...coach },
});
const ASK = { activity: 'football', gesture: 'tir puissant', sport: 'football', details: '' };
const DATA = {
  title: 'Tir au football', summary: 'Résumé.', caution: 'Va-y doucement.',
  exercises: [
    { catalogId: 'ply_broad_jump', role: 'speed', why: 'Pousser fort.' },
    { catalogId: 'fp_leg_curl_seat', role: 'control', why: 'Freiner la jambe.' },
    { catalogId: 'fp_bulgarian', role: 'strength', why: 'Jambe d’appui.' },
    { catalogId: 'fp_bulgarian', role: 'strength', why: 'Doublon.' },
    { catalogId: 'invente_par_ia', role: 'strength', why: 'N’existe pas.' },
    { name: 'Tir à la poulie basse', draft: '{"name":"Tir à la poulie basse"}', sig: 'abc', role: 'speed', why: 'Même geste.' },
  ],
  sources: [{ title: 'Étude', url: 'https://pubmed.ncbi.nlm.nih.gov/1/', finding: 'Mesuré.' }, { title: 'Piège', url: 'javascript:alert(1)', finding: '' }],
};
const build = (st, type) => coachBuildPlanned({ ...st, coach: { ...st.coach, dayTypes: { [DAY]: type } } }, { iso: DAY, templateIdx: 0 }, coachDayInfo(DAY, st.coach));
const idsOf = (st, s) => s.exercises.map(e => (st.quests.find(x => x.id === e.questId) || {}).catalogId);
afterEach(() => setMuscleMode('simple'));

describe('recherche du coach IA', () => {
  it('programme vérifié : ni doublon, ni exercice inconnu, ni lien dangereux', async () => {
    const { EXERCISE_CATALOG } = await import('../data/catalog');
    const known = DATA.exercises.map(e => e.catalogId).filter(id => EXERCISE_CATALOG.some(c => c.id === id));
    const p = normalizeResearch(DATA, ASK);
    expect(p.items.filter(i => i.catalogId).map(i => i.catalogId)).toEqual([...new Set(known)]);
    expect(p.items.filter(i => i.draft)).toHaveLength(1);
    expect(p.sources.map(s => s.url)).toEqual(['https://pubmed.ncbi.nlm.nih.gov/1/']);
    expect(p.sport).toBe('football');
    expect(programText(p)).toMatch(/nouveau.*\n?[\s\S]*animation sera demandée/);
    expect(normalizeResearch({ exercises: [{ catalogId: 'rien' }] }, ASK)).toBe(null);
  });
  it('demande du coach : geste obligatoire, sport inconnu = « autre », jamais pendant une séance', () => {
    const [a] = normalizeActions([{ type: 'research', args: '{"activity":"kite","gesture":"saut","sport":"kitesurf"}' }], base(), DAY);
    expect(a.args).toMatchObject({ activity: 'kite', gesture: 'saut', sport: 'autre' });
    expect(normalizeActions([{ type: 'research', args: '{"activity":"kite"}' }], base(), DAY)).toEqual([]);
    expect(normalizeLiveActions([{ type: 'research', args: '{"gesture":"saut"}' }], base(), DAY, { items: [], data: {} })).toEqual([]);
  });
  it('profil envoyé : niveau, lieu, douleurs, sans poids ni âge', () => {
    const t = researchProfile({ ...base({ place: 'home', equipment: ['dumbbells'], pains: [{ zone: 'knee', side: 'right', since: DAY }] }) });
    expect(t).toMatch(/chez elle/); expect(t).toMatch(/[Gg]enou/); expect(t).not.toMatch(/80/);
  });

  const program = () => ({ title: 'Tir au football', sport: 'football', sources: [], items: ['ply_broad_jump', 'fp_bulgarian', 'fp_leg_curl_seat', 'fp_hip_thrust_bar'].map(id => ({ catalogId: id })) });
  it('appliquer puis annuler : exercices et objectif ajoutés, sport habituel et objectif principal gardés, tout revient', () => {
    const st = base({ mainGoal: { kind: 'weight', target: 78, text: 'Poids : 78 kg' } });
    const act = [{ type: 'gesture_program', label: 'x', args: { program: program() } }];
    const snap = undoSnapshot(st, act, DAY);
    const r = applyActions(st, act, DAY);
    const next = r.state || r;
    expect(next.quests.length).toBeGreaterThan(st.quests.length);
    expect(next.coach.sport).toBe('volley');
    expect(next.coach.mainGoal.kind).toBe('weight');
    expect(next.coach.goals[0].gesture.label).toBe('Tir au football');
    expect(coachContext(next, DAY)).toContain('geste trouvé par ta recherche');
    expect(startGesture(next, program(), DAY).coach.goals).toHaveLength(1);
    const back = applyUndo(next, snap, DAY);
    const b = back.state || back;
    expect(b.quests.map(x => x.id)).toEqual(st.quests.map(x => x.id));
    expect((b.coach.goals || []).length).toBe(0);
  });
  for (const mode of ['simple', 'optimized', 'pro']) it(`séances (${mode}) : jambes et corps entier ont le geste, le haut du corps non`, () => {
    setMuscleMode(mode);
    const st = startGesture(base(), program(), DAY);
    const mine = st.coach.mainGoal.gesture.ids;
    for (const type of ['LEGS', 'FB']) {
      const s = build(st, type);
      const n = idsOf(st, s).filter(id => mine.includes(id));
      expect(n.length, type).toBeGreaterThanOrEqual(2);
      expect(n.length, type).toBeLessThanOrEqual(4);
      expect(s.notes.join(' ')).toContain('Tir au football');
      expect(s.estMin, type).toBeLessThanOrEqual(75);
      if (type === 'FB') expect(idsOf(st, s), 'le seul exercice de pectoraux reste').toContain('bench_press');
    }
    expect(idsOf(st, build(st, 'UPPER')).filter(id => mine.includes(id))).toEqual([]);
  });
  it('avec le geste d’attaque du volley en même temps : les deux gestes ont leur place, 3 exercices de priorité au plus et 1 explosif', () => {
    const st = startGesture(startArm(base(), 'volley', DAY), program(), DAY);
    expect([st.coach.mainGoal, ...st.coach.goals].filter(g => g.kind === 'sport')).toHaveLength(2);
    const s = build(st, 'FB');
    expect(new Set(s.exercises.map(e => e.questId)).size).toBe(s.exercises.length);
    expect(idsOf(st, s).filter(id => /^ply_/.test(id)).length).toBeLessThanOrEqual(1);
    expect(s.notes.join(' ')).toContain('Tir au football');
  });
  it('jour du haut du corps : un geste des jambes ne prend rien au geste du volley et n’est pas annoncé', () => {
    const only = startArm(base(), 'volley', DAY);
    const both = startArm(startGesture(base(), program(), DAY), 'volley', DAY);
    const a = build(only, 'UPPER'); const b = build(both, 'UPPER');
    expect(idsOf(both, b)).toEqual(idsOf(only, a));
    expect(b.notes.join(' ')).not.toContain('Tir au football');
  });
  it('« nouveau » qui existe déjà dans l’appli : pas de doublon', () => {
    const p = normalizeResearch({ exercises: [{ name: 'squat bulgare halteres', draft: '{}', sig: 'x', why: 'a' }] }, ASK);
    expect(p.items).toHaveLength(1);
    expect(p.items[0].catalogId).toBe('fp_bulgarian');
  });
  it('retirer un geste : les autres objectifs de sport restent', () => {
    const st = startGesture(startArm(base(), 'volley', DAY), program(), DAY);
    const act = normalizeActions([{ type: 'main_goal', args: '{"clear":true,"extra":true,"kind":"sport","gesture":"Tir au football"}' }], st, DAY);
    const r = applyActions(st, act, DAY);
    expect(r.coach.mainGoal.sport).toBe('volley');
    expect(r.coach.goals).toEqual([]);
    const solo = applyActions(startGesture(base(), program(), DAY), act, DAY);
    expect(solo.coach.mainGoal).toBe(null);
  });
  it('déjà 4 objectifs en plus : celui qui serait remplacé est annoncé', () => {
    const goals = ['a', 'b', 'c', 'd'].map(k => ({ kind: 'strength', questId: k, text: k }));
    const st = base({ mainGoal: { kind: 'weight', target: 78, text: 'p' }, goals });
    expect(goalPushedOut(st, gestureGoal(program(), DAY)).text).toBe('a');
    expect(goalPushedOut(base(), gestureGoal(program(), DAY))).toBe(null);
  });
});
