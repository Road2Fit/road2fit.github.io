// La dictée de séance : un micro rond, de la taille du « + », juste au-dessus, partout.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, launch, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const voiceOpen = h => /Dictée vocale|Micro Magique/.test(h.doc.body.textContent);

describe('dictée de séance bien visible', () => {
  it('le micro au-dessus du « + » ouvre la dictée, sur chaque onglet ; plus de bandeau', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    for (const tab of ['coach', 'quests', 'journal']) {
      await clickEl(h, h.doc.querySelector(`[data-tab="${tab}"]`));
      const mic = h.doc.querySelector('[data-testid="fab-voice"]');
      expect(mic, tab).toBeTruthy();
      expect(mic.className).toContain('w-14 h-14'); // même taille que le « + »
      expect(h.doc.querySelector('[data-testid^="voice-callout"]')).toBeNull();
    }
    expect(voiceOpen(h)).toBe(false);
    await clickEl(h, h.doc.querySelector('[data-testid="fab-voice"]'));
    await advance(h, 200);
    expect(voiceOpen(h)).toBe(true);
    expect(h.errors).toEqual([]);
  }, 120000);

  it('4.64.1 : on peut taper un espace (« 5x3 » puis espace puis « dips »)', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    // la dictée se charge à la demande : sur le serveur de publication, plus lent, on attend (et on retouche le micro)
    for (let k = 0; k < 4 && !h.doc.querySelector('textarea'); k++) {
      if (!voiceOpen(h)) await clickEl(h, h.doc.querySelector('[data-testid="fab-voice"]'));
      for (let i = 0; i < 80 && !h.doc.querySelector('textarea'); i++) await advance(h, 100);
    }
    expect(h.doc.querySelector('textarea')).toBeTruthy();
    const box = () => h.doc.querySelector('textarea');
    // une lettre après l'autre, comme au clavier
    let txt = '';
    for (const c of '5x3 dips') { txt += c; await setInput(h, box(), txt); expect(box().value).toBe(txt); }
    for (let i = 0; i < 40 && !/Dips/.test(h.doc.body.textContent); i++) await advance(h, 100);
    expect(h.doc.body.textContent).toMatch(/Dips/);
    expect(h.errors).toEqual([]);
  }, 120000);
});
