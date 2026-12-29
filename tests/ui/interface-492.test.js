// 4.92 : réglages de la séance en lignes (P18), messages d'un seul style (P19), ouverture (P20).
import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { clickEl, launch, setInput } from './harness';
import { LIT_MS, splashWait } from '../../src/lib/splash';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

describe('interface 4.92', () => {
  it('une ligne par réglage ; le jour se change sans perdre la séance', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await clickEl(h, q(h, 'coach-page-seance'));
    const theme = q(h, 'day-theme-row-theme');
    expect(theme.textContent).toContain('Auto');
    expect(theme.getAttribute('aria-expanded')).toBe('false');
    await clickEl(h, theme);
    expect(theme.getAttribute('aria-expanded')).toBe('true');
    await clickEl(h, q(h, 'day-theme-PUSH'));
    expect(q(h, 'day-theme-row-theme').textContent).toContain('Push');
    const count = h.doc.querySelectorAll('[data-testid="next-ex"]').length;
    const input = q(h, 'plan-date');
    const d = new Date(input.min + 'T12:00:00'); d.setDate(d.getDate() + 9);
    const iso = d.toISOString().slice(0, 10);
    // une date passée ne change rien
    await setInput(h, q(h, 'plan-date'), '2001-01-01');
    expect(saved(h).coach.plan || null).toBe(null);
    await setInput(h, q(h, 'plan-date'), iso);
    expect(saved(h).coach.plan.date).toBe(iso);
    expect(h.doc.querySelectorAll('[data-testid="next-ex"]').length).toBe(count);
    expect(h.doc.querySelectorAll('[data-testid="plan-date"]').length).toBe(1);
    expect(h.errors).toEqual([]);
  }, 120000);

  it('le néon s’allume puis laisse la place, jamais plus longtemps', () => {
    expect(splashWait(0)).toBe(LIT_MS);
    expect(splashWait(LIT_MS + 500)).toBe(0);
    expect(splashWait(undefined)).toBe(LIT_MS);
    const html = fs.readFileSync('index.html', 'utf8');
    expect(html).toContain('id="splash"');
    expect(html).toMatch(/splash-end \.3s 6s forwards/);
    expect(html).toMatch(/pointer-events: none/);
  });
});
