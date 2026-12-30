// 4.60.3 (Gabin : séance bas du corps avec sauts : box jump impossible à régler (séries, reps, hauteur de la caisse)) ;
// bouton « Égaliser » (presse à cuisses en 11 - 9 - 9 - 9 → la même chose à chaque série).
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id, root) => (root || h.doc).querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const TODAY = '2026-10-21';
const box = { id: 'q_box', catalogId: 'ply_box_jump', name: 'Box Jump', category: 'Jambes', type: 'strength', unit: 'reps', goalMode: 'sets_reps', level: 1, icon: '📦', startValue: 5, currentValue: 5, goalValue: 8, goalSets: 3, goalReps: 5, setDetails: [5, 5, 5],
  history: [{ id: 'b1', date: '2026-10-14', value: 0, sets: 3, reps: 5, setDetails: [5, 5, 5], perfCm: 60, rpe: 7, note: '' }] };
const card = (h, name) => [...h.doc.querySelectorAll('[data-testid="next-ex"]')].find(x => x.textContent.includes(name));
const openPencil = async (h, name) => { const c = card(h, name); if (!byTest(h, 'ex-panel', c) && !c.querySelector('[data-testid^="adj-"]')) await clickEl(h, byTest(h, 'ex-adjust', c)); return card(h, name); };
const plus = (c, id) => c.querySelector(`[data-testid="${id}"]`).parentElement.querySelector('button[aria-label$="plus"]');

