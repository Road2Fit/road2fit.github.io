// 4.87 : fiche d'exercice en affiche, mon personnage en cabine, plan en grande affiche, réglages en tuiles, batterie.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const start = async (extra = {}, opts = {}) => { const h = await launch({ ...opts, storage: { rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, ...extra }), rondoudou_local_ts: '1' } }); open.push(h); return h; };
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

describe('interface 4.87', () => {
  it('fiche : courbe et maximum l’un à la fois ; détails repliés', async () => {
    const h = await start();
    await clickEl(h, q(h, 'quest-tile'));
    expect(q(h, 'quest-more').open).toBe(false);
    await clickEl(h, q(h, 'quest-chart-toggle'));
    expect(q(h, 'quest-chart')).toBeTruthy();
    await clickEl(h, q(h, 'quest-max-toggle'));
    expect(q(h, 'quest-chart')).toBeNull();
    expect(q(h, 'quest-max')).toBeTruthy();
    await clickEl(h, q(h, 'quest-max-toggle'));
    expect(q(h, 'quest-max')).toBeNull();
    expect(h.errors).toEqual([]);
  }, 60000);

  it('réglages : les rubriques s’ouvrent et se referment, une tuile change le réglage', async () => {
    const h = await start({ soundEnabled: true });
    await clickEl(h, h.doc.querySelector('button[aria-label="Réglages et données"]'));
    expect(q(h, 'set-back')).toBeNull();
    await clickEl(h, q(h, 'set-data'));
    expect(q(h, 'more-settings').textContent).toContain('Mes données');
    await clickEl(h, q(h, 'set-back'));
    expect(q(h, 'set-back')).toBeNull();
    await clickEl(h, q(h, 'toggle-body-hero'));
    expect(saved(h).bodyHero).toBe(true);
    expect(h.errors).toEqual([]);
  }, 60000);

  it('personnage : il se tourne, et reste affiché quand on change de rubrique', async () => {
    const h = await start();
    h.w.dispatchEvent(new h.w.Event('rondoufit-avatar'));
    for (let i = 0; i < 20 && !q(h, 'avatar-editor'); i++) await advance(h, 50);
    expect(q(h, 'avatar-preview').getAttribute('aria-label')).toContain('de face');
    await clickEl(h, q(h, 'avatar-preview'));
    expect(q(h, 'avatar-preview').getAttribute('aria-label')).toContain('de dos');
    await clickEl(h, q(h, 'avatar-tab-wear'));
    await clickEl(h, q(h, 'avatar-top-long'));
    expect(saved(h).avatar.top).toBe('long');
    expect(q(h, 'avatar-preview').querySelector('svg')).toBeTruthy();
    expect(h.errors).toEqual([]);
  }, 60000);

  it('plan : objectif de sport en bon français, suivi par son programme (4.87.1)', async () => {
    const coach = { ...(DEMO_STATE.coach || {}), sport: 'volley', mainGoal: { kind: 'sport', sport: 'volley', text: 'Progresser de volley', questIds: ['q_bench_3x8'], createdAt: '2026-10-01' }, goals: [] };
    const h = await start({ coach }, { openCoach: true });
    await clickEl(h, q(h, 'coach-page-objectifs'));
    await advance(h, 300);
    const txt = q(h, 'lt-goal').textContent;
    expect(txt).toContain('Progresser au volley');
    expect(txt).toMatch(/sur \d+ exercices/);
    expect(txt).not.toMatch(/À mesurer|Pas assez de séances/);
    expect(h.errors).toEqual([]);
  }, 60000);

  it('plan : toucher un autre objectif le met en grand', async () => {
    const coach = { ...(DEMO_STATE.coach || {}), mainGoal: { kind: 'strength', questId: 'q_bench_3x8', target: 100, text: 'Développé couché : 100 kg', createdAt: '2026-10-01' }, goals: [{ kind: 'weight', target: 70, startWeight: 90, text: 'Descendre à 70 kg' }] };
    const h = await start({ coach }, { openCoach: true });
    await clickEl(h, q(h, 'coach-page-objectifs'));
    await advance(h, 300);
    expect(q(h, 'lt-goal').textContent).toContain('Développé couché');
    await clickEl(h, q(h, 'lt-mini'));
    expect(q(h, 'lt-goal').textContent).toContain('Descendre à 70 kg');
    expect(q(h, 'lt-mini').textContent).toContain('Développé couché');
    expect(h.errors).toEqual([]);
  }, 60000);
});
