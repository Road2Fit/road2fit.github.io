// 5.7 (Gabin : « qu'il autocritique ce qu'il propose, qu'il modifie, qu'il se le note ») : relecture de la séance, de bout en bout.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, clickText, fakeSupabase, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const t = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const until = async (h, f) => { for (let i = 0; i < 120; i++) { const x = f(); if (x) return x; await advance(h, 250); } return null; };
const start = async (ai, coach = {}, extra = {}) => {
  const srv = fakeSupabase();
  const user = srv.addUser('a@x.fr');
  const calls = [];
  srv.ai = async (task, body) => { calls.push({ task, body }); return ai(body); };
  const h = await launch({ openCoach: true, fetchImpl: srv.fetch, storage: {
    'rondoufit:supabase': JSON.stringify({ url: SUPABASE_URL, anonKey: 'anon-public-key' }),
    'rondoufit:account': JSON.stringify({ session: user.session }), 'rondoufit:lastUser': user.id,
    rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, aiConsent: true, ...extra, coach: { ...DEMO_STATE.coach, aiReview: true, ...coach } }),
  } });
  open.push(h);
  await advance(h, 600);
  return { h, reviews: () => calls.filter(c => c.task === 'review') };
};
const show = async h => { await clickEl(h, h.doc.querySelector('button[aria-label="Voir et modifier la prochaine séance"]')); await advance(h, 900); };
const firstId = body => /^- (\S+) \|/m.exec(body.facts)[1];
const answer = body => ({ analysis: ['a'], verdict: 'Bonne séance, une retouche.', points: ['Ta semaine est déjà bien remplie.'], changes: [{ type: 'set', questId: firstId(body), newQuestId: '', sets: 2, reps: 0, load: 0, why: 'Deux séries suffisent ici.' }], ideas: [], learn: ['Deux séries passent mieux le dimanche.'], forget: [] });

