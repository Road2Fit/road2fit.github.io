// 5.9 : Coach → Réglages en tuiles (design D1) : une fenêtre par réglage, « Ma semaine » jour par jour.
import { afterEach, describe, expect, it } from 'vitest';
import { clickEl, launch } from './harness.js';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const coach = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1')).coach;
const IDS = ['semaine', 'objectif', 'corps', 'douleurs', 'niveau', 'lieu', 'style', 'sauts', 'cardio', 'competitions', 'rappels', 'ia', 'programme'];

describe('réglages du coach en tuiles', () => {
  it('chaque tuile ouvre sa fenêtre, et une seule', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await clickEl(h, q(h, 'coach-page-reglages'));
    for (const id of IDS) {
      await clickEl(h, q(h, `cset-${id}`));
      expect(q(h, 'cset-sheet').className, id).toContain('fixed');
      expect(IDS.filter(x => q(h, `cset-panel-${x}`).className !== 'hidden')).toEqual([id]);
      expect(q(h, `cset-panel-${id}`).textContent.trim().length, id).toBeGreaterThan(10);
      await clickEl(h, q(h, 'cset-sheet').querySelector('button[aria-label="Fermer"]'));
      expect(q(h, 'cset-sheet').className).toBe('hidden');
    }
    expect(h.errors).toEqual([]);
  }, 120000);

  it('« Ma semaine » : salle, sport et repos, durée, nombre de séances', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await clickEl(h, q(h, 'coach-page-reglages'));
    await clickEl(h, q(h, 'cset-semaine'));
    await clickEl(h, q(h, 'wk-day-6'));
    if (q(h, 'wk-rest').getAttribute('aria-pressed') !== 'true') await clickEl(h, q(h, 'wk-rest'));
    await clickEl(h, q(h, 'wk-gym'));
    expect(coach(h).gymSlots[6]).toEqual({ start: '18:00', end: '19:30' });
    await clickEl(h, q(h, 'wk-sport'));
    expect(coach(h).volleyDays).toContain(6);
    expect(coach(h).gymSlots[6]).toBeTruthy(); // un jour peut avoir les deux
    await clickEl(h, q(h, 'wk-rest'));
    expect(coach(h).gymSlots[6]).toBeUndefined();
    expect(coach(h).volleyDays).not.toContain(6);
    await clickEl(h, [...q(h, 'wk-count').querySelectorAll('button')].find(b => b.textContent === '4'));
    expect(coach(h).sessionsPerWeek).toBe(4);
    const longer = q(h, 'wk-minutes').querySelector('[aria-label="Plus long"]');
    for (let i = 0; i < 5 && !longer.disabled; i++) await clickEl(h, longer);
    expect(coach(h).sessionMinutes).toBe(90);
    await clickEl(h, q(h, 'split-trio'));
    expect(coach(h)).toMatchObject({ splitMode: 'trio', sessionsPerWeek: 3 });
    expect(q(h, 'cset-semaine').textContent).toContain('3 séances · 90 min');
    expect(h.errors).toEqual([]);
  }, 120000);
});
