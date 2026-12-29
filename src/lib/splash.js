// Le néon s'allume à l'ouverture (4.92, idée P20 choisie par Gabin). Le logo et son animation sont dans index.html, pour
// s'afficher avant l'appli ; ici on le retire dès que l'appli est dessinée, une fois allumé (jamais plus de temps que ça).
export const LIT_MS = 700;

/** Temps à attendre encore, d'après le temps écoulé depuis l'ouverture de la page. */
export const splashWait = elapsed => Math.max(0, LIT_MS - Math.max(0, Number(elapsed) || 0));

export function endSplash(doc = document, now = performance.now()) {
  const el = doc.getElementById('splash');
  if (!el) return;
  setTimeout(() => { el.classList.add('off'); setTimeout(() => el.remove(), 260); }, splashWait(now));
}
