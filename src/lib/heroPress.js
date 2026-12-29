// Grand rond de la page Séance : au toucher du bouton, tout le rond s'enfonce, rebondit et une onde de lumière part du bord,
// PUIS l'action (ouvrir la séance). Animé directement sur l'élément (sans redessiner la page) et l'action attend la fin
// réelle de l'animation : sur un téléphone lent, elle ne peut plus être « mangée » par le travail de la page (4.84).
const rgb = 'var(--neon-rgb, 236 72 153)';
const WAVE = [
  { boxShadow: `0 0 0 0 rgb(${rgb} / 0.7), 0 0 30px 6px rgb(${rgb} / 0.6)` },
  { boxShadow: `0 0 0 46px rgb(${rgb} / 0), 0 0 60px 12px rgb(${rgb} / 0)` },
];
const easing = 'cubic-bezier(0.3, 0.7, 0.3, 1.2)'; // entre CHAQUE étape (comme l'animation d'origine)
const PRESS = [{ transform: 'scale(1)', easing }, { transform: 'scale(0.9)', offset: 0.3, easing }, { transform: 'scale(1.06)', offset: 0.65, easing }, { transform: 'scale(1)' }];

export function pressHero(el, fn) {
  if (!el || typeof el.animate !== 'function') { fn(); return; } // vieux navigateur, tests
  if (el.dataset.pressing) return;
  el.dataset.pressing = '1';
  let done = false;
  const go = () => { if (done) return; done = true; delete el.dataset.pressing; fn(); };
  let calm = false;
  try { calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* rien */ }
  try {
    const wave = el.animate(WAVE, { duration: 520, easing: 'ease-out' });
    // « moins d'animations » demandé par le téléphone : la lumière seulement, rien ne bouge
    const main = calm ? wave : el.animate(PRESS, { duration: 520 });
    main.onfinish = go;
    main.oncancel = go;
    setTimeout(go, 1500); // sécurité : page en arrière-plan, animation jamais terminée
  } catch (e) { go(); }
}
