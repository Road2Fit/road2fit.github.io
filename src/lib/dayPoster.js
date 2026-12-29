import { sessionFocus } from '../coach/focus';
import { arenaOf, isAbsArena } from '../data/muscles';
import { stripEmoji } from '../jsx/jsx-runtime';
import { dayCardData } from './dayCard';
import { isStartEntry } from './quests';
import { entryTonnage } from './setLoads';

/** Affiche d'un jour dans le fil du Journal (4.80) : titre, exercice marquant (son geste) et une ligne de progrès. */
export function dayPoster(day) {
  const real = day.items.filter(x => !isStartEntry(x.entry));
  const items = real.length ? real : day.items;
  const data = dayCardData(day);
  const strength = items.filter(x => x.quest.type === 'strength');
  const fc = sessionFocus(strength.map(x => x.quest));
  // l'image doit aller avec le titre : pas d'abdos en vedette d'une séance « Bas du corps »
  const score = x => (fc && isAbsArena(arenaOf(x.quest)) ? -1e8 : 0) + (x.comparison && x.comparison.goalBeaten ? 1e7 : 0) + (x.comparison && x.comparison.improved && !x.comparison.isFirst ? 1e6 : 0) + (entryTonnage(x.entry) || 0) + (x.setsArr || []).length;
  const star = (strength.length ? strength : items).slice().sort((a, b) => score(b) - score(a))[0] || null;
  const name = x => stripEmoji(String(x.quest.name || '')).replace(/\s*\([^)]*\)/g, '').trim();
  const title = strength.length ? (fc ? fc.label : 'Abdos') : star ? name(star) : 'Séance';
  const cardio = items.filter(x => x.quest.type !== 'strength');
  const n = items.length;
  const rows = data.blocks.flatMap(b => b.rows);
  let line = `${n} exercice${n > 1 ? 's' : ''}`;
  if (!strength.length && rows.length === 1) line = rows[0].result;
  else if (strength.length && cardio.length) line = `+ ${name(cardio[0])}`;
  const c = star && star.comparison;
  const short = c && !c.isFirst && c.improved ? c.short : '';
  const up = short ? `${short} · ${name(star)}` : data.wins;
  const d = new Date(`${day.date}T12:00:00`);
  const date = `${d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')} ${d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'short' })}`;
  return { date, title, line, up, star: star ? star.quest : null, cardio: !strength.length };
}