describe('régler un exercice de sauts', () => {
  it('jour de pliométrie : box jump, + série, + reps et hauteur de caisse', async () => {
    const st = { ...DEMO_STATE, quests: [...DEMO_STATE.quests, box], coach: { ...(DEMO_STATE.coach || {}), volleyDays: [], dayStyles: Object.fromEntries(['21', '22', '23', '24', '25', '26', '27'].map(d => [`2026-10-${d}`, 'plyo'])) } };
    const h = await launch({ openCoach: true, storage: { rondoudou_save_v1: JSON.stringify(st), rondoudou_local_ts: '1' } });
    open.push(h);
    await advance(h, 300);
    let c = card(h, 'Box Jump');
    expect(c).toBeTruthy();
    c = await openPencil(h, 'Box Jump');
    const sets0 = Number(byTest(h, 'adj-sets', c).textContent);
    await clickEl(h, plus(c, 'adj-sets'));
    c = await openPencil(h, 'Box Jump');
    expect(Number(byTest(h, 'adj-sets', c).textContent)).toBe(sets0 + 1);
    const reps0 = Number(byTest(h, 'adj-reps', c).textContent);
    await clickEl(h, plus(c, 'adj-reps'));
    c = await openPencil(h, 'Box Jump');
    expect(Number(byTest(h, 'adj-reps', c).textContent)).toBe(reps0 + 1);
    expect(byTest(h, 'adj-perf', c).textContent).toBe('60 cm');
    await clickEl(h, plus(c, 'adj-perf'));
    c = await openPencil(h, 'Box Jump');
    expect(byTest(h, 'adj-perf', c).textContent).toBe('65 cm');
    expect(saved(h).quests.find(x => x.id === 'q_box').coachOverride).toMatchObject({ perf: 65, sets: sets0 + 1, repsDelta: 1 });
    expect(h.errors).toEqual([]);
  }, 120000);
  it('« Égaliser » : 9 - 9 - 8 - 9 devient la même chose à chaque série ; option « toujours »', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await advance(h, 300);
    let c = await openPencil(h, 'Développé Couché');
    expect(byTest(h, 'adj-reps', c).textContent).toMatch(/-/);
    await clickEl(h, byTest(h, 'adj-even', c));
    c = await openPencil(h, 'Développé Couché');
    expect(byTest(h, 'adj-reps', c).textContent).toMatch(/^\d+$/);
    expect(byTest(h, 'adj-even', c)).toBeNull();
    // + reps après égalisation : toutes les séries montent ensemble
    const n = Number(byTest(h, 'adj-reps', c).textContent);
    await clickEl(h, plus(c, 'adj-reps'));
    c = await openPencil(h, 'Développé Couché');
    expect(byTest(h, 'adj-reps', c).textContent).toBe(String(n + 1));
    // option pour tous les exercices
    await clickEl(h, byTest(h, 'even-always', c));
    expect(saved(h).coach.evenReps).toBe(true);
    expect(h.errors).toEqual([]);
  }, 120000);
  it('4.60.6 : « Personnaliser » garde les séries et reps des sauts (et des autres exercices) telles quelles', async () => {
    const vert = { ...box, id: 'q_vj', catalogId: 'ply_cmj', name: 'Saut Vertical', history: [{ id: 'v1', date: '2026-10-14', value: 0, sets: 4, reps: 10, setDetails: [10, 10, 10, 10], rpe: 7, note: '' }], goalSets: 4, goalReps: 10, setDetails: [10, 10, 10, 10] };
    const big = { ...box, goalSets: 4, goalReps: 8, setDetails: [8, 8, 8, 8], history: [{ ...box.history[0], sets: 4, reps: 8, setDetails: [8, 8, 8, 8] }] };
    const st = { ...DEMO_STATE, quests: [...DEMO_STATE.quests, big, vert], coach: { ...(DEMO_STATE.coach || {}), volleyDays: [], dayStyles: Object.fromEntries(['21', '22', '23', '24', '25', '26', '27'].map(d => [`2026-10-${d}`, 'plyo'])) } };
    const h = await launch({ openCoach: true, storage: { rondoudou_save_v1: JSON.stringify(st), rondoudou_local_ts: '1' } });
    open.push(h);
    await advance(h, 300);
    const lines = () => Object.fromEntries([...h.doc.querySelectorAll('[data-testid="next-ex"]')].map(x => [x.querySelector('p').textContent.trim(), x.querySelector('[data-testid="ex-line2"]').textContent]));
    const before = lines();
    expect(Object.keys(before).some(k => k.includes('Box Jump'))).toBe(true);
    await clickEl(h, byTest(h, 'plan-start'));
    await advance(h, 300);
    const after = lines();
    for (const k of Object.keys(before)) expect(after[k], k).toBe(before[k]);
    expect(h.errors).toEqual([]);
  }, 120000);
  it('Échanger un exercice ne change pas les autres', async () => {
    const vert = { ...box, id: 'q_vj', catalogId: 'ply_cmj', name: 'Saut Vertical', history: [{ id: 'v1', date: '2026-10-14', value: 0, sets: 4, reps: 10, setDetails: [10, 10, 10, 10], rpe: 7, note: '' }], goalSets: 4, goalReps: 10, setDetails: [10, 10, 10, 10] };
    const big = { ...box, goalSets: 4, goalReps: 8, setDetails: [8, 8, 8, 8], history: [{ ...box.history[0], sets: 4, reps: 8, setDetails: [8, 8, 8, 8] }] };
    const st = { ...DEMO_STATE, quests: [...DEMO_STATE.quests, big, vert], coach: { ...(DEMO_STATE.coach || {}), volleyDays: [], dayStyles: Object.fromEntries(['21', '22', '23', '24', '25', '26', '27'].map(d => [`2026-10-${d}`, 'plyo'])) } };
    const h = await launch({ openCoach: true, storage: { rondoudou_save_v1: JSON.stringify(st), rondoudou_local_ts: '1' } });
    open.push(h);
    await advance(h, 300);
    const lines = () => Object.fromEntries([...h.doc.querySelectorAll('[data-testid="next-ex"]')].map(x => [x.querySelector('p').textContent.trim(), x.querySelector('[data-testid="ex-line2"]').textContent]));
    const before = lines();
    expect(Object.keys(before).some(k => k.includes('Box Jump'))).toBe(true);
    // échanger le DERNIER exercice sans avoir personnalisé la séance : les autres ne bougent pas (4.98.1)
    const rows = [...h.doc.querySelectorAll('[data-testid="next-ex"]')];
    const last = rows[rows.length - 1];
    const gone = last.querySelector('p').textContent.trim();
    await clickEl(h, last.querySelector('[data-testid="ex-adjust"]'));
    await advance(h, 200);
    await clickEl(h, byTest(h, 'ex-swap'));
    await advance(h, 200);
    await clickEl(h, byTest(h, 'swap-pick'));
    await advance(h, 300);
    const after = lines();
    expect(after[gone]).toBeUndefined();
    for (const k of Object.keys(before).filter(x => x !== gone)) expect(after[k], k).toBe(before[k]);
    expect(h.errors).toEqual([]);
  }, 120000);
});
