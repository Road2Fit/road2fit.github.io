// 4.80 (suite) : muscles, carte, trophées, route du mois, étape franchie, calories, pesée, affiches et bravos des amis.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, clickText, fakeSupabase, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const T = 120000;
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const start = async (extra = {}) => { const h = await launch({ storage: { __classic: '1', rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, ...extra }) } }); open.push(h); await advance(h, 500); return h; };

describe('4.80 : la route', () => {
  it('profil → carte (les 4 notes, l’aide), puis trophées en route avec le détail au toucher', async () => {
    const h = await start();
    await clickEl(h, q(h, 'profile-button'));
    expect(q(h, 'profile-hero')).toBeTruthy();
    expect(q(h, 'profile-figures')).toBeTruthy();
    await clickEl(h, q(h, 'profile-card'));
    await advance(h, 300);
    expect(q(h, 'player-card')).toBeTruthy();
    expect(q(h, 'player-card-share')).toBeTruthy();
    // 4.85 : la posture se choisit sous la carte et reste enregistrée
    expect(h.doc.querySelectorAll('[data-testid^="card-pose-"]')).toHaveLength(11);
    expect(q(h, 'card-pose-base').getAttribute('aria-checked')).toBe('true');
    await clickEl(h, q(h, 'card-pose-biceps'));
    await advance(h, 1000);
    expect(q(h, 'card-pose-biceps').getAttribute('aria-checked')).toBe('true');
    expect(saved(h).cardPose).toBe('biceps');
    await clickEl(h, q(h, 'player-card-help'));
    expect(q(h, 'player-card-help-text')).toBeTruthy();
    await clickEl(h, q(h, 'player-card-close'));
    expect(q(h, 'player-card')).toBeNull();
    await clickText(h, 'Trophées');
    await advance(h, 300);
    const stops = [...h.doc.querySelectorAll('[data-testid="trophy-road"] .trophy-stop')];
    expect(stops.filter(x => x.dataset.state === 'next')).toHaveLength(1);
    await clickEl(h, stops.find(x => x.dataset.state === 'next'));
    expect(q(h, 'trophy-detail').textContent).toContain('EXP');
    expect(h.errors).toEqual([]);
  }, T);

  it('pesée : la règle au clavier ou le chiffre tapé, puis Enregistrer', async () => {
    const h = await start();
    await clickText(h, 'Mon poids');
    await advance(h, 300);
    const slider = h.doc.querySelector('[role="slider"]');
    const before = Number(slider.getAttribute('aria-valuenow'));
    slider.dispatchEvent(new h.w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await advance(h);
    expect(Number(h.doc.querySelector('[role="slider"]').getAttribute('aria-valuenow'))).toBeCloseTo(before + 0.1);
    await clickEl(h, q(h, 'weight-value'));
    await setInput(h, q(h, 'weight-typed'), '81,4');
    q(h, 'weight-typed').dispatchEvent(new h.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await advance(h);
    await clickEl(h, q(h, 'weight-save'));
    await advance(h, 500);
    expect(saved(h).userWeightKg).toBe(81.4);
    expect(saved(h).weightHistory.some(w => w.weightKg === 81.4)).toBe(true);
    expect(h.errors).toEqual([]);
  }, T);
});

describe('4.80 : bravo aux amis', () => {
  const log = async (srv, user, name) => {
    const h = await launch({ fetchImpl: srv.fetch, storage: { __classic: '1', 'rondoufit:friends': '1', 'rondoufit:supabase': JSON.stringify({ url: SUPABASE_URL, anonKey: 'k' }), 'rondoufit:account': JSON.stringify({ session: user.session }), 'rondoufit:lastUser': user.id, rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, heroName: name }) } });
    open.push(h); await advance(h, 600); await clickText(h, 'Amis'); await advance(h, 900);
    return h;
  };
  it('dire bravo, le retirer ; l’ami ne voit que le nombre ; serveur sans bravo = pas de bouton', async () => {
    const srv = fakeSupabase();
    const ua = srv.addUser('a@x.fr'); const ub = srv.addUser('b@x.fr');
    const a = await log(srv, ua, 'Léa');
    const b = await log(srv, ub, 'Max');
    await setInput(b, q(b, 'friend-input'), q(a, 'my-code').textContent);
    await clickEl(b, q(b, 'friend-add'));
    await advance(b, 800);
    const btn = () => q(b, `bravo-${ua.id}`);
    expect(btn().getAttribute('aria-pressed')).toBe('false');
    await clickEl(b, btn());
    await advance(b, 400);
    expect(btn().textContent).toContain('Bravo 1');
    expect(btn().getAttribute('aria-pressed')).toBe('true');
    expect(srv.bravos.size).toBe(1);
    await clickText(a, 'Actualiser');
    await advance(a, 600);
    expect(q(a, 'my-bravos').textContent).toBe('1bravo pour ta dernière séance');
    await clickEl(b, btn());
    await advance(b, 400);
    expect(srv.bravos.size).toBe(0);
    expect(btn().textContent).toBe('Bravo');
    srv.noBravo = true;
    const c = await log(srv, ub, 'Max');
    expect(q(c, `friend-${ua.id}`).textContent).toContain('Léa');
    expect(q(c, `bravo-${ua.id}`)).toBeNull();
    expect([...a.errors, ...b.errors, ...c.errors]).toEqual([]);
  }, T);
});
