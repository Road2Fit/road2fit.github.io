import { cleanAvatar } from '../anim/avatar';
import { sessionFocus } from '../coach/focus';
import { isAbsArena } from '../data/muscles';
import { stripEmoji } from '../jsx/jsx-runtime';

const txt = v => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 80) : '');
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const rows = (list, max, keys) => (Array.isArray(list) ? list : []).filter(x => x && typeof x === 'object').slice(0, max).map(x => Object.fromEntries(keys.map(k => [k, txt(x[k])])));
/** Résumé reçu du serveur = écrit par un AUTRE compte : seulement des textes et des nombres, sinon une valeur vide (jamais de plantage). */
export function cleanSummary(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const last = s.lastSession && typeof s.lastSession === 'object' ? s.lastSession : null;
  const items = last ? rows(last.items, 12, ['name', 'icon', 'text']) : [];
  return {
    name: txt(s.name), sport: txt(s.sport), level: num(s.level) || 1, rank: Number.isInteger(s.rank) ? s.rank : null,
    streak: num(s.streak), sessionDays: num(s.sessionDays), weekDays: num(s.weekDays), gameBest: num(s.gameBest),
    avatar: cleanAvatar(s.avatar), // choix connus seulement ; pas encore partagé (ancienne version) = personnage de départ, jamais le mien
    lastSession: items.length && /^\d{4}-\d{2}-\d{2}$/.test(txt(last.date)) ? { date: last.date, items } : null,
    maxima: rows(s.maxima, 60, ['name', 'icon', 'text']),
    exercises: rows(s.exercises, 80, ['name', 'icon', 'muscle', 'level']),
  };
}

const clean = n => stripEmoji(String(n || '')).replace(/\s*\([^)]*\)/g, '').trim();
/** « aujourd’hui », « hier », le jour de la semaine, sinon la date. */
export function dayWord(iso, today) {
  const at = d => new Date(`${d}T12:00:00`);
  const diff = Math.round((at(today) - at(iso)) / 864e5);
  if (Number.isNaN(diff)) return '';
  if (diff <= 0) return 'aujourd’hui';
  if (diff === 1) return 'hier';
  return at(iso).toLocaleDateString('fr-FR', diff < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' });
}

/** Affiche de la dernière séance d'un ami (4.80), faite avec ce que son profil partage déjà : titre, exercice en image, son résultat.
 *  null si aucune séance publiée. */
export function friendPoster(summary, today) {
  const last = summary && summary.lastSession;
  if (!last || !last.date || !Array.isArray(last.items) || !last.items.length) return null;
  const muscle = {};
  (Array.isArray(summary.exercises) ? summary.exercises : []).forEach(x => { if (x) muscle[x.name] = x.muscle; });
  const items = last.items.filter(Boolean).map(x => ({ ...x, arena: muscle[x.name] || '' }));
  const strength = items.filter(x => x.arena && x.arena !== 'Cardio');
  const fc = sessionFocus(strength);
  const star = strength.find(x => !isAbsArena(x.arena)) || strength[0] || items[0];
  if (!star) return null;
  const cardio = !strength.length;
  return { day: last.date, when: dayWord(last.date, today), title: cardio ? clean(star.name) : fc ? fc.label : 'Abdos', line: cardio ? String(star.text || '') : `${clean(star.name)} · ${star.text || ''}`, more: items.length - 1, name: star.name, icon: star.icon, cardio };
}
