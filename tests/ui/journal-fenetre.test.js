// Journal : toucher un jour ouvre son résumé dans une fenêtre (téléphone), qu'on ferme d'un geste.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, launch } from './harness';
import { DEMO_STATE } from './demo';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, sel) => h.doc.querySelector(sel);

describe('journal : fenêtre du jour', () => {
  it('ouvrir puis fermer le résumé d’un jour', async () => {
    const h = await launch();
    open.push(h);
    await clickEl(h, q(h, '[data-tab="journal"]'));
    await advance(h, 300);
    const day = q(h, '[data-testid^="journal-day-2"]');
    expect(day).toBeTruthy();
    await clickEl(h, day);
    await advance(h, 200);
    const sheet = q(h, '[data-testid="journal-day-sheet"]');
    expect(sheet).toBeTruthy();
    // l'affiche : tout sur un écran, avec Partager ; le détail est à un toucher, et on en revient
    expect(sheet.querySelector('[data-testid="day-card"]')).toBeTruthy();
    expect(sheet.textContent).toContain('Tractions Pronation');
    expect(sheet.textContent).toMatch(/kcal.*séries/);
    expect(sheet.textContent).not.toContain('Corriger cette');
    const shared = [];
    h.w.navigator.canShare = () => true;
    h.w.navigator.share = async d => { shared.push(d.files[0]); };
    await clickEl(h, sheet.querySelector('[data-testid="day-card-share"]'));
    await advance(h, 400);
    expect(shared.map(f => [f.name, f.type])).toEqual([[`road2fit-${day.dataset.testid.slice(12)}.png`, 'image/png']]);
    await clickEl(h, q(h, '[data-testid="day-detail-open"]'));
    expect(q(h, '[data-testid="journal-day-detail"]').textContent).toContain('Séance du');
    expect(q(h, '[data-testid="journal-day-detail"]').textContent).toContain('Corriger');
    await clickEl(h, q(h, '[data-testid="day-detail-back"]'));
    await clickEl(h, q(h, '[data-testid="journal-day-close"]'));
    await advance(h, 200);
    expect(q(h, '[data-testid="journal-day-sheet"]')).toBe(null);
    expect(h.errors).toEqual([]);
  }, 120000);

  it('le prénom est écrit en haut du résumé ; le nom de départ n’est pas un prénom', async () => {
    for (const [heroName, shown] of [['Léa', true], ['', false]]) {
      const h = await launch({ storage: { __classic: '1', rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, heroName }) } });
      open.push(h);
      await clickEl(h, q(h, '[data-tab="journal"]'));
      await advance(h, 300);
      await clickEl(h, q(h, '[data-testid^="journal-day-2"]'));
      await advance(h, 200);
      const words = [...q(h, '[data-testid="journal-day-sheet"] [data-testid="day-card"]').querySelectorAll('text')].map(t => t.textContent);
      expect(words.includes('Léa')).toBe(shown);
      expect(h.errors).toEqual([]);
    }
  }, 120000);
});
