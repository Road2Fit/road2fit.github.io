// 4.65 (Gabin) : « 3 répétitions à 100 kg en squat » et « progresser musculairement dans mon sport », choix d'objectifs rangé.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

describe('objectifs 4.65', () => {
  it('répétitions à une charge, puis objectif sport en plus', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await clickEl(h, byTest(h, 'goal-add'));
    // le choix est rangé par groupes, avec une phrase d'aide
    expect([...byTest(h, 'goal-kind').querySelectorAll('optgroup')].map(o => o.label)).toEqual(['Un exercice', 'Mon corps', 'Ma performance', 'Ma santé']);
    await setInput(h, byTest(h, 'goal-kind'), 'reps');
    expect(byTest(h, 'goal-help').textContent).toContain('100 kg');
    await setInput(h, byTest(h, 'goal-quest'), 'q_squat_3x6');
    await setInput(h, byTest(h, 'goal-target'), '3');
    await setInput(h, byTest(h, 'goal-load'), '100');
    await clickEl(h, byTest(h, 'goal-save'));
    await advance(h, 300);
    expect(saved(h).coach.mainGoal).toMatchObject({ kind: 'reps', questId: 'q_squat_3x6', target: 3, load: 100, text: 'Squat Barre : 3 répétitions à 100 kg' });
    await clickEl(h, h.doc.querySelector('[data-testid="coach-page-reglages"]'));
    expect(byTest(h, 'goal-progress').textContent).toContain('100 kg');
    const before = saved(h).quests.length;
    await clickEl(h, byTest(h, 'goal-extra-add'));
    await setInput(h, byTest(h, 'goal-kind'), 'sport');
    await setInput(h, byTest(h, 'goal-sport'), 'basket');
    await clickEl(h, byTest(h, 'goal-save'));
    await advance(h, 300);
    const s = saved(h);
    expect(s.coach.goals[0]).toMatchObject({ kind: 'sport', sport: 'basket' });
    expect(s.coach.goals[0].text).toMatch(/^Progresser .*basket/);
    expect(s.coach.sport).toBe('basket');
    expect(s.quests.length).toBeGreaterThan(before);
    expect(s.coach.goals[0].questIds.length).toBeGreaterThan(0);
    expect(h.errors).toEqual([]);
  }, 60000);
});
