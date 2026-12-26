// 4.70 (Gabin) : un circuit dicté s'affiche comme un circuit, puis dans le Journal.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickText, launch, openDayDetail, pageText, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });

describe('circuit dicté', () => {
  it('5 tours : aperçu, enregistrement, Journal', async () => {
    const h = await launch({ storage: { __classic: '1', rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true }) } });
    open.push(h);
    await advance(h, 300);
    h.w.dispatchEvent(new h.w.CustomEvent('rondoufit-voice'));
    await advance(h, 400);
    await setInput(h, h.doc.querySelector('textarea'), "j'ai fait un circuit où je l'ai fait 5 fois 10 pompes, 5 tractions, 5 dips, 15 secondes de dead hang, 10 relevés de jambes");
    await advance(h, 400);
    expect(h.doc.querySelector('[data-testid="circuit-tag"]').textContent).toMatch(/Circuit 5 tours : 10 Pompes.* \+ 5 Tractions.* \+ 5 Dips.* \+ 15 s Suspension à la Barre \+ 10 Relevé/);
    await clickText(h, 'Valider toute la séance');
    await advance(h, 500);
    const quests = JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1')).quests;
    const made = quests.flatMap(q => q.history || []).filter(e => e.circuit);
    expect(made).toHaveLength(5);
    expect(new Set(made.map(e => e.circuit.id)).size).toBe(1);
    expect(made.every(e => e.setDetails.length === 5)).toBe(true);
    await clickText(h, 'Journal');
    await openDayDetail(h);
    await advance(h, 400);
    expect(pageText(h)).toMatch(/Circuit 5 tours : 10 Pompes.* \+ 5 Tractions.* \+ 5 Dips/);
    expect(h.errors).toEqual([]);
  }, 120000);
});
