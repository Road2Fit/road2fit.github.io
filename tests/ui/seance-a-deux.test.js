// 4.51 : séance à deux : Léa invite Max (amis mutuels), Max accepte ; les deux coachs construisent la même séance.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, clickText, fakeSupabase, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

async function logIn(srv, user, heroName) {
  const storage = {
    __classic: '1',
    'rondoufit:supabase': JSON.stringify({ url: SUPABASE_URL, anonKey: 'anon-public-key' }),
    'rondoufit:account': JSON.stringify({ session: user.session }),
    'rondoufit:lastUser': user.id,
    rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, heroName }),
  };
  const h = await launch({ storage, fetchImpl: srv.fetch });
  open.push(h);
  await advance(h, 600);
  await clickText(h, 'Amis');
  await advance(h, 300);
  if (byTest(h, 'friends-enable')) await clickEl(h, byTest(h, 'friends-enable'));
  await advance(h, 2600); // profil publié (prénom)
  return h;
}
async function addFriend(h, code) {
  await setInput(h, byTest(h, 'friend-input'), code);
  await clickEl(h, byTest(h, 'friend-add'));
  await advance(h, 600);
}

// la demande est aussi sur l'écran principal (page Séance), et c'est LE message affiché
async function onHome(h, id) {
  await clickText(h, 'Coach');
  await advance(h, 400);
  expect(byTest(h, 'coach-questions').firstElementChild.dataset.testid).toBe('duo-notice');
  await clickEl(h, byTest(h, 'duo-notice-open'));
  expect(byTest(h, 'duo-window').querySelector(`[data-testid="${id}"]`)).toBeTruthy();
}

