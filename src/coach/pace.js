// 4.75 (Gabin : « adapte petit à petit le temps estimé des séances aux habitudes de l'utilisateur ») : rythme réel de la personne.
// Trois mesures, apprises séance après séance : set = temps entre deux séries par rapport au calcul (1 = pareil),
// change = minutes pour passer à l'exercice suivant (rangement, réglage, échauffement), start = minutes de mise en route.
// État global du module, posé par useGameState (comme le mode des muscles) : toutes les durées estimées le lisent (methods.js).
export const BASE_PACE = { set: 1, change: 1, start: 5, n: 0 };
export const MAX_TIMES = 30; // séances gardées
const LIMITS = { set: [0.6, 2], change: [0, 8], start: [0, 20] };
const bound = (k, v) => Math.max(LIMITS[k][0], Math.min(LIMITS[k][1], v));

/** Séances mesurées (la plus ancienne d'abord) → rythme. La 1re séance compte pour moitié, puis le poids baisse jusqu'à 1/5 :
 *  l'estimation bouge vite au début, puis suit les habitudes récentes sans sursauter pour une séance inhabituelle. */
export function learnPace(times) {
  const list = (Array.isArray(times) ? times : []).filter(t => t && t.id && t.date).sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id))).slice(-MAX_TIMES);
  const out = { ...BASE_PACE, n: list.length };
  ['set', 'change', 'start'].forEach(k => {
    let n = 0;
    list.forEach(t => {
      if (typeof t[k] !== 'number' || !Number.isFinite(t[k])) return;
      n += 1;
      out[k] += Math.max(0.2, 1 / (n + 1)) * (bound(k, t[k]) - out[k]);
    });
  });
  return out;
}

let current = BASE_PACE;
let from = null;
/** Pose le rythme de la personne (coach.paceOff = estimation fixe, son choix). */
export function setPace(state) {
  const times = state && !(state.coach && state.coach.paceOff) ? state.sessionTimes : null;
  if (times === from) return;
  from = times;
  current = times && times.length ? learnPace(times) : BASE_PACE;
}
export const currentPace = () => current;

const fr = v => String(Math.round(v * 10) / 10).replace('.', ',');
/** Le rythme en clair (réglages, coach IA). '' tant que rien n'est mesuré. */
export function paceText(p = current) {
  if (!p.n) return '';
  const pct = Math.round((p.set - 1) * 100);
  return `${p.n > 1 ? `${p.n} séances mesurées` : '1 séance mesurée'} : ${Math.abs(pct) < 3 ? 'séries et repos comme prévu' : `séries et repos ${Math.abs(pct)} % plus ${pct > 0 ? 'longs' : 'courts'} que prévu`}, ${fr(p.change)} min pour changer d’exercice, ${fr(p.start)} min de mise en route`;
}
