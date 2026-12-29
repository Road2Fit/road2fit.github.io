// « Ton permis » (4.80) : quatre notes sur 100, d'après des calculs qui existent déjà dans l'appli. Fonction pure, testée.
import { coachBalance } from '../coach/advice';
import { heartBalance } from '../coach/cardio';
import { getCoachSettings } from '../coach/settings';
import { relativeStrength } from '../coach/startSuggestion';
import { EXERCISE_CATALOG } from '../data/catalog';
import { addDaysISO } from './dates';
import { getAllEntries } from './quests';

const DAYS = 28;
const pct = v => Math.round(Math.max(0, Math.min(1, v)) * 100);

export const PERMIT_HELP = [
  ['Force', 'tes charges max estimées, comparées à celles d’un débutant (40 = débutant, 100 = 2,5 fois plus).'],
  ['Régularité', 'tes jours d’entraînement des 4 dernières semaines, par rapport à ce que tu as prévu.'],
  ['Endurance', 'tes minutes de cardio par semaine, par rapport au repère du coach.'],
  ['Équilibre', 'tes muscles, par rapport à la bonne dose de séries par semaine.'],
];

/** [{ id, label, value }] : value entre 0 et 100, ou null si rien à mesurer. */
export function permitScores(state, today) {
  const force = relativeStrength(state, null, today, EXERCISE_CATALOG);
  const from = addDaysISO(today, -(DAYS - 1));
  const days = new Set(getAllEntries(state).filter(e => e.date >= from && e.date <= today).map(e => e.date)).size;
  const planned = Math.max(1, Number(getCoachSettings(state).sessionsPerWeek) || 3) * (DAYS / 7);
  const heart = heartBalance(state, today);
  const rows = coachBalance(state, today).rows;
  return [
    { id: 'force', label: 'Force', value: force.used.length ? pct(force.level / 2.5) : null },
    { id: 'regularity', label: 'Régularité', value: pct(days / planned) },
    { id: 'endurance', label: 'Endurance', value: pct(Math.max(heart.avg, heart.week.points) / heart.band.good) },
    { id: 'balance', label: 'Équilibre', value: rows.length ? pct(rows.reduce((s, r) => s + Math.min(1, r.avg / r.band.good), 0) / rows.length) : null },
  ];
}