describe('relecture de la séance par le coach IA', () => {
  it('une seule demande ; corrigée, expliquée, mémorisée ; annulable', async () => {
    const { h, reviews } = await start(answer);
    await show(h);
    expect(await until(h, () => /Relue/.test((t(h, 'review-line') || {}).textContent || ''))).toBeTruthy();
    expect(reviews()).toHaveLength(1);
    const c = saved(h).coach;
    const key = Object.keys(c.reviews)[0];
    expect(c.reviews[key].changes).toHaveLength(1);
    expect(c.insights.map(i => i.text)).toEqual(['Deux séries passent mieux le dimanche.']);
    await clickEl(h, t(h, 'coach-rating').querySelector('button'));
    expect(t(h, 'review-verdict').textContent).toMatch(/une retouche/);
    expect(t(h, 'review-changes').textContent).toMatch(/2 × .*Deux séries suffisent/);
    await clickEl(h, t(h, 'review-undo'));
    expect(saved(h).coach.reviews[key].off).toBe(true);
    expect(t(h, 'review-changes')).toBeNull();
    await clickEl(h, t(h, 'review-undo'));
    expect(t(h, 'review-changes')).toBeTruthy();
    // « Modifier les exercices » garde la séance corrigée, sans nouvelle demande
    const lines = () => [...h.doc.querySelectorAll('[data-testid="ex-line2"]')].map(x => x.textContent);
    const before = lines();
    await clickText(h, 'Modifier les exercices');
    expect(lines()).toEqual(before);
    await advance(h, 5000);
    expect(reviews()).toHaveLength(1);
    expect(h.errors).toEqual([]);
  }, 120000);

  it('séance modifiée : l’avis est demandé au bouton, rien ne change avant « Appliquer »', async () => {
    const { h, reviews } = await start(answer, { aiReview: true });
    await show(h);
    await until(h, () => reviews().length === 1);
    await until(h, () => saved(h).coach.reviews);
    await clickEl(h, t(h, 'coach-rating').querySelector('button'));
    await clickEl(h, t(h, 'review-undo')); // repart de la séance sans correction
    await clickText(h, 'Modifier les exercices');
    const plan = JSON.stringify(saved(h).coach.plan);
    await clickEl(h, t(h, 'review-ask'));
    expect(await until(h, () => t(h, 'review-apply'))).toBeTruthy();
    expect(reviews()).toHaveLength(2);
    expect(JSON.stringify(saved(h).coach.plan)).toBe(plan);
    await clickEl(h, t(h, 'review-apply'));
    expect(JSON.stringify(saved(h).coach.plan)).not.toBe(plan);
    expect(t(h, 'review-apply')).toBeNull();
    expect(h.errors).toEqual([]);
  }, 120000);

  it('coupée dans les réglages, ou panne du coach IA : la séance reste celle de l’appli, sans erreur', async () => {
    const a = await start(answer, { aiReview: false });
    await show(a.h);
    await advance(a.h, 5000);
    expect(a.reviews()).toHaveLength(0);
    const b = await start(() => { throw new Error('panne'); });
    await show(b.h);
    await advance(b.h, 5000);
    expect(b.h.doc.querySelectorAll('[data-testid="next-ex"]').length).toBeGreaterThan(1);
    expect(Object.values(saved(b.h).coach.reviews)).toEqual([{ tries: 1 }]); // comptée, pour ne pas recommencer à chaque ouverture
    expect(b.reviews().length).toBeLessThanOrEqual(1);
    expect(b.h.errors).toEqual([]);
  }, 120000);

  it('accepté avant la 5.7 : aucune demande sans « D’accord »', async () => {
    const { h, reviews } = await start(answer, { aiReview: undefined });
    await show(h);
    await advance(h, 5000);
    expect(reviews()).toHaveLength(0);
    await clickEl(h, t(h, 'ai-review-yes'));
    expect(t(h, 'ai-review-notice')).toBeNull();
    await until(h, () => reviews().length === 1);
    expect(reviews()).toHaveLength(1);
  }, 120000);

  it('déconnexion ou autre compte pendant l’attente : la réponse est jetée', async () => {
    for (const change of [h => h.w.localStorage.removeItem('rondoufit:account'), h => h.w.localStorage.setItem('rondoufit:lastUser', 'autre')]) {
      let free; const wait = new Promise(r => { free = r; });
      const { h, reviews } = await start(async body => { await wait; return answer(body); });
      await show(h);
      await until(h, () => reviews().length === 1);
      change(h);
      free();
      await advance(h, 1500);
      const c = saved(h).coach;
      expect(c.insights || []).toEqual([]);
      expect(Object.values(c.reviews || {}).every(r => !r.changes)).toBe(true);
    }
  }, 120000);

  it('5.8 : règle retenue et visible ; situation déjà connue = aucune demande, sauf au bouton', async () => {
    const one = await start(answer);
    await show(one.h);
    await until(one.h, () => (saved(one.h).coach.lessons || []).length);
    const c = saved(one.h).coach;
    expect(c.lessons).toMatchObject([{ kind: 'sets', sets: 2 }]);
    await clickEl(one.h, t(one.h, 'coach-rating').querySelector('button'));
    await clickEl(one.h, t(one.h, 'review-undo'));
    expect(saved(one.h).coach.lessons[0].off).toBe(true);
    // même situation, déjà approuvée : l'IA n'est pas rappelée
    const known = { reviewLog: Object.fromEntries(Object.entries(c.reviewLog).map(([k, v]) => [k, { ...v, clean: true }])) };
    const two = await start(answer, known);
    await show(two.h);
    await advance(two.h, 5000);
    expect(two.reviews()).toHaveLength(0);
    await clickEl(two.h, t(two.h, 'coach-rating').querySelector('button'));
    await clickEl(two.h, t(two.h, 'review-ask'));
    expect(await until(two.h, () => two.reviews().length === 1)).toBeTruthy();
    expect(await until(two.h, () => t(two.h, 'review-changes'))).toBeTruthy();
    expect([...one.h.errors, ...two.h.errors]).toEqual([]);
  }, 120000);
});
