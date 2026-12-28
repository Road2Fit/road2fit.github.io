// 4.75 (Gabin) : la séance guidée mesure sa durée réelle ; l'estimation suit le rythme de la personne.
import { afterEach, describe, expect, it } from 'vitest';
import { clickEl, clickText, findByText, launch, runGuided } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const current = h => q(h, 'guided-set').querySelector('h2').textContent;
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

describe('durée réelle de la séance guidée', () => {
  it('séance lente : mesurée, dite au bilan, puis expliquée dans les réglages', async () => {
    const h = await launch();
    open.push(h);
    await clickEl(h, h.doc.querySelector('[data-tab="coach"]'));
    const [b] = [...findByText(h, 'Lancer la séance guidée'), ...findByText(h, 'Lancer cette séance guidée maintenant')];
    await clickText(h, b.textContent.trim().slice(0, 30));
    // l'horloge de l'appli avance de 5 min avant chaque « Série faite »
    const real = h.w.Date.now.bind(h.w.Date); let plus = 0;
    h.w.Date.now = () => real() + plus;
    let sets = 0; const order = [];
    await runGuided(h, { onScreen: async () => { if (q(h, 'set-done')) { plus += 5 * 60000; sets++; const n = current(h); if (!order.includes(n)) order.push(n); } } });
    const end = q(h, 'guided-finish') || findByText(h, 'Enregistrer la séance', 'button')[0];
    await clickEl(h, end);
    // 4.76 : chaque exercice garde l'heure de sa 1re série ; l'affiche du jour les montre dans cet ordre
    const day = saved(h).quests.flatMap(x => x.history.filter(e => e.at).map(e => ({ at: e.at, name: x.name }))).sort((x, y) => x.at - y.at);
    expect(day.length).toBeGreaterThan(1);
    expect(day.map(x => x.name)).toEqual(order);
    const [t] = saved(h).sessionTimes;
    expect(saved(h).sessionTimes).toHaveLength(1);
    expect(t.min).toBeGreaterThanOrEqual(sets * 5 - 2);
    expect(t.set).toBeGreaterThan(1.2);
    expect(q(h, 'recap-est').textContent).toContain(String(t.est));
    await clickText(h, 'Super, merci coach').catch(() => {});
    expect(h.errors).toEqual([]);
  }, 120000);
});
