// 4.64 (Gabin : « si je dis ma séance à mon coach, j'aimerais qu'il puisse l'enregistrer ») : la séance racontée dans
// « Parle à ton coach » est enregistrée dans l'historique après « Appliquer », et « Annuler » la retire.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, fakeSupabase, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const waitFor = async (h, fn, tries = 40) => { for (let i = 0; i < tries && !fn(); i++) await advance(h, 100); return fn(); };

describe('noter sa séance en parlant au coach', () => {
  it('« 3 séries de 8 tractions et 12 pompes » : enregistré, puis annulé', async () => {
    const srv = fakeSupabase();
    const set = r => ({ reps: r, kg: 0, assistKg: 0, seconds: 0, kind: 'work' });
    srv.ai = async () => ({ reply: 'Je note : tractions 8-8-8 et 12 pompes.', actions: [{ type: 'log_session', label: 'x', args: JSON.stringify({ date: '', items: [
      { kind: 'strength', questId: 'q_pullups_3x6', catalogId: '', customName: '', sets: [set(8), set(8), set(8)], method: 'straight', durationMin: 0, distanceKm: 0, rpe: 0, note: '' },
      { kind: 'strength', questId: '', catalogId: 'pushups', customName: '', sets: [set(12)], method: 'straight', durationMin: 0, distanceKm: 0, rpe: 0, note: '' },
    ] }) }] });
    const user = srv.addUser('a@x.fr');
    const h = await launch({
      openCoach: true, fetchImpl: srv.fetch,
      storage: {
        __classic: '1',
        'rondoufit:supabase': JSON.stringify({ url: SUPABASE_URL, anonKey: 'anon-public-key' }),
        'rondoufit:account': JSON.stringify({ session: user.session }),
        'rondoufit:lastUser': user.id,
        rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, aiConsent: true }),
      },
    });
    open.push(h);
    await advance(h, 600);
    await clickEl(h, byTest(h, 'coach-chat-open'));
    const before = saved(h).quests.find(q => q.id === 'q_pullups_3x6').history.length;
    await setInput(h, byTest(h, 'coach-chat-input'), "Aujourd'hui j'ai fait 3 séries de 8 tractions et 12 pompes en bonus");
    await clickEl(h, byTest(h, 'coach-chat-send'));
    expect(await waitFor(h, () => byTest(h, 'coach-chat-apply'))).toBeTruthy();
    expect(h.doc.body.textContent).toMatch(/Enregistrer la séance du .*Pompes Classiques \[12 reps\]/);
    await clickEl(h, byTest(h, 'coach-chat-apply'));
    const s = saved(h);
    const pull = s.quests.find(q => q.id === 'q_pullups_3x6');
    expect(pull.history).toHaveLength(before + 1);
    expect(pull.history.at(-1).setDetails).toEqual([8, 8, 8]);
    const push = s.quests.find(q => q.catalogId === 'pushups');
    expect(push.history[0].setDetails).toEqual([12]);
    await clickEl(h, byTest(h, 'coach-changes-open'));
    await clickEl(h, byTest(h, 'coach-change-undo'));
    const u = saved(h);
    expect(u.quests.find(q => q.id === 'q_pullups_3x6').history).toHaveLength(before);
    expect(u.quests.some(q => q.catalogId === 'pushups')).toBe(false);
    expect(h.errors).toEqual([]);
  }, 120000);
});
