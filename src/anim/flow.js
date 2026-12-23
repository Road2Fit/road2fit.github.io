// Mouvement fluide (4.68) : on donne les étapes d'un geste et leur moment, `flow` calcule toutes les images entre elles
// (courbe d'Hermite, sans arrêt à chaque étape : un saut ne s'arrête pas en l'air). Le résultat = une liste de poses « linear ».
import { solvePose } from './skeleton';

const clamp = v => Math.max(0, Math.min(1, v));
/** Valeur au temps t ; keys = [[temps, valeur, pente?]]. La pente est nulle aux extrêmes (pas de dépassement). */
export function track(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
  const [a, b] = [keys[i], keys[i + 1]]; const h = b[0] - a[0]; const x = clamp((t - a[0]) / h);
  const slope = j => {
    const k = keys[j]; if (k[2] !== undefined) return k[2];
    const l = keys[j - 1]; const n = keys[j + 1]; if (!l || !n) return 0;
    const d1 = (k[1] - l[1]) / (k[0] - l[0]); const d2 = (n[1] - k[1]) / (n[0] - k[0]);
    return d1 * d2 <= 0 ? 0 : (2 * d1 * d2) / (d1 + d2);
  };
  const x2 = x * x; const x3 = x2 * x;
  return a[1] * (2 * x3 - 3 * x2 + 1) + slope(i) * h * (x3 - 2 * x2 + x) + b[1] * (3 * x2 - 2 * x3) + slope(i + 1) * h * (x3 - x2);
}

const PAIRS = ['hip', 'foot', 'hand', 'arm', 'leg', 'farFoot', 'farHand', 'farArm', 'kneeAt', 'elbowAt', 'farKneeAt', 'farElbowAt'];
/** steps = [[secondes, pose], …] : première et dernière poses identiques pour un cycle qui recommence sans saut. */
export function flow(steps, n = 72) {
  const mixArm = steps.some(([, p]) => p.arm) && steps.some(([, p]) => p.hand);
  const mixLeg = steps.some(([, p]) => p.leg) && steps.some(([, p]) => p.foot);
  const S = steps.map(([t, p]) => {
    const j = solvePose(p); const q = { ...p };
    if (mixArm) { q.hand = j.wrist; delete q.arm; }
    if (mixLeg) { q.foot = j.ankle; delete q.leg; }
    return [t, q];
  });
  const far = { farArm: 'arm', farHand: 'hand', farFoot: 'foot' };
  const has = k => S.some(([, p]) => p[k] !== undefined);
  const get = (p, k) => (p[k] !== undefined ? p[k] : far[k] ? p[far[k]] : k === 'farToe' ? p.toe || 0 : k === 'handBend' ? 1 : k === 'footBend' ? -1 : 0);
  const nums = [...new Set(S.flatMap(([, p]) => Object.keys(p).filter(k => typeof p[k] === 'number')))];
  const end = S[S.length - 1][0]; const out = [];
  for (let i = 0; i <= n; i++) {
    const t = (end * i) / n; const p = { raw: true };
    PAIRS.filter(has).forEach(k => { p[k] = [0, 1].map(c => track(S.map(([s, q]) => [s, get(q, k)[c]]), t)); });
    nums.forEach(k => { p[k] = track(S.map(([s, q]) => [s, get(q, k)]), t); });
    const j = solvePose(p); // cibles ramenées à portée des membres
    if (p.hand) p.hand = j.wrist;
    if (p.foot) p.foot = j.ankle;
    if (p.farFoot) p.farFoot = j.farAnkle;
    out.push(p);
  }
  out.linear = true;
  return out;
}
