// Hauteur VRAIMENT visible de l'écran quand la barre d'adresse du navigateur est affichée (unité CSS `svh`).
// `100vh` et, selon le moment, `window.innerHeight` comptent la place de la barre d'adresse cachée : la page dépassait
// alors de l'écran et pouvait défiler (Chrome sur téléphone, 4.91.2). Appli installée : pas de barre, même valeur partout.
export function smallScreenHeight(doc = document, win = window) {
  const el = doc.createElement('div');
  el.style.cssText = 'position:absolute;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  doc.documentElement.appendChild(el);
  const h = el.offsetHeight;
  el.remove();
  return h > 0 ? Math.min(h, win.innerHeight) : win.innerHeight;
}
