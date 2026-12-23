// Bibliothèque de mouvements (4.69) : filtre Mobilité, recherche, ajout d'un mouvement, liste longue raccourcie, crédit de la licence.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, clickText, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const TIMEOUT = 120000;
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const start = async () => {
  const h = await launch({ storage: { __classic: '1', rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true }) } });
  open.push(h);
  await advance(h, 300);
  return h;
};
const picks = h => [...h.doc.querySelectorAll('[data-testid^="pick-"]')].map(b => b.dataset.testid.slice(5));
const search = async (h, text) => { const i = [...h.doc.querySelectorAll('input[type="search"]')].find(x => /pec deck/.test(x.placeholder)); await setInput(h, i, text); };

describe('bibliothèque de mouvements', () => {
  it('les classiques d’abord, la suite sur demande ; « Mobilité » ; un mouvement de la bibliothèque s’ajoute', async () => {
    const h = await start();
    await clickText(h, 'Nouvel exercice');
    await advance(h, 200);
    const first = picks(h);
    expect(first.length).toBeGreaterThan(100);
    expect(first.findIndex(id => id.startsWith('x_')) === -1 || first.findIndex(id => id.startsWith('x_')) > 150).toBe(true);
    await clickEl(h, byTest(h, 'picker-more'));
    expect(picks(h).length).toBeGreaterThan(first.length);
    await clickEl(h, byTest(h, 'picker-filter-mob'));
    const mob = picks(h);
    expect(mob.length).toBeGreaterThan(30);
    expect(mob.every(id => id.startsWith('x_mob_'))).toBe(true);
    await clickEl(h, byTest(h, 'picker-filter-all'));
    await search(h, 'kettlebell swing');
    expect(picks(h)).toContain('x_kb_swing');
    await clickEl(h, byTest(h, 'pick-x_kb_swing'));
    const form = byTest(h, 'pick-x_kb_swing').closest('form') || h.doc.querySelector('form');
    await clickEl(h, form.querySelector('button[type="submit"]'));
    await advance(h, 400);
    expect(saved(h).quests.some(q => q.catalogId === 'x_kb_swing')).toBe(true);
    expect(h.errors).toEqual([]);
  }, TIMEOUT);

  it('le crédit MoveKit (CC BY 4.0) est affiché dans les mentions légales', async () => {
    const h = await start();
    h.w.dispatchEvent(new h.w.CustomEvent('rondoufit-privacy'));
    await advance(h, 800);
    const t = byTest(h, 'library-credit');
    expect(t && t.textContent).toMatch(/MoveKit.*CC BY 4\.0/);
    expect([...t.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(['https://movekit.com', 'https://creativecommons.org/licenses/by/4.0/']);
  }, TIMEOUT);
});
