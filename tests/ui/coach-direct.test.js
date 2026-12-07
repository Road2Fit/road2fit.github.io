// 4.63 : le coach pendant la séance guidée (puces sans IA, et demande au coach IA qui change la séance en cours).
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, clickText, fakeSupabase, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const waitFor = async (h, fn, tries = 40) => { for (let i = 0; i < tries && !fn(); i++) await advance(h, 100); return fn(); };
const guided = h => JSON.parse(h.w.localStorage.getItem('rondoufit_guided_v1'));

async function startSession(h) {
  await clickEl(h, byTest(h, 'start-today') || byTest(h, 'start-early'));
  if (byTest(h, 'feel-ok')) await clickEl(h, byTest(h, 'feel-ok'));
  if (byTest(h, 'warm-done')) await clickText(h, 'Passer l’échauffement');
}

describe('le coach pendant la séance', () => {
  it('sans IA : « Trop lourd » baisse la charge des séries restantes, « Annuler » la remet', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await startSession(h);
    const g0 = guided(h);
    const it = g0.items[g0.idx];
    await clickEl(h, byTest(h, 'live-coach-open'));
    expect(byTest(h, 'live-coach')).toBeTruthy();
    expect(byTest(h, 'live-input')).toBeNull(); // pas de compte : pas de discussion, mais les boutons marchent
    const btn = byTest(h, 'live-heavy');
    if (btn.disabled) return; // exercice sans charge : rien à baisser
    await clickEl(h, btn);
    await clickEl(h, byTest(h, 'live-apply'));
    const d1 = guided(h).data[it.questId];
    const before = g0.data[it.questId];
    const l0 = (before.loads || [])[0] || before.load || before.assist;
    const l1 = (d1.loads || [])[0] ?? d1.load;
    expect(it.kind === 'load' ? l1 < l0 : (d1.assists || [])[0] > (before.assists || [])[0]).toBe(true);
    await clickEl(h, byTest(h, 'live-undo'));
    expect(JSON.stringify(guided(h).data[it.questId])).toBe(JSON.stringify(before));
    expect(h.errors).toEqual([]);
  }, 120000);

  it('avec le coach IA : « plus que 20 min » → séries restantes réduites et un exercice ajouté', async () => {
    const srv = fakeSupabase();
    const user = srv.addUser('a@x.fr');
    let seen = '';
    srv.ai = async (task, body) => {
      seen = body.context;
      return {
        reply: 'On garde l’essentiel : une série de moins au développé couché, et un peu de gainage à la fin.',
        actions: [
          { type: 'live_sets', label: '', args: '{"questId":"q_bench_3x8","sets":2}' },
          { type: 'live_add', label: '', args: '{"catalogId":"fp_plank","sets":2,"reps":40}' },
        ],
      };
    };
    const h = await launch({
      openCoach: true, fetchImpl: srv.fetch,
      storage: {
        'rondoufit:supabase': JSON.stringify({ url: SUPABASE_URL, anonKey: 'anon-public-key' }),
        'rondoufit:account': JSON.stringify({ session: user.session }),
        'rondoufit:lastUser': user.id,
        rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, aiConsent: true }),
      },
    });
    open.push(h);
    await advance(h, 600);
    await startSession(h);
    expect(guided(h).items.some(x => x.questId === 'q_bench_3x8')).toBe(true);
    await clickEl(h, byTest(h, 'live-coach-open'));
    await clickEl(h, byTest(h, 'live-time'));
    expect(await waitFor(h, () => byTest(h, 'live-apply'))).toBeTruthy();
    expect(seen).toMatch(/SÉANCE EN COURS/);
    expect(byTest(h, 'live-actions').textContent).toMatch(/2 séries restantes/);
    expect(byTest(h, 'live-actions').textContent).toMatch(/Ajouter Gainage/);
    await clickEl(h, byTest(h, 'live-apply'));
    await advance(h, 200);
    const g = guided(h);
    const d = g.data.q_bench_3x8;
    expect(d.reps.filter((_, k) => !d.done[k])).toHaveLength(2);
    expect(g.items[g.items.length - 1].catalogId).toBe('fp_plank');
    expect(byTest(h, 'live-status').textContent).toMatch(/C’est fait/);
    expect(h.errors).toEqual([]);
  }, 120000);
});