describe('séance à deux', () => {
  it('invitation, acceptation, même plan chez les deux', async () => {
    const srv = fakeSupabase();
    const a = await logIn(srv, srv.addUser('a@x.fr'), 'Léa');
    const b = await logIn(srv, srv.addUser('b@x.fr'), 'Max');
    await addFriend(a, byTest(b, 'my-code').textContent);
    await addFriend(b, byTest(a, 'my-code').textContent);
    // Léa ouvre le profil de Max et l'invite demain
    await clickEl(a, [...a.doc.querySelectorAll('[data-testid^="friend-u"]')][0]);
    await clickEl(a, byTest(a, 'duo-open'));
    await clickEl(a, byTest(a, 'duo-theme-full'));
    await setInput(a, byTest(a, 'duo-minutes'), '45');
    await clickEl(a, byTest(a, 'duo-send'));
    await advance(a, 600);
    expect(byTest(a, 'duo-invite-msg').textContent).toMatch(/Invitation envoyée/);
    expect(srv.duos).toHaveLength(1);
    expect(JSON.stringify(srv.duos[0].part)).not.toMatch(/history|currentValue/);
    // Max la voit et l'accepte
    await advance(b, 9000);
    expect(byTest(b, 'duo-in').textContent).toMatch(/Léa t’invite/);
    expect(byTest(b, 'duo-in').textContent).toMatch(/45 min/);
    await onHome(b, 'duo-in');
    await clickEl(b, byTest(b, 'duo-accept'));
    await advance(b, 2500);
    expect(srv.duos[0].status).toBe('accepted');
    // la réponse se donne depuis l'écran principal ; la ligne disparaît
    expect(byTest(b, 'duo-notice')).toBeNull();
    await clickEl(b, byTest(b, 'duo-window-close'));
    expect(byTest(b, 'duo-window')).toBeNull();
    await clickText(b, 'Amis');
    await advance(b, 400);
    const date = srv.duos[0].date;
    expect(saved(b).coach.duos[date].plan.ex.length).toBeGreaterThan(0);
    expect(saved(b).coach.duos[date].plan).toMatchObject({ v: 2, min: 45 });
    // Léa reçoit le plan
    await advance(a, 9000);
    await advance(a, 2000);
    expect(saved(a).coach.duos[date].plan).toEqual(saved(b).coach.duos[date].plan);
    expect(saved(a).coach.gymExtra || []).toContain(date);
    // Max annule : retiré chez les deux
    await clickEl(b, byTest(b, 'duo-cancel'));
    await advance(b, 2500);
    await advance(a, 9000);
    await advance(a, 2000);
    expect(saved(a).coach.duos[date]).toBeUndefined();
    expect(a.errors).toEqual([]);
    expect(b.errors).toEqual([]);
  }, 180000);

  it('séance modifiée : envoyée, acceptée, puis refusée ou retirée', async () => {
    const srv = fakeSupabase();
    const a = await logIn(srv, srv.addUser('a@x.fr'), 'Léa');
    const b = await logIn(srv, srv.addUser('b@x.fr'), 'Max');
    await addFriend(a, byTest(b, 'my-code').textContent);
    await addFriend(b, byTest(a, 'my-code').textContent);
    await clickEl(a, [...a.doc.querySelectorAll('[data-testid^="friend-u"]')][0]);
    await clickEl(a, byTest(a, 'duo-open'));
    await clickEl(a, byTest(a, 'duo-theme-full'));
    await clickEl(a, byTest(a, 'duo-send'));
    await advance(b, 9000);
    await clickEl(b, byTest(b, 'duo-accept'));
    await advance(b, 2500);
    await advance(a, 11000);
    const d = srv.duos[0];
    const n = d.plan.ex.length;
    const openEx = async (h, i) => {
      const row = [...h.doc.querySelectorAll('[data-testid="next-ex"]')][i];
      if (!row.querySelector('[data-testid="ex-panel"]') && !byTest(h, 'ex-remove')) await clickEl(h, row.querySelector('[data-testid="ex-adjust"]'));
      await advance(h, 200);
    };
    const plus = async h => { await clickEl(h, [...h.doc.querySelectorAll('button')].find(x => /^Séries plus/.test(x.getAttribute('aria-label') || ''))); await advance(h, 300); };
    // Léa retire le dernier exercice
    await clickText(a, 'Coach');
    await advance(a, 400);
    expect(byTest(a, 'duo-change')).toBeNull();
    await clickEl(a, byTest(a, 'plan-start'));
    await openEx(a, n - 1);
    await clickEl(a, byTest(a, 'ex-remove'));
    await advance(a, 300);
    expect(byTest(a, 'duo-change').textContent).toMatch(/n’est plus la même que celle de Max/);
    expect(byTest(a, 'duo-diff').textContent).toMatch(/^− /);
    await clickEl(a, byTest(a, 'duo-change-send'));
    await advance(a, 800);
    expect(byTest(a, 'duo-change').textContent).toMatch(/en attente/);
    expect(d.plan.ex).toHaveLength(n); // rien ne bouge avant la réponse
    // Max accepte
    await advance(b, 9000);
    expect(byTest(b, 'duo-change-in').textContent).toMatch(/Léa propose de modifier/);
    await onHome(b, 'duo-change-in');
    await clickEl(b, byTest(b, 'duo-change-yes'));
    await advance(b, 2500);
    await clickEl(b, byTest(b, 'duo-window-close'));
    expect(d.plan.ex).toHaveLength(n - 1);
    await advance(a, 32000);
    await advance(a, 2000);
    expect(byTest(a, 'duo-change')).toBeNull();
    expect(saved(a).coach.plan).toBeNull();
    expect(saved(a).coach.duos[d.date].plan).toEqual(saved(b).coach.duos[d.date].plan);
    // Max ajoute une série : Léa refuse
    await clickText(b, 'Coach');
    await advance(b, 400);
    await openEx(b, 0);
    await plus(b);
    expect(byTest(b, 'duo-diff').textContent).toMatch(/\d → \d séries/);
    await clickEl(b, byTest(b, 'duo-change-send'));
    await advance(b, 800);
    await advance(a, 32000);
    await advance(a, 2000);
    await clickEl(a, byTest(a, 'duo-notice-open'));
    await clickEl(a, byTest(a, 'duo-change-no'));
    await advance(a, 800);
    await advance(b, 32000);
    await advance(b, 2000);
    expect(byTest(b, 'duo-change').textContent).toMatch(/préfère garder/);
    // Max renvoie, puis retire sa demande, puis revient à la séance commune
    await clickEl(b, byTest(b, 'duo-change-send'));
    await advance(b, 800);
    await clickEl(b, byTest(b, 'duo-change-withdraw'));
    await advance(b, 800);
    expect(d.change).toBeNull();
    await clickEl(b, byTest(b, 'duo-change-reset'));
    await advance(b, 300);
    expect(byTest(b, 'duo-change')).toBeNull();
    // un nouvel appui sur + compte du premier coup, même si l'ancien réglage est identique
    if (!byTest(b, 'adj-sets')) await openEx(b, 0);
    await plus(b);
    expect(byTest(b, 'duo-diff').textContent).toMatch(/\d → \d séries/);
    expect(a.errors).toEqual([]);
    expect(b.errors).toEqual([]);
  }, 240000);
});
