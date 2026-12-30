// 5.1.1 : ajouter un exercice n'est pas l'avoir fait (demande de Gabin).
import { afterEach, describe, expect, it } from 'vitest';
import { clickEl, launch, pageText } from './harness';
import { makeQuestFromCatalog } from '../../src/lib/questFactory';
import { applyOnboarding } from '../../src/lib/onboarding';
import { INITIAL_STATE } from '../../src/data/initialState';
import { EXERCISE_CATALOG } from '../../src/data/catalog';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const TODAY = '2026-10-21';
const squat = EXERCISE_CATALOG.find(c => c.id === 'squat');
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

describe('ajouter un exercice sans l’avoir fait', () => {
  it('coach, séance à deux, assistant d’accueil : aucune séance créée, la charge de départ est gardée', () => {
    const q = makeQuestFromCatalog(squat, INITIAL_STATE, TODAY).quest;
    expect(q.history).toEqual([]);
    expect(q.currentValue).toBeGreaterThan(0);
    expect(q.setDetails.length).toBeGreaterThan(0);
    const s = applyOnboarding(INITIAL_STATE, { weightKg: '70', exercises: [{ catalogId: 'squat' }] }, TODAY);
    expect(s.quests.length).toBe(1);
    expect(s.quests[0].history).toEqual([]);
  });

  it('formulaire « nouvel exercice » : rien au journal ; un ancien « Point de départ » n’y compte plus', async () => {
    const old = { ...makeQuestFromCatalog(squat, INITIAL_STATE, TODAY).quest, history: [{ id: 'h1', date: TODAY, value: 40, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 7, calories: 50, note: 'Point de départ — Niveau 1 (Squat)' }] };
    const h = await launch({ empty: true, storage: { rondoudou_save_v1: JSON.stringify({ onboarded: true, xp: 0, quests: [old], weightHistory: [] }) } });
    open.push(h);
    await clickEl(h, h.doc.querySelector('[data-testid="quick-add"]') || [...h.doc.querySelectorAll('button')].find(b => /Ajouter/.test(b.getAttribute('aria-label') || '')));
    await clickEl(h, [...h.doc.querySelectorAll('button')].find(b => /exercice/i.test(b.textContent) && /nouve|ajouter|créer/i.test(b.textContent)));
    const form = [...h.doc.querySelectorAll('form')].pop();
    await clickEl(h, form.querySelector('button[type="submit"]'));
    const st = saved(h);
    expect(st.quests.length).toBe(2);
    expect(st.quests[0].history).toEqual([]);
    // sa fiche ne dit pas « réussi »
    await clickEl(h, h.doc.querySelector('[data-tab="quests"]'));
    await clickEl(h, [...h.doc.querySelectorAll('[data-testid="quest-now"]')].pop().closest('button'));
    expect(h.doc.querySelector('.quest-poster')).toBeTruthy();
    expect(h.doc.querySelector('[data-testid="quest-left"]')).toBeNull();
    expect(h.doc.querySelector('.qp-set[data-on]')).toBeNull();
    await clickEl(h, h.doc.querySelector('[data-tab="journal"]'));
    expect(pageText(h)).not.toContain('Point de départ');
    expect(h.doc.querySelectorAll('[data-testid^="journal-day-2"]').length).toBe(0);
    expect(h.errors).toEqual([]);
  }, 60000);
});
