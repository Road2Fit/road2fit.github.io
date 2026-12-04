// 4.60.6 (Gabin) : « un côté puis l'autre » seulement sur les exercices qui s'y prêtent ; machine à obliques (Hammer
// Strength Oblique Crunch) : séries réparties centre / oblique droit / oblique gauche, de la prochaine séance au journal.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, clickText, launch, runGuided } from './harness';
import { EXERCISE_CATALOG } from '../../src/data/catalog';
import { UNI_CAPABLE, ZONE_CAPABLE, canUnilateral, canZones, isUnilateral } from '../../src/lib/unilateral';
import { computeExerciseTarget } from '../../src/coach/targets';
import { applyActions, normalizeActions } from '../../src/ai/actions';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id, root) => (root || h.doc).querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const TODAY = '2026-10-21';
const entry = (id, date, sets, value) => ({ id, date, value, sets: sets.length, reps: Math.max(...sets), setDetails: sets, validatedSets: 0, goalSets: 3, goalReps: 12, assistanceKg: 0, rpe: 7, calories: 20, note: '' });
const quest = (id, catalogId, name, category, extra = {}) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, icon: '💪', startValue: 20, currentValue: 25, goalValue: 40, goalSets: 3, goalReps: 12, setDetails: [12, 12, 12], history: [entry(`h_${id}`, '2026-10-17', [12, 12, 12], 25)], ...extra });
const obl = quest('q_obl', 'hs_oblique_crunch', 'Abdominal / Oblique Crunch (Hammer Strength)', 'Abdominaux');
const bench = quest('q_bench', 'bench_press', 'Développé Couché Barre', 'Pectoraux');
const curl = quest('q_curl', 'fp_db_curl', 'Curl Haltères Alterné', 'Épaules & Bras');
const SAVE = (quests, coach = {}) => ({ xp: 100, quests, weightHistory: [], unlockedAchievements: [], claimedChallenges: [], soundEnabled: false, rankTrials: [4, 8, 14, 22, 35, 50], coach });

describe('un côté puis l’autre : seulement si possible', () => {
  it('catalogue : tous les identifiants de la liste existent ; barres, tractions, dips, pompes : non', () => {
    const ids = new Set(EXERCISE_CATALOG.map(c => c.id));
    [...UNI_CAPABLE, ...ZONE_CAPABLE].forEach(id => expect(ids.has(id), id).toBe(true));
    ['pullups', 'bench_press', 'squat', 'deadlift', 'dips', 'pushups', 'fp_smith_bench', 'barbell_row', 'wl_snatch'].forEach(id => expect(canUnilateral({ catalogId: id }), id).toBe(false));
    ['fp_db_curl', 'fp_leg_ext', 'fp_hammer_row', 'fp_side_plank', 'fp_bulgarian', 'fp_wrist_curl_db'].forEach(id => expect(canUnilateral({ catalogId: id }), id).toBe(true));
    // un ancien réglage « un côté puis l'autre » sur un développé couché n'a plus d'effet
    expect(isUnilateral({ ...bench, unilateral: true })).toBe(false);
    expect(canZones(obl)).toBe(true);
    expect(canZones(bench)).toBe(false);
  });
  it('coach IA : refusé sur le développé couché, accepté sur le curl haltères ; zones sur la machine à obliques', () => {
    const st = SAVE([bench, curl, obl]);
    expect(normalizeActions([{ type: 'exercise', args: { questId: 'q_bench', unilateral: true } }], st, TODAY)).toHaveLength(0);
    expect(normalizeActions([{ type: 'exercise', args: { questId: 'q_curl', unilateral: true } }], st, TODAY)).toHaveLength(1);
    const a = normalizeActions([{ type: 'exercise', args: { questId: 'q_obl', zones: { center: 2, right: 2, left: 2 } } }], st, TODAY);
    expect(a).toHaveLength(1);
    const next = applyActions(st, a, TODAY);
    const e = computeExerciseTarget(next.quests.find(q => q.id === 'q_obl'), { today: TODAY });
    expect(e.zones).toEqual(['center', 'center', 'right', 'right', 'left', 'left']);
    expect(e.sets).toBe(6);
    expect(normalizeActions([{ type: 'exercise', args: { questId: 'q_bench', zones: { center: 2, right: 2, left: 2 } } }], st, TODAY)).toHaveLength(0);
  });
});

describe('machine à obliques : centre / oblique droit / oblique gauche', () => {
  it('crayon → répartir ; séance guidée : la zone de chaque série ; journal : le détail par zone', async () => {
    const h = await launch({ storage: { rondoudou_save_v1: JSON.stringify(SAVE([obl, bench])), rondoudou_local_ts: '1' }, openCoach: true });
    open.push(h);
    await advance(h, 300);
    const card = name => [...h.doc.querySelectorAll('[data-testid="next-ex"]')].find(x => x.textContent.includes(name));
    // développé couché : pas de case « un côté puis l'autre » ni de zones
    await clickEl(h, byTest(h, 'ex-adjust', card('Développé Couché')));
    expect(byTest(h, 'ex-uni', card('Développé Couché'))).toBeNull();
    expect(byTest(h, 'ex-zones', card('Développé Couché'))).toBeNull();
    // machine à obliques : pas de « un côté puis l'autre », mais la répartition par zone
    await clickEl(h, byTest(h, 'ex-adjust', card('Oblique Crunch')));
    expect(byTest(h, 'ex-uni', card('Oblique Crunch'))).toBeNull();
    await clickEl(h, byTest(h, 'ex-zones-on', card('Oblique Crunch')));
    expect(saved(h).quests.find(q => q.id === 'q_obl').zones).toEqual({ center: 2, right: 2, left: 2 });
    await advance(h, 300);
    expect(byTest(h, 'ex-line2', card('Oblique Crunch')).textContent).toMatch(/6 ×/);
    await clickEl(h, byTest(h, 'start-today') || byTest(h, 'start-early'));
    if (byTest(h, 'feel-ok')) await clickEl(h, byTest(h, 'feel-ok'));
    const labels = new Set();
    expect(await runGuided(h, { onScreen: async () => { const l = byTest(h, 'set-label'); if (l) labels.add(l.textContent); } })).toBe('summary');
    const all = [...labels].join(' | ');
    expect(all).toMatch(/Centre/);
    expect(all).toMatch(/Oblique droit/);
    expect(all).toMatch(/Oblique gauche/);
    await clickText(h, 'Enregistrer la séance');
    const last = saved(h).quests.find(q => q.id === 'q_obl').history.slice(-1)[0];
    expect(last.setZones).toEqual(['center', 'center', 'right', 'right', 'left', 'left']);
    expect(last.note).toMatch(/centre .* · oblique droit .* · oblique gauche/);
    expect(h.errors).toEqual([]);
  }, 120000);
});
