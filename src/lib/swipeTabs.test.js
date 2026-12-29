// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { nextTab, startSwipeTabs, swipeZone } from './swipeTabs';

let stop = null;
const el = id => document.getElementById(id);
const opened = () => [...document.querySelectorAll('#tabs button')].findIndex(b => b.getAttribute('aria-selected') === 'true');
/** Un doigt qui glisse de `dx`, `dy` pixels en `ms` millisecondes. */
function finger(target, dx, dy = 0, { from = [200, 300], ms = 200, end = 'touchend' } = {}) {
  const fire = (type, x, y, at, n = 1) => {
    const e = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'touches', { value: n ? [{ clientX: x, clientY: y }] : [] });
    Object.defineProperty(e, 'timeStamp', { value: at });
    target.dispatchEvent(e);
    return e;
  };
  fire('touchstart', from[0], from[1], 1000);
  let last;
  for (let i = 1; i <= 5; i++) last = fire('touchmove', from[0] + (dx * i) / 5, from[1] + (dy * i) / 5, 1000 + (ms * i) / 5);
  fire(end, 0, 0, 1000 + ms, 0);
  return last;
}

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  document.body.innerHTML = `
    <div id="root"><p id="beside">à côté</p>
      <div data-swipe="a"><p id="page">contenu</p><textarea id="write"></textarea><div id="row" style="overflow-x:auto"><i id="inrow">1</i></div>
        <div class="fixed inset-0"><p id="modal">fenêtre</p></div></div>
    </div>
    <nav id="tabs" class="fixed" data-swipe-tabs="a">${[0, 1, 2].map(i => `<button aria-selected="${i === 0}">${i}</button>`).join('')}</nav>`;
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => document.querySelectorAll('#tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)))));
  stop = startSwipeTabs();
});
afterEach(() => stop());

describe('glisser d’un onglet à l’autre (4.95)', () => {
  it('vers la gauche = suivant, vers la droite = précédent, et on s’arrête aux deux bouts', () => {
    finger(el('page'), 150);
    expect(opened()).toBe(0);
    const e = finger(el('page'), -150);
    expect(e.defaultPrevented).toBe(true);
    expect(opened()).toBe(1);
    finger(el('page'), -150);
    finger(el('page'), -150);
    expect(opened()).toBe(2);
    finger(el('page'), 150);
    expect(opened()).toBe(1);
    expect(document.querySelector('[data-swipe]').style.transform).toBe('');
  });
  it('faire défiler la page, un tout petit geste, un geste interrompu : rien ne change', () => {
    expect(finger(el('page'), -90, 200).defaultPrevented).toBe(false);
    finger(el('page'), -30, 0, { ms: 400 });
    finger(el('page'), -150, 0, { end: 'touchcancel' });
    finger(el('page'), -150, 0, { from: [5, 300] });
    expect(opened()).toBe(0);
  });
  it('à côté du contenu et sur la rangée d’onglets : ça marche aussi', () => {
    finger(el('beside'), -150);
    expect(opened()).toBe(1);
    finger(el('tabs').firstElementChild, -150);
    expect(opened()).toBe(2);
  });
  it('fenêtre ouverte, texte à écrire, rangée qui défile : on n’y touche pas', () => {
    const row = el('row');
    Object.defineProperty(row, 'scrollWidth', { value: 600 });
    Object.defineProperty(row, 'clientWidth', { value: 300 });
    ['modal', 'write', 'inrow'].forEach(id => { expect(swipeZone(el(id))).toBe(null); finger(el(id), -150); });
    expect(opened()).toBe(0);
  });
  it('aucun onglet ouvert : rien', () => {
    const t = document.createElement('div');
    t.innerHTML = '<button>a</button><button>b</button>';
    expect(nextTab(t, 1)).toBe(null);
  });
});
