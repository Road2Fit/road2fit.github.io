// 4.66 (Gabin : « basique, avancé et pro ») : le mode Pro montre les portions de chaque muscle.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

describe('mode Pro des muscles', () => {
  it('Basique / Avancé / Pro ; en Pro : silhouette et équilibre détaillés', async () => {
    const h = await launch({ openCoach: true, storage: { rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE }) } });
    open.push(h);
    await advance(h, 300);
    await clickEl(h, h.doc.querySelector('button[aria-label="Réglages et données"]'));
    await clickEl(h, byTest(h, 'muscle-mode-pro'));
    await advance(h, 300);
    expect(saved(h).muscleMode).toBe('pro');
    expect(byTest(h, 'muscle-mode-help').textContent).toContain('deltoïde');
    const close = h.doc.querySelector('button[aria-label="Fermer"]');
    if (close) await clickEl(h, close);
    await advance(h, 300);
    await clickEl(h, byTest(h, 'coach-page-equilibre'));
    await advance(h, 300);
    expect(h.doc.querySelector('[data-testid="muscle-map"] [data-pro="delt_lat"]')).not.toBeNull();
    await clickEl(h, byTest(h, 'balance-details'));
    expect(byTest(h, 'pro-row-pec_haut')).not.toBeNull();
    expect(byTest(h, 'pro-Dos').textContent).toMatch(/Grand dorsal/);
    expect(h.errors).toEqual([]);
  }, 60000);
});
