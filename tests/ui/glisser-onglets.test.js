// 4.95 : sur chaque page à plusieurs onglets, glisser à gauche ou à droite passe à l'onglet voisin.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { SUPABASE_URL, advance, clickEl, fakeSupabase, fingerSwipe, launch } from './harness';
import { startSwipeTabs } from '../../src/lib/swipeTabs';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const area = (h, name) => h.doc.querySelector(`[data-swipe="${name}"]`);
const start = async o => { const h = await launch(o); open.push(h); startSwipeTabs(h.doc, h.w); return h; };

describe('glisser d’un onglet à l’autre', () => {
  it('Coach, Exercices et Communauté ; le Journal (une seule page) ne bouge pas', async () => {
    const h = await start({ openCoach: true, storage: { __classic: '1' } });
    const page = id => q(h, `coach-page-${id}`).getAttribute('aria-selected');
    expect(page('seance')).toBe('true');
    for (const id of ['semaine', 'objectifs', 'equilibre', 'reglages', 'reglages']) {
      await fingerSwipe(h, area(h, 'coach'), -120);
      expect(page(id)).toBe('true');
    }
    await fingerSwipe(h, area(h, 'coach'), 120);
    expect(page('equilibre')).toBe('true');

    await clickEl(h, h.doc.querySelector('[data-tab="quests"]'));
    const filters = () => [...q(h, 'muscle-filters').querySelectorAll('button')].findIndex(b => b.getAttribute('aria-pressed') === 'true');
    await fingerSwipe(h, area(h, 'muscles'), -120);
    expect(filters()).toBe(1);
    await fingerSwipe(h, area(h, 'muscles'), 120);
    expect(filters()).toBe(0);

    await clickEl(h, h.doc.querySelector('[data-tab="photos"]'));
    await fingerSwipe(h, area(h, 'community'), -120);
    const tab = () => h.doc.querySelector('[data-tab][aria-current="page"]').dataset.tab;
    expect(tab()).toBe('friends');
    await fingerSwipe(h, area(h, 'community'), 120);
    expect(tab()).toBe('photos');

    await clickEl(h, h.doc.querySelector('[data-tab="journal"]'));
    await fingerSwipe(h, h.doc.querySelector('main'), -120);
    expect(tab()).toBe('journal');
    expect(h.errors).toEqual([]);
  }, 60000);

  it('« Parle à ton coach » : Discuter, Changements, Mémoire ; la page derrière reste en place', async () => {
    const srv = fakeSupabase();
    const user = srv.addUser('a@x.fr');
    const h = await start({
      openCoach: true, fetchImpl: srv.fetch,
      storage: {
        __classic: '1',
        'rondoufit:supabase': JSON.stringify({ url: SUPABASE_URL, anonKey: 'anon-public-key' }),
        'rondoufit:account': JSON.stringify({ session: user.session }),
        'rondoufit:lastUser': user.id,
        rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, aiConsent: true }),
      },
    });
    await advance(h, 600);
    await clickEl(h, q(h, 'coach-chat-open'));
    const on = id => q(h, id).getAttribute('aria-pressed');
    const body = () => area(h, 'talk').querySelector('[data-swipe-move]');
    await fingerSwipe(h, body(), -120);
    expect(on('coach-changes-open')).toBe('true');
    await fingerSwipe(h, body(), -120);
    expect(on('coach-memory-open')).toBe('true');
    await fingerSwipe(h, body(), 120);
    expect(on('coach-changes-open')).toBe('true');
    expect(q(h, 'coach-page-seance').getAttribute('aria-selected')).toBe('true');
    expect(h.errors).toEqual([]);
  }, 60000);
});
