import { isSwipe } from './swipe';

// Passer d'un onglet à l'autre en glissant le doigt (4.95, demande de Gabin). Un seul endroit pour toute l'appli :
// - `data-swipe="nom"` sur la zone où l'on glisse ; `data-swipe-tabs="nom"` sur la rangée d'onglets ;
// - `data-swipe-move` (facultatif, dans la zone) = la partie qui suit le doigt, sinon toute la zone.
// Glisser revient à toucher l'onglet voisin : l'onglet ouvert est celui qui porte aria-selected / aria-pressed / aria-current.
// Laissés tranquilles : les fenêtres par-dessus la page, les rangées qui défilent sur le côté, les règles et curseurs, les textes à écrire.

const EDGE = 18; // bord de l'écran : geste « retour » du téléphone
const isOn = b => b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-current') === 'page';

/** Zone concernée par un doigt posé sur `el` : { area, tabs }, ou null si ce geste ne nous regarde pas. */
export function swipeZone(el, doc = document, win = window) {
  let area = null;
  let tabs = null;
  for (let e = el; e && e !== doc.body && e.nodeType === 1; e = e.parentElement) {
    if (e.matches('textarea, select, input:not([type="checkbox"]), [contenteditable="true"], video, canvas')) return null;
    const st = win.getComputedStyle(e);
    if (/^(none|pan-x)$/.test(st.touchAction || '')) return null;
    if (/auto|scroll/.test(st.overflowX) && e.scrollWidth > e.clientWidth + 1) return null;
    if (e.hasAttribute('data-swipe-tabs')) { tabs = e; break; }
    if (e.hasAttribute('data-swipe')) { area = e; break; }
    if (st.position === 'fixed' || e.classList.contains('fixed')) return null;
  }
  if (tabs) area = doc.querySelector(`[data-swipe="${tabs.getAttribute('data-swipe-tabs')}"]`);
  // doigt posé à côté du contenu (page courte) : la zone de la page elle-même, jamais celle d'une fenêtre
  else if (!area) area = [...doc.querySelectorAll('[data-swipe]')].find(a => !a.closest('.fixed')) || null;
  if (!area) return null;
  if (!tabs) tabs = doc.querySelector(`[data-swipe-tabs="${area.getAttribute('data-swipe')}"]`);
  return tabs ? { area, tabs } : null;
}

/** Onglet voisin (`step` 1 = suivant, −1 = précédent), ou null au bout de la rangée. */
export function nextTab(tabs, step) {
  const list = [...tabs.querySelectorAll('button')].filter(b => !b.disabled);
  const i = list.findIndex(isOn);
  return i < 0 ? null : list[i + step] || null;
}

export function startSwipeTabs(doc = document, win = window) {
  let g = null;
  const root = doc.documentElement;
  const calm = () => { try { return win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const partOf = area => area.querySelector('[data-swipe-move]') || area;
  const release = () => { if (g && g.part) { g.part.style.transform = ''; g.part.style.opacity = ''; } };
  const slide = (part, frames, ms) => { if (part && part.animate && !calm()) part.animate(frames, { duration: ms, easing: 'ease-out' }); };
  let quiet = 0;
  // la classe reste le temps de l'animation d'arrivée : sans elle, le contenu décalé élargirait la page
  const settle = () => { win.clearTimeout(quiet); quiet = win.setTimeout(() => root.classList.remove('swiping'), 700); };

  const start = e => {
    if (g) { release(); if (g.on) settle(); g = null; }
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX < EDGE || t.clientX > win.innerWidth - EDGE) return;
    if (win.visualViewport && win.visualViewport.scale > 1.05) return; // page agrandie : le doigt sert à s'y déplacer
    const z = swipeZone(e.target, doc, win);
    if (z) g = { ...z, x: t.clientX, y: t.clientY, t: e.timeStamp, dx: 0, on: false, part: null };
  };
  const move = e => {
    if (!g) return;
    if (e.touches.length !== 1) { release(); if (g.on) settle(); g = null; return; }
    const dx = e.touches[0].clientX - g.x;
    const dy = e.touches[0].clientY - g.y;
    if (!g.on) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) { g = null; return; } // défilement normal de la page
      g.on = true;
      g.part = partOf(g.area);
      g.last = { 1: !nextTab(g.tabs, 1), '-1': !nextTab(g.tabs, -1) };
      win.clearTimeout(quiet);
      root.classList.add('swiping');
    }
    if (e.cancelable) e.preventDefault();
    g.dx = dx;
    const end = g.last[dx < 0 ? 1 : -1];
    const x = end ? Math.sign(dx) * Math.min(28, Math.abs(dx) * 0.18) : dx * 0.6; // au bout : le contenu résiste
    if (!calm()) {
      g.part.style.transform = `translateX(${x}px)`;
      g.part.style.opacity = end ? '' : String(1 - Math.min(0.6, Math.abs(dx) / 420));
    }
  };
  const stop = e => {
    if (!g) return;
    const { on, dx, t, tabs, area, part } = g;
    const from = part ? part.style.transform : '';
    release();
    g = null;
    if (!on) return;
    settle();
    const step = dx < 0 ? 1 : -1;
    const to = e.type === 'touchend' && isSwipe(dx, e.timeStamp - t) ? nextTab(tabs, step) : null;
    if (!to) { slide(part, [{ transform: from || 'none' }, { transform: 'none' }], 160); return; }
    const name = area.getAttribute('data-swipe');
    to.click();
    // React redessine la page dans la micro-tâche posée par ce clic : la suite passe juste derrière, avant l'affichage
    Promise.resolve().then(() => {
      const now = doc.querySelector(`[data-swipe="${name}"]`);
      if (now) {
        if (now.scrollTop) now.scrollTop = 0;
        // une seule animation : le contenu arrive du côté où l'on va ; l'entrée habituelle (tab-in, page-in…) est terminée d'office.
        // (Ne pas la couper avec une classe : la retirer ensuite relance l'entrée, et la page clignote.)
        try { now.getAnimations({ subtree: true }).forEach(a => { if (/^r2f-(up|fade)$/.test(a.animationName || '')) a.finish(); }); } catch (err) { /* vieux navigateur */ }
        slide(partOf(now), [{ transform: `translateX(${step * 70}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], 220);
      }
      // l'onglet ouvert reste visible dans sa rangée, et on n'arrive pas au milieu de la nouvelle page
      try { to.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (err) { /* rien */ }
    });
  };
  doc.addEventListener('touchstart', start, { passive: true });
  doc.addEventListener('touchmove', move, { passive: false });
  doc.addEventListener('touchend', stop, { passive: true });
  doc.addEventListener('touchcancel', stop, { passive: true });
  return () => {
    win.clearTimeout(quiet);
    [['touchstart', start], ['touchmove', move], ['touchend', stop], ['touchcancel', stop]].forEach(([n, f]) => doc.removeEventListener(n, f));
  };
}
