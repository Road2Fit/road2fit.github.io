// 4.78 : mise à jour (ou autre appareil) qui retire un doublon PENDANT une séance guidée : les séries faites ne sont jamais perdues.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, clickText, findByText, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);

/** Une séance d'hier avec une série faite, dont l'exercice devient `catalogId` sous l'identifiant q_dup. */
async function yesterday(catalogId) {
  const h = await launch(); open.push(h);
  await clickEl(h, h.doc.querySelector('[data-tab="coach"]'));
  const [go] = [...findByText(h, 'Lancer la séance guidée'), ...findByText(h, 'Lancer cette séance guidée maintenant')];
  await clickText(h, go.textContent.trim().slice(0, 30));
  if (q(h, 'feel-ok')) await clickEl(h, q(h, 'feel-ok'));
  while (q(h, 'warm-done')) await clickEl(h, [...q(h, 'warmup').querySelectorAll('button')].find(b => /Passer/.test(b.textContent)));
  await clickEl(h, q(h, 'set-done')); await advance(h, 0);
  const g = JSON.parse(h.w.localStorage.getItem('rondoufit_guided_v1'));
  const save = JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
  h.close(); open.pop();
  const id = Object.keys(g.data).find(k => (g.data[k].done || []).some(Boolean)); const it0 = g.items.find(x => x.questId === id);
  g.items = [{ ...it0, questId: 'q_dup', catalogId }]; g.data = { q_dup: g.data[id] }; g.times = [];
  g.startedAt -= 24 * 3600 * 1000;
  const model = save.quests.find(x => x.id === id);
  return { g, save, model };
}
const relaunch = async (g, save) => {
  const h = await launch({ storage: { rondoudou_save_v1: JSON.stringify(save), rondoudou_local_ts: '1', rondoufit_guided_v1: JSON.stringify(g) } });
  open.push(h); await advance(h, 2000); return h;
};

describe('doublon retiré pendant une séance', () => {
  it('ses séries vont à l’exercice gardé', async () => {
    const { g, save, model } = await yesterday('x_pause_squat');
    save.quests = [...save.quests.filter(x => x.catalogId !== 'squat'), { ...model, id: 'q_keep', catalogId: 'squat', name: 'Squat Barre', history: [] }, { ...model, id: 'q_dup', catalogId: 'x_pause_squat', name: 'Squat Barre avec Pause en Bas', history: [] }];
    const h = await relaunch(g, save);
    const st = JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
    expect(st.quests.some(x => x.id === 'q_dup')).toBe(false);
    expect(st.quests.find(x => x.id === 'q_keep').history.filter(e => e.setDetails && e.setDetails.length === 1)).toHaveLength(1);
    expect(h.w.localStorage.getItem('rondoufit_guided_v1')).toBeNull();
    expect(h.errors).toEqual([]);
  }, 120000);
  it('exercice introuvable : la séance est gardée, pas effacée', async () => {
    const { g, save } = await yesterday('inconnu');
    const h = await relaunch(g, save);
    expect(h.w.localStorage.getItem('rondoufit_guided_v1')).toContain('q_dup');
    expect(h.doc.body.textContent).toMatch(/rien n’est effacé/);
  }, 120000);
});
