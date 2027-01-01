// Changer l'ordre d'une liste en attrapant une ligne par sa poignée (5.6, demande de Gabin : « les flèches, c'est pas fluide »).
// Tout se passe directement sur la page pendant le geste (aucun nouveau rendu de React) : la ligne suit le doigt, les autres
// s'écartent, la liste défile près des bords. L'ordre n'est enregistré qu'au lâcher.
// Lignes : `data-drag-row` dans la liste ; `data-drag-fixed` = ligne qui ne bouge pas de son rang (test de max, 2e passage).

/** Liste où l'élément `from` est mis à la place `to`. */
export function moveTo(list, from, to) {
  const out = list.slice();
  out.splice(to, 0, out.splice(from, 1)[0]);
  return out;
}

/** Rang visé : `rows` = [{ top, h }], `dy` = déplacement de la ligne `from` ; on passe une ligne dès que son milieu est franchi. */
export function targetIndex(rows, from, dy, min = 0, max = rows.length - 1) {
  const top = rows[from].top + dy;
  const bottom = top + rows[from].h;
  let to = from;
  while (to < max && bottom > rows[to + 1].top + rows[to + 1].h / 2) to += 1;
  if (to === from) while (to > min && top < rows[to - 1].top + rows[to - 1].h / 2) to -= 1;
  return to;
}

const EDGE = 90; // près du haut ou du bas de l'écran : la liste défile
const MOVE = 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)';

function scrollerOf(el, win) {
  for (let e = el.parentElement; e && e !== el.ownerDocument.body; e = e.parentElement) {
    if (/auto|scroll/.test(win.getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1) return e;
  }
  return el.ownerDocument.scrollingElement || el.ownerDocument.documentElement;
}

/**
 * Commence un déplacement (à appeler au « pointerdown » de la poignée).
 * @param onDrop (from, to) : enregistre le nouvel ordre ; doit redessiner la liste avant de rendre la main (flushSync)
 */
export function startDrag(event, onDrop, win = window) {
  const handle = event.currentTarget;
  const row = handle.closest('[data-drag-row]');
  const list = row && row.parentElement;
  if (!row || event.button || event.isPrimary === false || list.hasAttribute('data-dragging')) return;
  const els = [...list.children].filter(e => e.hasAttribute('data-drag-row'));
  const from = els.indexOf(row);
  const free = els.map((e, i) => (e.hasAttribute('data-drag-fixed') ? -1 : i)).filter(i => i >= 0);
  // bornes : jamais au-delà d'une ligne fixe
  let min = from, max = from;
  while (free.includes(min - 1)) min -= 1;
  while (free.includes(max + 1)) max += 1;
  event.preventDefault();
  const scroller = scrollerOf(list, win);
  const scroll0 = scroller.scrollTop;
  const rects = els.map(e => { const r = e.getBoundingClientRect(); return { top: r.top, h: r.height }; });
  const gap = els.length > 1 ? rects[1].top - rects[0].top - rects[0].h : 0;
  const shift = rects[from].h + gap;
  const y0 = event.clientY;
  let y = y0, to = from, raf = 0, over = false;

  list.setAttribute('data-dragging', '');
  row.setAttribute('data-drag-on', '');
  els.forEach(e => { e.style.transition = e === row ? 'none' : MOVE; });
  try { handle.setPointerCapture(event.pointerId); } catch (e) { /* rien */ }
  try { if (event.pointerType !== 'mouse' && win.navigator.vibrate) win.navigator.vibrate(12); } catch (e) { /* rien */ }

  const draw = () => {
    const dy = y - y0 + scroller.scrollTop - scroll0;
    const lo = rects[min].top - rects[from].top - 12;
    const hi = rects[max].top + rects[max].h - rects[from].top - rects[from].h + 12;
    const d = Math.max(lo, Math.min(hi, dy)); // la ligne ne sort pas de la liste
    row.style.transform = `translateY(${d}px)`;
    to = targetIndex(rects, from, d, min, max);
    els.forEach((e, i) => {
      if (i === from) return;
      const k = i > from && i <= to ? -1 : i < from && i >= to ? 1 : 0;
      e.style.transform = k ? `translateY(${k * shift}px)` : '';
    });
    return d > lo && d < hi;
  };
  const tick = () => {
    if (over) return;
    if (!row.isConnected) { finish(false); return; }
    const up = EDGE - y;
    const down = y - (win.innerHeight - EDGE);
    const v = up > 0 ? -Math.min(14, 2 + up / 7) : down > 0 ? Math.min(14, 2 + down / 7) : 0;
    if (v && y !== y0) {
      const before = scroller.scrollTop;
      scroller.scrollTop = before + v;
      if (!draw()) scroller.scrollTop = before; // bout de la liste : inutile de défiler plus loin
    }
    raf = win.requestAnimationFrame(tick);
  };
  const move = e => { if (e.pointerId === event.pointerId) { y = e.clientY; draw(); } };
  const end = e => { if (e.pointerId === event.pointerId) finish(e.type === 'pointerup'); };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); } };
  const clear = () => {
    els.forEach(e => { e.style.transition = 'none'; e.style.transform = ''; });
    row.removeAttribute('data-drag-on');
    list.removeAttribute('data-dragging');
    void list.offsetHeight; // remis en place sans animation
    els.forEach(e => { e.style.transition = ''; });
  };
  function finish(ok) {
    if (over) return;
    over = true;
    win.cancelAnimationFrame(raf);
    [['pointermove', move], ['pointerup', end], ['pointercancel', end], ['lostpointercapture', end]].forEach(([n, f]) => handle.removeEventListener(n, f));
    win.removeEventListener('keydown', key, true);
    const at = ok ? to : from;
    if (at !== to) els.forEach(e => { if (e !== row) e.style.transform = ''; });
    // la ligne glisse jusqu'à sa place, puis l'ordre est enregistré
    const rest = at > from ? rects[at].top + rects[at].h - rects[from].top - rects[from].h : rects[at].top - rects[from].top;
    row.style.transition = MOVE;
    row.style.transform = `translateY(${rest}px)`;
    win.setTimeout(() => {
      if (at !== from && row.isConnected) onDrop(from, at);
      clear();
    }, 200);
  }
  [['pointermove', move], ['pointerup', end], ['pointercancel', end], ['lostpointercapture', end]].forEach(([n, f]) => handle.addEventListener(n, f));
  win.addEventListener('keydown', key, true);
  raf = win.requestAnimationFrame(tick);
}
