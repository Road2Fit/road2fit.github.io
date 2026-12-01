// 4.59 (Gabin : « le coach peut mettre plusieurs fois le même exercice dans la séance, travaillé autrement : tractions
// 3 × 10, puis plus tard tractions en isométrique ») : 2e passage d'un exercice, de la proposition à l'enregistrement.
import { afterEach, describe, expect, it } from 'vitest';
import { clickEl, clickText, launch, runGuided } from './harness';
import { applyActions, normalizeActions } from '../../src/ai/actions';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const TODAY = '2026-10-21';

const entry = (id, date, sets) => ({ id, date, value: 0, sets: sets.length, reps: Math.max(...sets), setDetails: sets, validatedSets: 0, goalSets: 3, goalReps: 10, assistanceKg: 0, rpe: 7, calories: 20, note: '' });
const pull = { id: 'q_pull', catalogId: 'fp_pullup', name: 'Tractions', category: 'Dos', type: 'strength', unit: 'reps', goalMode: 'sets_reps', level: 1, icon: '🧗', startValue: 6, currentValue: 8, goalValue: 12, goalSets: 3, goalReps: 10, setDetails: [8, 8, 8], history: [entry('h0', '2026-10-17', [8, 8, 8])] };
const curl = { id: 'q_curl', catalogId: 'fp_curl', name: 'Curl Biceps', category: 'Épaules & Bras', type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, icon: '💪', startValue: 10, currentValue: 12, goalValue: 16, goalSets: 3, goalReps: 10, setDetails: [10, 10, 10], history: [{ ...entry('h1', '2026-10-17', [10, 10, 10]), value: 12 }] };
const SAVE = coach => ({ xp: 100, quests: [pull, curl], weightHistory: [], unlockedAchievements: [], claimedChallenges: [], soundEnabled: false, rankTrials: [4, 8, 14, 22, 35, 50], coach });

describe('même exercice deux fois dans la séance', () => {
  it('action du coach IA : le même exercice revient avec une autre façon de travailler', () => {
    const state = SAVE({});
    const acts = normalizeActions([{ type: 'session', args: { date: TODAY, exercises: [{ questId: 'q_pull', sets: 3 }, { questId: 'q_curl', sets: 3 }, { questId: 'q_pull', sets: 3, style: 'iso_hold' }, { questId: 'q_pull', sets: 2 }] } }], state, TODAY);
    expect(acts).toHaveLength(1);
    // sans façon de travailler, un 2e passage n'a pas de sens : ignoré
    expect(acts[0].args.repeats).toEqual([{ questId: 'q_pull', sets: 3, style: 'iso_hold', at: 2 }]);
    const next = applyActions(state, acts, TODAY);
    expect(next.coach.plan.questIds).toEqual(['q_pull', 'q_curl']);
    expect(next.coach.plan.repeats).toHaveLength(1);
  });

  it('séance guidée : tractions, curl, puis tractions en tenues iso ; une seule entrée de journal avec les deux passages', async () => {
    const plan = { date: TODAY, questIds: ['q_pull', 'q_curl'], sets: {}, repeats: [{ questId: 'q_pull', sets: 3, style: 'iso_hold', at: 2 }] };
    const h = await launch({ storage: { rondoudou_save_v1: JSON.stringify(SAVE({ plan })), rondoudou_local_ts: '1' }, openCoach: true });
    open.push(h);
    const names = [...h.doc.querySelectorAll('[data-testid="next-ex"]')].map(x => x.textContent);
    expect(names).toHaveLength(3);
    expect(names[2]).toMatch(/Tractions \(2e passage\)/);
    // crayon du 2e passage : sa raison et « Retirer ce passage »
    await clickEl(h, h.doc.querySelectorAll('[data-testid="ex-adjust"]')[2]);
    expect(q(h, 'repeat-panel').textContent).toMatch(/2e passage/);
    await clickEl(h, q(h, 'start-today') || q(h, 'start-early'));
    if (q(h, 'feel-ok')) await clickEl(h, q(h, 'feel-ok'));
    if (q(h, 'warm-done')) await clickText(h, 'Passer l’échauffement');
    expect(await runGuided(h)).toBe('summary');
    await clickText(h, 'Enregistrer la séance');
    const s = saved(h);
    const qp = s.quests.find(x => x.id === 'q_pull');
    const today = qp.history.filter(e => e.date === TODAY);
    expect(today).toHaveLength(1); // une seule entrée pour l'exercice
    expect(today[0].extraBlocks).toHaveLength(1);
    expect(today[0].extraBlocks[0].method).toBe('iso_hold');
    expect(today[0].note).toMatch(/2e passage \(Tenue isométrique\)/);
    expect(today[0].method || 'straight').not.toBe('iso_hold'); // la progression juge le premier passage
    expect(s.quests.some(x => String(x.id).includes('#'))).toBe(false);
    expect(h.errors).toEqual([]);
  }, 120000);
});
