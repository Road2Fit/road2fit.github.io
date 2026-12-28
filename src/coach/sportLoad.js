// 4.67 : travail musculaire des séances de sport et de cardio (4 dernières semaines), en « séries équivalentes » :
// heures × poids du muscle (data/sportMuscles.js) × SETS_PER_HOUR × effort (ressenti). Compté dans l'équilibre des muscles
// (coachBalance) et utilisé par le coach : un muscle déjà bien servi par la musculation + le sport a une série de moins.
import { noVolume } from '../data/moveLibrary';
import { SETS_PER_HOUR, sportMusclesOf } from '../data/sportMuscles';
import { getAllEntries } from '../lib/quests';
import { addDaysISO } from '../lib/dates';
import { zoneParts } from '../lib/unilateral';
import { arenaBand, arenasOf, coarseOf, isOptimized } from '../data/muscles';

const r1 = x => Math.round(x * 10) / 10;

/** Minutes d'une séance de sport / cardio. */
export function sportMinutes(e) {
  const d = Number(e.durationMin) || 0;
  if (d > 0) return d;
  return e.quest && e.quest.unit === 'min' ? Number(e.value) || 0 : 0;
}

/** Facteur d'effort : ressenti 6 = 1 ; 3 → 0,5 ; 9 → 1,5 (sans ressenti : 1). */
export const effortFactor = rpe => {
  const r = Number(rpe);
  return r > 0 ? Math.max(0.5, Math.min(1.5, r / 6)) : 1;
};

/** Séries équivalentes d'UNE séance pour chaque muscle précis. */
export function sportSetsOf(e) {
  const h = sportMinutes(e) / 60;
  if (!(h > 0)) return {};
  const f = effortFactor(e.rpe);
  const out = {};
  Object.entries(sportMusclesOf(e.quest)).forEach(([m, w]) => { out[m] = h * w * SETS_PER_HOUR * f; });
  return out;
}

/**
 * Sport et cardio des 28 derniers jours : `sets` = séries équivalentes au total par muscle précis, `days` = jours où le muscle
 * a été bien sollicité (poids ≥ 0,5), `list` = activités (nom, minutes, séances), `total` = minutes.
 */
export function sportLoad(state, today) {
  const from = addDaysISO(today, -27);
  const sets = {}, days = {}, acts = {};
  getAllEntries(state).filter(e => e.quest.type === 'cardio' && e.date >= from && e.date <= today).forEach(e => {
    const s = sportSetsOf(e);
    const mus = sportMusclesOf(e.quest);
    Object.entries(s).forEach(([m, v]) => {
      sets[m] = (sets[m] || 0) + v;
      if (mus[m] >= 0.5) (days[m] = days[m] || new Set()).add(e.date);
    });
    const min = sportMinutes(e);
    if (min > 0 && Object.keys(s).length) {
      const a = acts[e.quest.id] = acts[e.quest.id] || { name: e.quest.name, minutes: 0, n: 0, muscles: mus };
      a.minutes += min; a.n += 1;
    }
  });
  const list = Object.values(acts).sort((a, b) => b.minutes - a.minutes);
  return { sets, days, list, total: list.reduce((t, a) => t + a.minutes, 0) };
}

/** Séries équivalentes PAR SEMAINE par muscle précis (moyenne sur 4 semaines). */
export function sportWeekly(state, today) {
  const { sets } = sportLoad(state, today);
  return Object.fromEntries(Object.entries(sets).map(([m, v]) => [m, r1(v / 4)]));
}

/** Ligne pour le coach IA. */
export function sportLoadLine(state, today) {
  const { list } = sportLoad(state, today);
  if (!list.length) return '';
  const w = Object.entries(sportWeekly(state, today)).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]);
  return `Sport et cardio (4 dernières semaines) : ${list.map(a => `${a.name} ${Math.round(a.minutes / 60 * 10) / 10} h en ${a.n} séance(s)`).join(', ')}. Comptés dans l'équilibre des muscles en séries équivalentes par semaine (estimation de l'appli : ${String(SETS_PER_HOUR).replace('.', ',')} série par heure pour un muscle très sollicité) : ${w.map(([m, v]) => `${m} ${String(v).replace('.', ',')}`).join(', ')}.`;
}

/**
 * Groupes déjà bien servis grâce au sport : le sport y apporte au moins MIN_SPORT séries équivalentes par semaine ET
 * musculation + sport atteignent la cible (« good ») du groupe. Le coach y retire une série (jamais sous 2) : c'est la demande
 * de Gabin (« si le volley fait travailler mes jambes, j'ai besoin de moins de jambes »). Map groupe → { sport, total, good }.
 */
export const MIN_SPORT = 2;
export function sportCovered(state, iso) {
  const out = new Map();
  const from = addDaysISO(iso, -27);
  const entries = getAllEntries(state).filter(e => e.date >= from && e.date < iso);
  const sport = {}, str = {};
  entries.filter(e => e.quest.type === 'cardio').forEach(e => {
    const per = {};
    Object.entries(sportSetsOf(e)).forEach(([m, v]) => { const a = isOptimized() ? m : coarseOf(m); per[a] = Math.max(per[a] || 0, v); });
    Object.entries(per).forEach(([a, v]) => { sport[a] = (sport[a] || 0) + v; });
  });
  if (!Object.keys(sport).length) return out;
  entries.filter(e => e.quest.type === 'strength' && !noVolume(e.quest.catalogId)).forEach(e => {
    zoneParts(e.quest, e).forEach(({ quest, n }) => arenasOf(quest).forEach((a, i) => { str[a] = (str[a] || 0) + (i === 0 ? n : n / 2); }));
  });
  Object.entries(sport).forEach(([a, v]) => {
    const s = v / 4, total = ((str[a] || 0) + v) / 4, good = arenaBand(a).good;
    if (s >= MIN_SPORT && total >= good) out.set(a, { sport: r1(s), total: r1(total), good });
  });
  return out;
}
