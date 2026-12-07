// 4.61 : « Mon plan sur plusieurs semaines » (page Objectifs du coach).
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);

describe('mon plan', () => {
  it('objectif projeté, 8 semaines à venir, progression sur 12 semaines', async () => {
    const coach = { ...(DEMO_STATE.coach || {}), mainGoal: { kind: 'strength', questId: 'q_bench_3x8', target: 100, text: 'Développé couché : 100 kg', createdAt: '2026-10-01' } };
    const h = await launch({ openCoach: true, storage: { rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, coach }), rondoudou_local_ts: '1' } });
    open.push(h);
    await clickEl(h, q(h, 'coach-page-objectifs'));
    await advance(h, 300);
    expect(q(h, 'coach-longterm')).toBeTruthy();
    expect(q(h, 'lt-goal').textContent).toMatch(/Développé couché : 100 kg/);
    expect(q(h, 'lt-weeks').children.length).toBe(8);
    expect(h.doc.querySelectorAll('[data-testid="lt-trend"]').length).toBeGreaterThan(0);
    expect(h.errors).toEqual([]);
  }, 120000);
});
