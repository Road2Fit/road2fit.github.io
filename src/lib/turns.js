// Animations à tour de rôle (4.80) : beaucoup de petites images à l'écran, mais jamais plus de MAX qui bougent en même temps.
const MAX = 2;
const PAUSE = 500;
const list = []; // { id, el, ms, draw, seen, start, last }
let raf = 0; let shown = 0;
const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Les prochains à jouer : visibles, ceux qui attendent depuis le plus longtemps d'abord. */
export function pickNext(items, playing, max = MAX) {
  return items.filter(x => x.seen && !x.start).sort((a, b) => a.last - b.last).slice(0, Math.max(0, max - playing));
}

function tick(t) {
  raf = 0;
  if (t - shown > 40) {
    shown = t;
    list.forEach(x => {
      if (!x.start) return;
      const u = (t - x.start) / x.ms;
      if (u >= 1 || !x.seen) { x.start = 0; x.last = t; x.draw(0); } else x.draw(Math.max(0, u));
    });
    pickNext(list, list.filter(x => x.start).length).forEach(x => { if (t - x.last > PAUSE) x.start = t; });
  }
  if (list.some(x => x.seen)) raf = requestAnimationFrame(tick);
}
const go = () => { if (!raf) raf = requestAnimationFrame(tick); };

/** Inscrit une image ; `draw(u)` reçoit l'avancement (0 → 1). Renvoie la fonction pour se retirer. */
export function joinTurn(id, el, ms, draw) {
  if (typeof IntersectionObserver !== 'function' || reduced()) return undefined;
  const x = { id, el, ms, draw, seen: false, start: 0, last: 0 };
  list.push(x);
  const o = new IntersectionObserver(es => { x.seen = es[es.length - 1].isIntersecting; if (x.seen) go(); }, { threshold: 0.6 });
  o.observe(el);
  return () => { o.disconnect(); list.splice(list.indexOf(x), 1); };
}
