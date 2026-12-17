// 4.64.3 : séance guidée : toucher le nombre de la charge pour taper la valeur exacte (en plus du − et du +).
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickText, findByText, launch, clickEl, runGuided, setInput } from './harness';
import { parseTyped } from '../../src/components/GuidedSession';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);

const entry = (id, date, sets, value) => ({ id, date, value, sets: sets.length, reps: Math.max(...sets), setDetails: sets, validatedSets: 0, goalSets: 3, goalReps: 12, assistanceKg: 0, rpe: 8, calories: 80, note: '' });
const bench = {
  id: 'q_bench', catalogId: 'bench_press', name: 'Développé Couché Barre', category: 'Pectoraux', type: 'strength', unit: 'kg', goalMode: 'sets_reps',
  level: 1, icon: '🏋️', startValue: 40, currentValue: 50, goalValue: 100, goalSets: 3, goalReps: 12, setDetails: [12, 12, 12],
  history: [entry('h0', '2026-10-17', [12, 12, 12], 50)],
};
const SAVE = { xp: 100, quests: [bench], weightHistory: [], unlockedAchievements: [], claimedChallenges: [], soundEnabled: false, rankTrials: [4, 8, 14, 22, 35, 50] };
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

describe('charge tapée dans la séance guidée', () => {
  it('lit la virgule, le point, et refuse le vide', () => {
    expect(parseTyped('52,5')).toBe(52.5);
    expect(parseTyped('41.75 kg')).toBe(41.75);
    expect(parseTyped('')).toBe(null);
    expect(parseTyped('abc')).toBe(null);
  });

  it('toucher la charge → taper 51,5 → série et séries suivantes à 51,5 kg', async () => {
    const h = await launch({ storage: { rondoudou_save_v1: JSON.stringify(SAVE), rondoudou_local_ts: '1' } });
    open.push(h);
    await clickEl(h, h.doc.querySelector('[data-tab="coach"]'));
    const [lancer] = [...findByText(h, 'Lancer la séance guidée'), ...findByText(h, 'Lancer cette séance guidée maintenant')];
    await clickText(h, lancer.textContent.trim().slice(0, 30));
    if (q(h, 'feel-ok')) await clickEl(h, q(h, 'feel-ok'));
    while (q(h, 'warm-done')) await clickEl(h, [...q(h, 'warmup').querySelectorAll('button')].find(b => /Passer/.test(b.textContent)));
    await clickEl(h, q(h, 'set-load-edit'));
    const input = q(h, 'set-load-input');
    expect(input).toBeTruthy();
    await setInput(h, input, '51,5');
    input.dispatchEvent(new h.w.FocusEvent('blur', { bubbles: true }));
    input.dispatchEvent(new h.w.FocusEvent('focusout', { bubbles: true }));
    await advance(h, 0);
    expect(q(h, 'set-load-input')).toBeFalsy();
    expect(q(h, 'set-load').textContent).toContain('51,5');
    // le − et le + marchent toujours à partir de la valeur tapée
    await clickEl(h, h.doc.querySelector('[aria-label="Charge plus"]'));
    expect(q(h, 'set-load').textContent).toContain('54');
    await clickEl(h, h.doc.querySelector('[aria-label="Charge moins"]'));
    expect(q(h, 'set-load').textContent).toContain('51,5');
    expect(await runGuided(h)).toBe('summary');
    await clickText(h, 'Enregistrer la séance');
    await clickText(h, 'Super, merci coach');
    const e = saved(h).quests[0].history.find(x => x.date === '2026-10-21');
    expect(e.value).toBe(51.5);
    expect(h.errors).toEqual([]);
  }, 120000);
});
