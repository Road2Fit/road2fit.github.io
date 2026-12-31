// 5.2 : réglages de la machine : demandés la première fois, relus en s'installant.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const leg = {
  id: 'q_leg', catalogId: 'fp_leg_ext', name: 'Leg Extension', category: 'Jambes', type: 'strength', unit: 'kg', goalMode: 'sets_reps', level: 1, icon: '🦵',
  startValue: 30, currentValue: 30, goalValue: 60, goalSets: 3, goalReps: 10, setDetails: [10, 10, 10], history: [],
};
const press = { ...leg, id: 'q_press', catalogId: 'bench_press', name: 'Développé Couché Barre', category: 'Pectoraux' };
const done = { id: 'h0', date: '2026-10-15', value: 30, sets: 3, reps: 10, setDetails: [10, 10, 10], validatedSets: 3, goalSets: 3, goalReps: 10, assistanceKg: 0, rpe: 7, calories: 40, goalBeaten: false, note: '' };
const machine = (id, catalogId, name, category) => ({ ...leg, id, catalogId, name, category, history: [{ ...done, id: `h_${id}` }] });
const store = quests => ({ rondoudou_save_v1: JSON.stringify({ xp: 100, quests, weightHistory: [], unlockedAchievements: [], claimedChallenges: [], soundEnabled: false, muscleMode: 'simple' }), rondoudou_local_ts: '1' });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1')).quests;

describe('réglages de la machine', () => {
  it('fiche de l’exercice : noter, relire ; rien pour une barre', async () => {
    const h = await launch({ storage: store([leg, press]) });
    open.push(h);
    await clickEl(h, h.doc.querySelector('[data-tab="quests"]'));
    const tile = name => [...h.doc.querySelectorAll('[data-testid="quest-now"]')].map(x => x.closest('button')).find(b => b.textContent.includes(name));
    await clickEl(h, tile('Leg Extension'));
    expect(q(h, 'machine-open').textContent).toContain('Note les réglages de ta machine');
    await clickEl(h, q(h, 'machine-open'));
    expect(h.doc.querySelectorAll('[data-testid="machine-row"]').length).toBe(3);
    await setInput(h, q(h, 'machine-dossier'), '4');
    await clickEl(h, h.doc.querySelector('[aria-label="Coussin des tibias : un cran de plus"]'));
    await clickEl(h, q(h, 'machine-save'));
    expect(q(h, 'machine-sheet')).toBeNull();
    expect(q(h, 'machine-open').textContent).toMatch(/Dossier 4.*Tibias 1/);
    expect(saved(h).find(x => x.id === 'q_leg').machine).toEqual([{ id: 'dossier', value: '4' }, { id: 'tibias', value: '1' }]);
    await clickEl(h, h.doc.querySelector('[data-testid="quest-sheet"] [aria-label="Fermer"]') || h.doc.querySelector('[data-testid="quest-sheet"]').parentElement);
    await clickEl(h, tile('Développé Couché'));
    expect(q(h, 'machine-open')).toBeNull();
    expect(h.errors).toEqual([]);
  }, 120000);

  it('séance guidée : demandé la première fois, affiché ensuite ; « rien à régler » le fait taire', async () => {
    const h = await launch({ storage: store([machine('q_a', 'fp_chest_press', 'Chest Press', 'Pectoraux'), machine('q_b', 'fp_machine_shoulder', 'Développé Épaules', 'Épaules'), machine('q_c', 'fp_low_row_machine', 'Low Row', 'Dos')]), openCoach: true });
    open.push(h);
    await clickEl(h, q(h, 'start-today') || q(h, 'start-early'));
    await advance(h, 700);
    if (q(h, 'feel-ok')) await clickEl(h, q(h, 'feel-ok'));
    await advance(h, 300);
    expect(q(h, 'guided')).toBeTruthy();
    await clickEl(h, q(h, 'machine-open'));
    await setInput(h, q(h, 'machine-siege'), '6');
    await clickEl(h, q(h, 'machine-save'));
    expect(q(h, 'machine-open').textContent).toContain('Siège 6');
    await clickEl(h, q(h, 'machine-open'));
    expect(q(h, 'machine-none')).toBeNull();
    expect(q(h, 'machine-siege').value).toBe('6');
    await setInput(h, q(h, 'machine-siege'), '');
    await clickEl(h, q(h, 'machine-save'));
    await clickEl(h, q(h, 'guided-menu'));
    expect(q(h, 'guided-menu-sheet').querySelector('[data-testid="machine-open"]')).toBeTruthy(); // toujours dans le menu « … »
    await clickEl(h, q(h, 'guided-menu-sheet').parentElement);
    expect(q(h, 'machine-open')).toBeNull(); // plus rien : on n'insiste pas pendant la séance
    expect(h.errors).toEqual([]);
  }, 120000);
});
