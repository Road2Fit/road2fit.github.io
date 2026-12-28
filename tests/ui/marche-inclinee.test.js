// 4.69.1 (Gabin) : marche inclinée dictée = distance et pente comptées ; puis corrigée dans le Journal.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, clickText, launch, openDayDetail, pageText, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const marche = h => saved(h).quests.find(q => q.catalogId === 'incline_walk');

describe('marche inclinée', () => {
  it('dictée : 462 kcal à 82,5 kg, distance et pente enregistrées ; correction dans le Journal', async () => {
    const h = await launch({ storage: { __classic: '1', rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, userWeightKg: 82.5 }) } });
    open.push(h);
    await advance(h, 300);
    h.w.dispatchEvent(new h.w.CustomEvent('rondoufit-voice'));
    await advance(h, 400);
    await setInput(h, h.doc.querySelector('textarea'), "j'ai fait 4 km de marche inclinée à 10 % en 60 minutes");
    await advance(h, 400);
    expect(pageText(h)).toMatch(/462 kcal/);
    expect(pageText(h)).toMatch(/4 km en 60 min · 4 km\/h · pente 10 %/);
    await clickText(h, 'Valider toute la séance');
    await advance(h, 500);
    expect(marche(h).history.at(-1)).toMatchObject({ value: 60, distanceKm: 4, elevationM: 400, calories: 462 });
    await clickText(h, 'Journal');
    await openDayDetail(h);
    await advance(h, 400);
    const edit = [...h.doc.querySelectorAll('button')].filter(b => /corriger/i.test(`${b.title} ${b.textContent} ${b.getAttribute('aria-label') || ''}`));
    await clickEl(h, edit.at(-1)); // 4.76 : ordre de réalisation, la marche dictée est la dernière
    await advance(h, 200);
    const slope = h.doc.querySelector('[data-testid="edit-slope"]');
    expect(slope.value).toBe('10');
    await setInput(h, slope, '5');
    await clickText(h, 'Enregistrer la correction');
    await advance(h, 300);
    expect(marche(h).history.at(-1)).toMatchObject({ distanceKm: 4, elevationM: 200, calories: 314 });
    expect(h.errors).toEqual([]);
  }, 120000);
});
