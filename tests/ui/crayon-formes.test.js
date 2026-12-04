// 4.60.6 (Gabin : « tractions en repos-pause : j'appuie sur moins et ça augmente ») : avec une forme de séries (mini-séries,
// dégressives…), les boutons du crayon règlent les séries et reps PRINCIPALES.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id, root) => (root || h.doc).querySelector(`[data-testid="${id}"]`);
const many = n => Array.from({ length: n }, (_, i) => ({ id: `hx${i}`, date: `2026-09-${String(10 + i).padStart(2, '0')}`, value: 40, sets: 3, reps: 8, setDetails: [8, 8, 8], rpe: 8 }));
const card = (h, name) => [...h.doc.querySelectorAll('[data-testid="next-ex"]')].find(x => x.textContent.includes(name));
const openPencil = async (h, name) => { const c = card(h, name); if (!c.querySelector('[data-testid^="adj-"]')) await clickEl(h, byTest(h, 'ex-adjust', c)); return card(h, name); };
const btn = (c, id, which) => c.querySelector(`[data-testid="${id}"]`).parentElement.querySelector(`button[aria-label$="${which}"]`);

describe('crayon avec une forme de séries', () => {
  it('repos-pause : « moins » baisse les séries et les reps principales (les mini-séries suivent)', async () => {
    const quests = DEMO_STATE.quests.map(q => (q.id === 'q_bench_3x8' ? { ...q, coachMethod: 'rest_pause', history: [...many(8), ...q.history] } : q));
    const h = await launch({ openCoach: true, storage: { rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, quests }) } });
    open.push(h);
    await advance(h, 300);
    let c = await openPencil(h, 'Développé Couché');
    expect(byTest(h, 'method-chip', c).textContent).toMatch(/pos-pause|Repos/i);
    const sets0 = Number(byTest(h, 'adj-sets', c).textContent);
    const reps0 = Number(byTest(h, 'adj-reps', c).textContent.split(' - ')[0]);
    await clickEl(h, btn(c, 'adj-sets', 'moins'));
    c = await openPencil(h, 'Développé Couché');
    expect(Number(byTest(h, 'adj-sets', c).textContent)).toBe(sets0 - 1);
    await clickEl(h, btn(c, 'adj-reps', 'moins'));
    c = await openPencil(h, 'Développé Couché');
    expect(Number(byTest(h, 'adj-reps', c).textContent.split(' - ')[0])).toBe(reps0 - 1);
    expect(byTest(h, 'method-chip', c).textContent).toMatch(/pos-pause|Repos/i); // la forme reste
    expect(h.errors).toEqual([]);
  }, 120000);
});
