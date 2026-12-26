// 4.69.1 (Gabin : « 4 km de marche inclinée à 10 % en 60 minutes » comptés à plat) : UNE seule règle pour compléter un cardio raconté
// (dictée locale, dictée lue par le coach IA, séance racontée au coach IA) : distance, durée et vitesse se déduisent l'une de l'autre,
// la pente en % devient un dénivelé. Ce qui n'a pas été dit est estimé d'après une allure habituelle, et signalé comme tel.
import { calculateCardioCalories, cardioHasElevation, TYPICAL_SPEED } from './calories';

const pos = (v, max) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.min(x, max) : 0; };
const r2 = v => Math.round(v * 100) / 100;
const fr = v => String(Math.round(v * 100) / 100).replace('.', ',');

/**
 * @param said ce qui a été dit : { distanceKm, durationMin, speedKmh, slopePct, elevationM } (0 ou absent = pas dit)
 * @param fallback { km, min } valeurs à prendre si rien ne permet de les déduire
 * Renvoie { distanceKm, durationMin, elevationM, slopePct, estimated (distance ou durée devinée), distEstimated, calories, summary }.
 */
export function completeCardio({ mode = 'run', unit = 'km', rpe = 0, userWeightKg = 80, said = {}, fallback = {} }) {
  const typical = TYPICAL_SPEED[mode] || 0; // course et marche seulement
  const v = pos(said.speedKmh, 80);
  let km = pos(said.distanceKm, 1000);
  let min = pos(said.durationMin, 2880);
  const kmSaid = km > 0;
  if (!km && v && min) km = v * min / 60;
  if (!min && km && v) min = km / v * 60;
  const distKnown = km > 0;
  const estimated = !km && !!(typical || unit === 'km') || !min;
  if (!km && !min) {
    if (unit === 'min' || v) min = pos(fallback.min, 2880) || 30;
    else km = pos(fallback.km, 1000);
    if (!km && !min) min = 30;
    if (v) km = v * min / 60;
  }
  if (!min) min = km / (typical || 10) * 60;
  if (!km && typical) km = typical * min / 60;
  if (!km && unit === 'km') km = pos(fallback.km, 1000);
  km = r2(km);
  min = Math.max(1, Math.round(min));

  const slopeOk = cardioHasElevation(mode);
  let slopePct = slopeOk && Number(said.slopePct) <= 40 ? pos(said.slopePct, 40) : 0; // au-delà de 40 %, ce n'est pas une pente
  let elevationM = slopeOk ? Math.round(pos(said.elevationM, 9000)) : 0;
  if (slopePct) elevationM = Math.round(slopePct / 100 * km * 1000);
  else if (elevationM && km) slopePct = Math.round(elevationM / (km * 10) * 10) / 10;

  const calories = calculateCardioCalories({ cardioMode: mode, distanceKm: km, durationMin: min, elevationM, rpe: rpe || 7, userWeightKg });
  const inclined = mode === 'incline_walk';
  const parts = [!km ? `${min} min` : distKnown ? `${fr(km)} km en ${min} min` : `${min} min · ≈ ${fr(km)} km estimés`];
  if (unit === 'min' && !typical) parts[0] = `${min} min`;
  if (km && distKnown && (inclined || (v && !kmSaid) || slopePct)) parts.push(`${String(Math.round(km / min * 600) / 10).replace('.', ',')} km/h`);
  if (slopePct) parts.push(`pente ${fr(slopePct)} % (D+ ${elevationM} m)`);
  else if (inclined) parts.push('pente non dite (comptée à plat)');
  return { distanceKm: km, durationMin: min, elevationM, slopePct, estimated, distEstimated: !distKnown, calories, summary: parts.join(' · ') };
}

const NUM = '(\\d+(?:\\.\\d+)?)';
const SPEED = [
  new RegExp(`${NUM}\\s*(?:km|kilometres?|bornes?)\\s*(?:/\\s*h\\b|/\\s*heure|-?h\\b|\\s*(?:par|a l['’]?)?\\s*heures?\\b)`),
  new RegExp(`(?:vitesse|allure)\\s*(?:de|a|:)?\\s*${NUM}`),
  new RegExp(`${NUM}\\s*a l['’]?\\s*heure\\b`),
];
const SLOPE = [
  new RegExp(`${NUM}\\s*(?:%|pour\\s*-?\\s*(?:cents?|100)\\b|pourcents?\\b)(?!\\s*(?:de\\b|du\\b|d['’])(?!\\s*(?:pente|inclin|denivele)))`), // « 80 % de ma fréquence max » n'est pas une pente
  new RegExp(`(?:pente|inclinaison|inclinee?|incline)\\s*(?:de|a|:)?\\s*${NUM}(?!\\s*(?:km|kilom|min|h\\b|heure|m\\b|metre|\\d|\\.))`),
];
const CLIMB = [
  new RegExp(`${NUM}\\s*(?:m|metres?)\\s*(?:de\\s*)?(?:denivele|d\\+|de montee|positif)`),
  new RegExp(`(?:denivele|d\\+)\\s*(?:de|positif|positif de|:)?\\s*${NUM}\\s*(?:m\\b|metres?)?`),
];
const first = (list, t) => { for (const re of list) { const m = t.match(re); if (m) return { v: Number(m[1]), text: m[0] }; } return null; };

/** Vitesse, pente et dénivelé dits dans un texte déjà nettoyé (minuscules, sans accents, nombres en chiffres) ; `rest` = le texte sans eux. */
export function readSpeedAndSlope(text) {
  let rest = String(text || '');
  const take = list => { const f = first(list, rest); if (!f) return 0; rest = rest.replace(f.text, ' '); return f.v; };
  const speedKmh = take(SPEED);
  const elevationM = take(CLIMB);
  const slopePct = take(SLOPE);
  return { speedKmh, slopePct, elevationM, rest };
}
