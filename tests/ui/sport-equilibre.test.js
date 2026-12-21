// 4.67 (Gabin : « quand je rentre une séance de volley, les muscles utilisés sont indiqués dans l'onglet Équilibre ») :
// les séances de sport / cardio comptent dans l'équilibre des muscles, au prorata de ce qu'elles sollicitent.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
// date figée du faux navigateur : 21/10/2026
const vb = { id: 'vb', catalogId: 'volleyball', name: 'Volley-ball', category: 'Volley-ball', type: 'cardio', unit: 'min', cardioMode: 'volleyball', startValue: 60, currentValue: 120, goalValue: 120,
  history: ['2026-10-02', '2026-10-09', '2026-10-16'].map((d, i) => ({ id: `v${i}`, date: d, value: 120, durationMin: 120, rpe: 7 })) };

describe('sport dans l’équilibre des muscles', () => {
  it('le volley apparaît dans Équilibre avec ses muscles, « dont sport » sur les lignes', async () => {
    const h = await launch({ openCoach: true, storage: { rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, muscleMode: 'optimized', quests: [...DEMO_STATE.quests, vb] }) } });
    open.push(h);
    await advance(h, 300);
    await clickEl(h, byTest(h, 'coach-page-equilibre'));
    await advance(h, 300);
    expect(byTest(h, 'balance-sport').textContent).toMatch(/Volley-ball \(6 h\)/);
    await clickEl(h, byTest(h, 'balance-sport-how'));
    expect(byTest(h, 'balance-sport-detail').textContent).toMatch(/Quadriceps \(beaucoup\)/);
    expect(byTest(h, 'balance-sport-detail').textContent).toMatch(/Épaules \(beaucoup\)/);
    await clickEl(h, byTest(h, 'balance-details'));
    expect(byTest(h, 'row-sport-Mollets').textContent).toMatch(/dont .* sport/);
    expect(h.errors).toEqual([]);
  }, 60000);
});
