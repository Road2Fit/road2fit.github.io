// 4.62 : aperçu avant / après d'une proposition du coach IA, vérification après « Appliquer », journal des changements.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, fakeSupabase, launch, setInput } from './harness';
import { compareSessions, verifyActions } from '../../src/coach/sessionDiff';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const waitFor = async (h, fn, tries = 40) => { for (let i = 0; i < tries && !fn(); i++) await advance(h, 100); return fn(); };

async function logIn(srv) {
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
  return h;
}

describe('aperçu, vérification et journal', () => {
  it('accueil : le coach en personne dit la prochaine séance ; la discussion gardée se rouvre (4.88)', async () => {
    const srv = fakeSupabase();
    srv.ai = async () => ({ reply: 'Bien reçu.', actions: [] });
    const h = await logIn(srv);
    expect(byTest(h, 'coach-hello').textContent).toMatch(/^Salut.* On change quelque chose \?$/);
    await setInput(h, byTest(h, 'coach-chat-input'), 'Bonjour');
    await clickEl(h, byTest(h, 'coach-chat-send'));
    expect(await waitFor(h, () => byTest(h, 'coach-chat-reply'))).toBeTruthy();
    expect(byTest(h, 'coach-hero')).toBeNull();
    await clickEl(h, h.doc.querySelector('[role="dialog"] [aria-label="Fermer"]'));
    await clickEl(h, byTest(h, 'coach-chat-open'));
    expect(byTest(h, 'coach-hero')).toBeTruthy();
    await clickEl(h, byTest(h, 'coach-chat-resume'));
    expect(byTest(h, 'coach-chat-log').textContent).toContain('Bien reçu.');
    expect(h.errors).toEqual([]);
  }, 120000);

  it('comparaison pour les images : ajouté, changé, retiré, pareil, durée', () => {
    const v = (min, items) => ({ date: '2026-12-30', min, items: items.map(([id, line]) => ({ id, name: id, catalogId: id, line })) });
    const c = compareSessions(v(56, [['a', '4 × 8'], ['b', '3 × 5'], ['c', '3 × 10']]), v(40, [['a', '3 × 8'], ['b', '3 × 5'], ['d', '3 × 12']]));
    expect(c.min).toEqual([56, 40]);
    expect(c.date).toBeNull();
    expect(c.rows.map(r => `${r.id}:${r.kind}`)).toEqual(['a:changed', 'b:same', 'd:added', 'c:removed']);
    expect(compareSessions(v(40, [['a', '3 × 8']]), null).rows[0].kind).toBe('removed');
  });

  it('« développé couché en 6-6-6-6 » : aperçu, appliqué et vérifié, journal, annuler', async () => {
    const srv = fakeSupabase();
    srv.ai = async () => ({ reply: 'D’accord, 4 séries de 6.', actions: [{ type: 'adjust', label: 'Développé couché : 6, 6, 6, 6', args: '{"questId":"q_bench_3x8","reps":[6,6,6,6]}' }] });
    const h = await logIn(srv);
    await setInput(h, byTest(h, 'coach-chat-input'), 'Mets mon développé couché en 6-6-6-6');
    await clickEl(h, byTest(h, 'coach-chat-send'));
    expect(await waitFor(h, () => byTest(h, 'coach-chat-apply'))).toBeTruthy();
    // aperçu : la ligne du développé couché change, avant d'appliquer
    expect(byTest(h, 'preview-changed').textContent).toMatch(/Développé Couché Barre.* → 4 × 6/);
    // la même proposition attend au bout de la route des changements
    await clickEl(h, byTest(h, 'coach-changes-open'));
    expect(byTest(h, 'coach-change-waiting').textContent).toMatch(/À valider/);
    await clickEl(h, byTest(h, 'coach-change-waiting').querySelector('button'));
    await clickEl(h, byTest(h, 'coach-chat-apply'));
    expect(byTest(h, 'coach-chat-check').textContent).toMatch(/✓ Développé Couché Barre : 4 × 6/);
    expect(byTest(h, 'coach-chat-check-bad')).toBeNull();
    expect(saved(h).quests.find(q => q.id === 'q_bench_3x8').coachOverride.reps).toEqual([6, 6, 6, 6]);
    // journal des changements, annulable
    await clickEl(h, byTest(h, 'coach-changes-open'));
    expect(byTest(h, 'coach-change').textContent).toMatch(/6, 6, 6, 6/);
    await clickEl(h, byTest(h, 'coach-change-undo'));
    expect(saved(h).quests.find(q => q.id === 'q_bench_3x8').coachOverride).toBeUndefined();
    expect(byTest(h, 'coach-change').textContent).toMatch(/Annulé/);
    expect(h.errors).toEqual([]);
  }, 120000);

  it('vérification : une demande qui ne se voit pas dans la séance est signalée', () => {
    // séance avec une forme imposée qui écraserait les reps : simulée par un état « après » sans le réglage
    const st = { ...DEMO_STATE };
    const res = verifyActions(st, st, [{ type: 'adjust', args: { questId: 'q_bench_3x8', reps: [6, 6, 6, 6] } }], '2026-10-21');
    expect(res[0].ok).toBe(false);
    expect(res[0].text).toMatch(/reps demandées 6-6-6-6/);
  });
});
