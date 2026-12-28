// 4.66 : mode « Pro » : séries par semaine de chaque portion musculaire (4 dernières semaines), comme coachBalance pour les muscles.
// Principal = 1 série, secondaire = 0,5. Pas de repère chiffré par portion (les études donnent des repères par muscle) :
// on compare les portions d'un même muscle entre elles (« peu travaillée » = moins d'un tiers de la mieux servie).
import { noVolume } from '../data/moveLibrary';
import { PRO_MUSCLES, proMusclesOf, catalogForPro, proInfo } from '../data/proMuscles';
import { getAllEntries } from '../lib/quests';
import { addDaysISO } from '../lib/dates';
import { EXERCISE_CATALOG } from '../data/catalog';
import { doable } from './equipment';
import { zoneParts } from '../lib/unilateral';

const r1 = x => Math.round(x * 10) / 10;

/** { rows: [{ id, label, parent, avg, share, lagging }], byParent: { parent: rows[] } } */
export function proBalance(state, today) {
  const from = addDaysISO(today, -27);
  const sets = Object.fromEntries(PRO_MUSCLES.map(m => [m.id, 0]));
  getAllEntries(state).filter(e => e.quest.type === 'strength' && !noVolume(e.quest.catalogId) && e.date >= from && e.date <= today).forEach(e => {
    zoneParts(e.quest, e).forEach(({ quest, n }) => proMusclesOf(quest).forEach(m => { sets[m.id] += n * m.w; }));
  });
  const rows = PRO_MUSCLES.map(m => ({ id: m.id, label: m.label, short: m.short, parent: m.parent, avg: r1(sets[m.id] / 4) }));
  const byParent = {};
  rows.forEach(r => { (byParent[r.parent] = byParent[r.parent] || []).push(r); });
  Object.values(byParent).forEach(list => {
    const best = Math.max(0, ...list.map(r => r.avg));
    list.forEach(r => { r.share = best > 0 ? r1(r.avg / best) : 0; r.lagging = list.length > 1 && best >= 2 && r.avg < best / 3; });
  });
  return { rows, byParent };
}

/** Exercices conseillés pour une portion en retard : ceux que la personne suit d'abord, puis le catalogue (faisables). */
export function proSuggest(state, id, n = 2) {
  const ids = catalogForPro(id);
  const coach = (state && state.coach) || {};
  const mine = (state.quests || []).filter(q => q.type === 'strength' && !q.paused && proMusclesOf(q).some(m => m.id === id && m.w === 1));
  const fresh = EXERCISE_CATALOG.filter(c => ids.includes(c.id) && !c.lib && !String(c.id).startsWith('ply_') && !(state.quests || []).some(q => q.catalogId === c.id) && doable(c, coach));
  return { mine: mine.slice(0, n), add: fresh.slice(0, n) };
}

/** Lignes pour le coach IA (mode Pro). */
export function proContextLine(state, today) {
  const { byParent } = proBalance(state, today);
  const parts = Object.entries(byParent).filter(([, l]) => l.length > 1).map(([p, l]) => `${p} : ${l.map(r => `${r.short} ${String(r.avg).replace('.', ',')}${r.lagging ? ' (EN RETARD)' : ''}`).join(', ')}`);
  return `Portions musculaires (mode Pro, séries par semaine sur 4 semaines, principal = 1, secondaire = 0,5) : ${parts.join(' ; ')}.`;
}
export { proInfo };
