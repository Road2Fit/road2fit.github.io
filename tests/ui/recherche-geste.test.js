// 4.74 (Gabin) : « trouve-moi les exercices optimaux pour le tir au foot » : recherche, programme, ajout, animation demandée, annulation.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, fakeSupabase, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const all = (h, id) => [...h.doc.querySelectorAll(`[data-testid="${id}"]`)];
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const waitFor = async (h, fn, tries = 60) => { for (let i = 0; i < tries && !fn(); i++) await advance(h, 100); return fn(); };
const FICHE = { name: 'Tir à la poulie basse', category: 'Jambes', muscle: 'Quadriceps', muscle2: '', unit: 'kg', timed: false, equip: 'Poulie', like: 'squat', start: 5, goal: 15, sets: 3, reps: 10, icon: '⚽', how: 'Tire la jambe devant.', caution: '', move: 'Debout.' };

async function start(srv) {
  const user = srv.addUser('a@x.fr');
  const h = await launch({
    openCoach: true, fetchImpl: srv.fetch,
    storage: {
      __classic: '1',
      'rondoufit:supabase': JSON.stringify({ url: SUPABASE_URL, anonKey: 'anon-public-key' }),
      'rondoufit:account': JSON.stringify({ session: user.session }), 'rondoufit:lastUser': user.id,
      rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, aiConsent: true }),
    },
  });
  open.push(h);
  await advance(h, 600);
  await clickEl(h, byTest(h, 'coach-chat-open'));
  await setInput(h, byTest(h, 'coach-chat-input'), 'Trouve-moi les exercices optimaux pour le tir au foot');
  await clickEl(h, byTest(h, 'coach-chat-send'));
  return h;
}
const server = (over = {}) => {
  const srv = fakeSupabase();
  const seen = [];
  srv.ai = async (task, body) => {
    seen.push([task, body]);
    if (task === 'coach') return { reply: 'Je cherche.', actions: [{ type: 'research', label: '', args: '{"activity":"football","gesture":"tir puissant","sport":"football"}' }] };
    if (task === 'research') return over.research || { title: 'Tir au football', summary: 'Peu d’études.', caution: '', exercises: [{ catalogId: 'fp_bulgarian', role: 'strength', why: 'Jambe d’appui.' }, { name: FICHE.name, draft: JSON.stringify(FICHE), sig: 'ok', role: 'speed', why: 'Même geste.' }], sources: [{ title: 'Étude tir', url: 'https://exemple.org/tir', finding: 'Vu.' }] };
    if (task === 'save_exercises') return { items: [over.save || { id: 'ai_tir_poulie', exercise: FICHE }] };
    throw new Error(task);
  };
  return { srv, seen };
};

describe('le coach cherche les exercices d’un geste', () => {
  it('programme et pages affichés, rien changé avant « Appliquer », puis exercices, objectif et animation demandée ; Annuler remet tout', async () => {
    const { srv, seen } = server();
    const h = await start(srv);
    const before = saved(h).quests.length;
    await waitFor(h, () => byTest(h, 'coach-chat-sources'));
    expect(byTest(h, 'coach-chat-sources').textContent).toContain('Étude tir');
    expect(all(h, 'coach-chat-reply').at(-1).textContent).toContain('Tir à la poulie basse (nouveau)');
    expect(seen.map(x => x[0])).toEqual(['coach', 'research']);
    expect(saved(h).quests.length).toBe(before);
    await clickEl(h, byTest(h, 'coach-chat-apply'));
    await waitFor(h, () => saved(h).quests.some(q => q.catalogId === 'ai_tir_poulie'));
    const s = saved(h);
    expect(s.quests.some(q => q.catalogId === 'fp_bulgarian')).toBe(true);
    expect(JSON.stringify([s.coach.mainGoal, s.coach.goals])).toContain('Tir au football');
    expect(all(h, 'coach-chat-note').map(x => x.textContent).join()).toContain('Animation demandée pour : Tir à la poulie basse');
    h.w.dispatchEvent(new h.w.CustomEvent('rondoufit-movement', { detail: { catalogId: 'ai_tir_poulie', name: FICHE.name } }));
    await waitFor(h, () => byTest(h, 'anim-asked'));
    expect(byTest(h, 'anim-asked').textContent).toContain('Animation demandée');
    await clickEl(h, byTest(h, 'coach-chat-undo'));
    expect(saved(h).quests.length).toBe(before);
    expect(h.errors).toEqual([]);
  }, 120000);
  it('fenêtre fermée pendant la recherche : le résultat attend dans la discussion ; coupure à « Appliquer » : rien n’est perdu, on réessaie', async () => {
    const { srv } = server();
    const ai = srv.ai; let free; const gate = new Promise(r => { free = r; }); let cut = true;
    srv.ai = async (task, body) => {
      if (task === 'research') await gate;
      if (task === 'save_exercises' && cut) { cut = false; return { items: [{ error: 'server' }] }; }
      return ai(task, body);
    };
    const h = await start(srv);
    await waitFor(h, () => h.doc.body.textContent.includes('cherche les meilleurs exercices sur internet'));
    await clickEl(h, h.doc.querySelector('[role="dialog"] [aria-label="Fermer"]'));
    expect(byTest(h, 'coach-chat')).toBeFalsy();
    free();
    await waitFor(h, () => (h.w.localStorage.getItem('rondoufit:aiChat') || '').includes('gesture_program'));
    await clickEl(h, byTest(h, 'coach-chat-open'));
    const before = saved(h).quests.length;
    await clickEl(h, byTest(h, 'coach-chat-apply'));
    await waitFor(h, () => byTest(h, 'coach-chat-retry'));
    expect(saved(h).quests.length).toBe(before);
    await clickEl(h, byTest(h, 'coach-chat-apply'));
    await waitFor(h, () => saved(h).quests.some(q => q.catalogId === 'ai_tir_poulie'));
    expect(byTest(h, 'coach-chat-undo')).toBeTruthy();
    expect(h.errors).toEqual([]);
  }, 120000);
  it('rien de solide : il le dit, sans rien proposer ; limite atteinte : le reste du programme est quand même ajouté', async () => {
    const a = server({ research: { title: '', summary: 'Je n’ai rien trouvé de fiable.', caution: '', exercises: [], sources: [] } });
    const h = await start(a.srv);
    await waitFor(h, () => h.doc.body.textContent.includes('rien trouvé de fiable'));
    expect(byTest(h, 'coach-chat-apply')).toBeFalsy();
    const b = server({ save: { error: 'exercise_limit' } });
    const g = await start(b.srv);
    await waitFor(g, () => byTest(g, 'coach-chat-apply'));
    await clickEl(g, byTest(g, 'coach-chat-apply'));
    await waitFor(g, () => saved(g).quests.some(q => q.catalogId === 'fp_bulgarian'));
    expect(saved(g).quests.some(q => q.name === FICHE.name)).toBe(false);
    expect(all(g, 'coach-chat-note').map(x => x.textContent).join()).toContain('limite de 10');
  }, 120000);
});
