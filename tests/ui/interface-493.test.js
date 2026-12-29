// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { clickEl, launch } from './harness.js';
import { stateOf, stateText } from '../../src/components/coach/MuscleBars.jsx';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);

describe('4.93 : muscles allumés, boutons néon, équilibre en trois états', () => {
  it('le rond montre les corps et, dessous, le nom des muscles ; le bouton lance toujours', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    const hero = q(h, 'session-hero');
    expect(hero.querySelectorAll('[data-testid="session-muscles"] [data-testid="body-pic"]').length).toBe(2);
    expect(q(h, 'hero-names').textContent.trim().length).toBeGreaterThan(2);
    expect(hero.contains(q(h, 'hero-names'))).toBe(false);
    await clickEl(h, hero.querySelector('.hero-cta'));
    expect(q(h, 'guided-feel')).toBeTruthy();
    expect(q(h, 'guided-feel').querySelector('[data-key="go"]')).toBeTruthy();
    expect(h.errors).toEqual([]);
  }, 120000);

  it('bonne dose, en cours, oublié', () => {
    const band = { min: 6, good: 10, max: 20 };
    const row = (avg, status, missing = 0) => ({ avg, status, missing, band });
    expect(stateText(row(11, 'good'))).toBe('✓ Bonne dose');
    expect(stateText(row(4, 'low', 6))).toBe('Encore 6 séries');
    expect(stateText(row(9, 'mid', 1))).toBe('Encore 1 série');
    expect(stateText(row(2, 'low', 8))).toBe('Oublié');
    expect(stateOf(row(0, 'low', 10))).toBe('forgot');
  });
});
