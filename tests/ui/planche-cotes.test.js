// 4.72 (Gabin) : « une série de gainage au centre, une sur le bras droit, une sur le bras gauche », avec une case à cocher.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, clickText, launch, runGuided } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id, root) => (root || h.doc).querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const entry = (id, date, sets) => ({ id, date, value: Math.max(...sets), sets: sets.length, reps: Math.max(...sets), setDetails: sets, validatedSets: 0, goalSets: 3, goalReps: 60, assistanceKg: 0, rpe: 7, calories: 20, note: '' });
const plank = { id: 'q_pl', catalogId: 'fp_plank', name: 'Gainage Planche (en secondes)', category: 'Abdominaux', type: 'strength', unit: 'reps', timed: true, goalMode: 'sets_reps', level: 1, icon: '🧱', startValue: 30, currentValue: 45, goalValue: 90, goalSets: 3, goalReps: 60, setDetails: [45, 45, 45], history: [entry('h1', '2026-10-17', [45, 45, 45])] };
const bench = { id: 'q_bench', catalogId: 'bench_press', name: 'Développé Couché Barre', category: 'Pectoraux', type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, icon: '💪', startValue: 20, currentValue: 25, goalValue: 40, goalSets: 3, goalReps: 12, setDetails: [12, 12, 12], history: [] };
const SAVE = { xp: 100, quests: [plank, bench], weightHistory: [], unlockedAchievements: [], claimedChallenges: [], soundEnabled: false, rankTrials: [4, 8, 14, 22, 35, 50], coach: {} };
const start = async () => {
  const h = await launch({ storage: { rondoudou_save_v1: JSON.stringify(SAVE), rondoudou_local_ts: '1' }, openCoach: true });
  open.push(h);
  await advance(h, 300);
  return h;
};
const go = async h => {
  await clickEl(h, byTest(h, 'start-today') || byTest(h, 'start-early'));
  if (byTest(h, 'feel-ok')) await clickEl(h, byTest(h, 'feel-ok'));
};
const last = h => saved(h).quests[0].history.slice(-1)[0];
const CRL = ['center', 'right', 'left'];

describe('planche : avec ou sans les obliques', () => {
  it('case sur la prochaine séance → séance guidée série par série → enregistré', async () => {
    const h = await start();
    await clickEl(h, byTest(h, 'plank-sides'));
    expect(saved(h).quests[0].zones).toEqual({ center: 1, right: 1, left: 1 });
    await advance(h, 300);
    const card = [...h.doc.querySelectorAll('[data-testid="next-ex"]')].find(x => x.textContent.includes('Gainage'));
    expect(byTest(h, 'ex-line2', card).textContent).toMatch(/50-35-35 s/);
    await go(h);
    const labels = new Set();
    expect(await runGuided(h, { onScreen: async () => { const l = byTest(h, 'set-label'); if (l) labels.add(l.textContent); } })).toBe('summary');
    expect([...labels].join(' | ')).toMatch(/Centre.*Bras droit.*Bras gauche/);
    expect(byTest(h, 'summary-plank-sides').checked).toBe(true);
    await clickText(h, 'Enregistrer la séance');
    expect(last(h).setZones).toEqual(CRL);
    expect(h.doc.body.textContent).toMatch(/Prochaine cible : 55-40-40 s/);
    expect(h.errors).toEqual([]);
  }, 120000);

  it('oublié avant : case cochée dans le résumé, une pastille corrigée ; le choix est gardé', async () => {
    const h = await start();
    await go(h);
    expect(await runGuided(h)).toBe('summary');
    expect(byTest(h, 'plank-zones')).toBeNull();
    await clickEl(h, byTest(h, 'summary-plank-sides'));
    expect(byTest(h, 'plank-zones').textContent).toMatch(/Centre.*Bras droit.*Bras gauche/);
    await clickEl(h, byTest(h, 'plank-zone-0')); // centre → bras droit
    await clickText(h, 'Enregistrer la séance');
    expect(last(h).setZones).toEqual(['right', 'center', 'right', 'left']);
    expect(last(h).setDetails).toEqual([50, 50, 50, 50]);
    expect(saved(h).quests[0].zones).toEqual({ center: 1, right: 1, left: 1 });
    expect(h.errors).toEqual([]);
  }, 120000);

  it('décochée au début de l’exercice : planche au centre, rien d’autre de noté', async () => {
    const h = await start();
    await clickEl(h, byTest(h, 'plank-sides'));
    await go(h);
    let done = false;
    expect(await runGuided(h, { onScreen: async () => { const b = byTest(h, 'set-plank-sides'); if (b && !done) { done = true; await clickEl(h, b); expect(byTest(h, 'set-label').textContent).not.toMatch(/Centre/); } } })).toBe('summary');
    expect(done).toBe(true);
    await clickText(h, 'Enregistrer la séance');
    expect(last(h).setZones).toBeUndefined();
    expect(last(h).setDetails).toEqual([50, 50, 50]);
    expect(h.errors).toEqual([]);
  }, 120000);
});
