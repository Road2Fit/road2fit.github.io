// 4.80 : personnage sur l'accueil (option), question après la personnalisation, cartes de message, fil du Journal.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, clickText, launch } from './harness';
import { DEMO_STATE } from './demo';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const start = async extra => {
  const h = await launch({ storage: { rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, ...extra }), rondoudou_local_ts: '1' } });
  open.push(h);
  await clickText(h, 'Coach');
  if (q(h, 'coach-page-seance')) await clickEl(h, q(h, 'coach-page-seance'));
  return h;
};
const dress = async (h, change = true) => {
  h.w.dispatchEvent(new h.w.CustomEvent('rondoufit-avatar'));
  for (let i = 0; i < 20 && !q(h, 'avatar-editor'); i++) await advance(h, 50);
  if (change) await clickEl(h, q(h, 'avatar-skin-s6'));
  await clickEl(h, q(h, 'avatar-close'));
  await advance(h, 100);
};

describe('personnage sur l’accueil', () => {
  it('éteint par défaut ; proposé après la personnalisation ; Activer l’allume', async () => {
    const h = await start();
    expect(saved(h).bodyHero || false).toBe(false);
    expect(q(h, 'session-hero').querySelector('[data-testid="session-muscles"]')).toBeTruthy();
    await dress(h, false);
    expect(q(h, 'body-hero-ask')).toBeNull(); // rien changé : pas de question
    await dress(h);
    expect(q(h, 'body-hero-ask')).toBeTruthy();
    await clickEl(h, q(h, 'body-hero-yes'));
    expect(saved(h).bodyHero).toBe(true);
    expect(q(h, 'body-hero-ask')).toBeNull();
    expect(q(h, 'session-hero').querySelector('[data-testid="body-pic"]')).toBeTruthy();
    expect(h.errors).toEqual([]);
  }, 120000);

  it('« Ne plus me demander » puis fermer : plus jamais demandé, option toujours éteinte', async () => {
    const h = await start();
    await dress(h);
    await clickEl(h, q(h, 'body-hero-never'));
    await clickEl(h, q(h, 'body-hero-ask').querySelector('[aria-label="Pas maintenant"]'));
    expect(saved(h)).toMatchObject({ bodyHero: false, bodyHeroNoAsk: true });
    h.w.dispatchEvent(new h.w.CustomEvent('rondoufit-avatar'));
    await advance(h, 200);
    await clickEl(h, q(h, 'avatar-skin-s1'));
    await clickEl(h, q(h, 'avatar-close'));
    expect(q(h, 'body-hero-ask')).toBeNull();
    // le réglage reste accessible
    await clickEl(h, h.doc.querySelector('button[aria-label="Réglages et données"]'));
    await clickEl(h, q(h, 'toggle-body-hero'));
    expect(saved(h).bodyHero).toBe(true);
    expect(h.errors).toEqual([]);
  }, 120000);
});

describe('la route de la semaine', () => {
  it('une étape par jour, allumée jusqu’à aujourd’hui ; toucher un jour ouvre ses réglages', async () => {
    const h = await start();
    await clickEl(h, q(h, 'coach-page-semaine'));
    const roads = [...h.doc.querySelectorAll('[data-testid="week-road"]')];
    expect(roads.length).toBeGreaterThan(0);
    roads.forEach(r => expect(r.querySelectorAll('[data-testid^="week-day-"]').length).toBe(7));
    expect(roads[0].querySelector('[data-testid="week-road-lit"]')).toBeTruthy();
    if (roads[1]) expect(roads[1].querySelector('[data-testid="week-road-lit"]')).toBeNull();
    await clickEl(h, h.doc.querySelector('.week-today'));
    expect(q(h, 'week-day-panel')).toBeTruthy();
    expect(h.errors).toEqual([]);
  }, 120000);
});
