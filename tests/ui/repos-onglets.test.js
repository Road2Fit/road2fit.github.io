// 4.60.5 (Gabin : « quand on lance un repos et qu'on va regarder les autres onglets, le minuteur de repos disparaît ;
// on revient et on doit enchaîner sur la série suivante ») : le repos continue et se retrouve au retour.
import { afterEach, describe, expect, it } from 'vitest';
import { advance, clickEl, clickText, launch } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);

describe('repos et autres onglets', () => {
  it('séance réduite pendant le repos, tour dans les onglets, retour : le repos est toujours là', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await clickEl(h, q(h, 'start-today') || q(h, 'start-early'));
    if (q(h, 'feel-ok')) await clickEl(h, q(h, 'feel-ok'));
    if (q(h, 'warm-done')) await clickText(h, 'Passer l’échauffement');
    await clickEl(h, q(h, 'set-done'));
    expect(q(h, 'guided-rest')).toBeTruthy();
    const left0 = q(h, 'rest-left').textContent;
    await clickEl(h, q(h, 'guided-minimize'));
    expect(q(h, 'guided-rest')).toBeNull();
    await clickText(h, 'Journal');
    await advance(h, 5000);
    await clickText(h, 'Exercices');
    await advance(h, 5000);
    await clickText(h, 'Coach');
    await advance(h, 300);
    const resume = q(h, 'resume-guided');
    expect(resume).toBeTruthy();
    await clickEl(h, resume);
    expect(q(h, 'guided-rest')).toBeTruthy();
    expect(q(h, 'rest-left').textContent).not.toBe(left0); // le temps a continué de passer
    expect(q(h, 'set-done')).toBeNull(); // pas renvoyé directement sur la série suivante
    expect(h.errors).toEqual([]);
  }, 120000);
  it('pendant le repos, toucher un autre exercice en haut (ou « Exercice précédent ») le montre sans arrêter le repos', async () => {
    const h = await launch({ openCoach: true });
    open.push(h);
    await clickEl(h, q(h, 'start-today') || q(h, 'start-early'));
    if (q(h, 'feel-ok')) await clickEl(h, q(h, 'feel-ok'));
    if (q(h, 'warm-done')) await clickText(h, 'Passer l’échauffement');
    await clickEl(h, q(h, 'set-done'));
    expect(q(h, 'guided-rest')).toBeTruthy();
    const segs = [...h.doc.querySelectorAll('[data-testid^="ex-seg-"]')];
    expect(segs.length).toBeGreaterThan(1);
    await clickEl(h, segs[1]); // exercice suivant
    const peek = q(h, 'guided-peek');
    expect(peek).toBeTruthy();
    expect(peek.textContent).toContain(segs[1].getAttribute('aria-label'));
    expect(q(h, 'peek-rest-left').textContent).toMatch(/\d:\d\d/);
    await advance(h, 3000);
    await clickEl(h, q(h, 'peek-back'));
    expect(q(h, 'guided-peek')).toBeNull();
    expect(q(h, 'guided-rest')).toBeTruthy(); // le repos continue
    // « Passer à cet exercice » : on y va vraiment (le repos s'arrête)
    await clickEl(h, segs[1]);
    await clickEl(h, q(h, 'peek-go'));
    expect(q(h, 'guided-rest')).toBeNull();
    expect(h.errors).toEqual([]);
  }, 120000);
});
