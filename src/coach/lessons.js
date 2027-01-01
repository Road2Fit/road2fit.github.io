// 5.8 (Gabin : « on utilise l'analyse du coach IA au début, et après il n'y a plus besoin ») : ce que l'appli retient des
// relectures du coach IA, pour l'appliquer SEULE ensuite.
//  - coach.lessons : règles tirées de ses corrections, chacune avec sa condition (une correction du jour n'est pas une loi :
//    « 2 séries suffisent » ne vaut que si le muscle a déjà autant travaillé dans la semaine). Jamais une charge : elle suit
//    les séances de la personne.
//  - coach.reviewLog : situations déjà relues (type de séance + objectifs + profil + douleurs). L'IA n'est rappelée que si c'est nouveau.
import { addDaysISO } from '../lib/dates';
import { allGoals } from './goals';
import { painFor, painsOf } from './pains';

export const LESSON_DAYS = 120;  // au-delà, sans nouvelle relecture qui la confirme, la règle est oubliée
export const RECHECK_DAYS = 42;  // une situation connue est relue à nouveau après 6 semaines
export const MAX_REVIEWS = 2;    // au plus au début, par situation ; ensuite 1 contrôle toutes les 6 semaines
const MAX_LESSONS = 24;
const MAX_LOG = 12;

export const goalsKey = coach => allGoals(coach).map(g => [g.kind, g.questId || g.arena || g.sport || '', g.target || '', g.load || ''].join(':')).sort().join(',');
const painsKey = coach => painsOf(coach).map(p => `${p.zone}${p.side || ''}`).sort().join(',');
/** Cadre d'une règle : objectifs, profil de travail, douleurs. Il change → la règle ne s'applique plus. */
export const frameKey = (coach, profile) => `${goalsKey(coach)}|${profile || 'auto'}|${painsKey(coach)}`;
const typeKey = s => s.type || s.templateId || '';

const lessonId = l => [l.kind, l.questId || '', l.newQuestId || '', l.type || ''].join(':');
// (`until` : remplacée par une règle plus récente ; elle sert encore le jour de la relecture, qui parlait de la séance avec elle)
const usable = (coach, l, iso) => !l.off && iso > l.day && (!l.until || iso <= l.until) && iso <= addDaysISO(l.at, LESSON_DAYS);

/** Répétitions retenues par exercice ce jour-là : { questId: reps } (profileOpts → targets.js) */
export function learnedReps(coach, iso, profile, quests = []) {
  const out = {};
  const f = frameKey(coach, profile);
  (coach.lessons || []).forEach(l => { if (l.kind === 'reps' && l.zone && l.frame === f && usable(coach, l, iso)) out[l.questId] = l.reps; });
  Object.keys(out).forEach(id => { const q = quests.find(x => x.id === id); if (!q || painFor(q, coach)) delete out[id]; }); // zone douloureuse : jamais plus lourd
  return out;
}

/**
 * Corrections à appliquer à cette séance d'après les règles retenues (format de review.js applyChanges).
 * @param ctx { iso, profile, week: { muscle: { before } }, groupOf(questId), strength: [ids] }
 */
export function lessonChanges(coach, session, { iso, profile, week, groupOf }) {
  const f = frameKey(coach, profile);
  const before = id => ((week || {})[groupOf(id)] || { before: 0 }).before;
  const get = id => session.exercises.find(e => e.questId === id);
  return (coach.lessons || []).filter(l => l.frame === f && usable(coach, l, iso) && (!l.type || l.type === typeKey(session))).map(l => {
    const e = l.questId ? get(l.questId) : null;
    if (l.kind === 'sets') {
      if (!e) return null;
      const n = Number(e.baseSets) || e.sets;
      if (l.dir < 0 ? n <= l.sets || (l.before !== null && before(l.questId) < l.before) : n >= l.sets || (l.before !== null && before(l.questId) > l.before)) return null;
      return { type: 'set', questId: l.questId, sets: l.sets, why: l.why };
    }
    if (l.kind === 'reps') return !l.zone && e && Math.max(...(e.baseReps || e.targetReps)) > l.reps ? { type: 'set', questId: l.questId, reps: l.reps, why: l.why } : null;
    if (l.kind === 'swap') return e && !get(l.newQuestId) ? { type: 'swap', questId: l.questId, newQuestId: l.newQuestId, why: l.why } : null;
    if (l.kind === 'add') return !get(l.newQuestId) && before(l.newQuestId) <= l.before ? { type: 'add', newQuestId: l.newQuestId, why: l.why } : null;
    if (l.kind === 'drop') return e && before(l.questId) >= l.before ? { type: 'drop', questId: l.questId, why: l.why } : null;
    return null;
  }).filter(Boolean);
}

/** Règles tirées des corrections appliquées à cette séance. `own` : séance de la personne (rien sur le choix des exercices). */
export function lessonsFrom(coach, session, changes, { iso, today, profile, week, groupOf, isJump, own = false }) {
  const f = frameKey(coach, profile);
  const before = id => ((week || {})[groupOf(id)] || { before: 0 }).before;
  const base = { frame: f, day: iso, at: today };
  return (changes || []).flatMap(c => {
    const e = c.questId ? session.exercises.find(x => x.questId === c.questId) : null;
    const why = c.why || '';
    if (c.type === 'set' && e) {
      const out = [];
      const n = Number(e.baseSets) || e.sets;
      const reps = e.baseReps || e.targetReps;
      if (c.sets && c.sets !== n && (c.sets > n || isJump(e) || before(c.questId) > 0)) out.push({ ...base, kind: 'sets', questId: c.questId, sets: c.sets, dir: c.sets < n ? -1 : 1, before: isJump(e) ? null : before(c.questId), why });
      if (c.reps && !e.timed && (c.reps < Math.min(...reps) || c.reps > Math.max(...reps))) {
        if (e.kind === 'load') out.push({ ...base, kind: 'reps', zone: true, questId: c.questId, reps: c.reps, why });
        else if (c.reps < Math.max(...reps) && isJump(e)) out.push({ ...base, kind: 'reps', questId: c.questId, reps: c.reps, why }); // au poids du corps, les répétitions montent avec les progrès : rien à figer
      }
      return out;
    }
    if (own) return [];
    const type = typeKey(session);
    if (c.type === 'swap') return [{ ...base, kind: 'swap', type, questId: c.questId, newQuestId: c.newQuestId, why }];
    if (c.type === 'add') return [{ ...base, kind: 'add', type, newQuestId: c.newQuestId, before: before(c.newQuestId), why }];
    if (c.type === 'drop' && e && before(c.questId) > 0) return [{ ...base, kind: 'drop', type, questId: c.questId, before: before(c.questId), why }];
    return [];
  });
}

/** Ajoute des règles : la plus récente remplace l'ancienne sur le même sujet ; les règles contraires et périmées partent. */
export function addLessons(coach, list, today) {
  if (!list.length) return coach;
  const fresh = [...new Map(list.map(l => [lessonId(l), l])).values()]; // un seul `id` par règle (fusion entre appareils)
  const ids = new Set(fresh.map(lessonId));
  const clash = l => list.some(n => (n.kind === 'add' && l.kind === 'drop' && l.questId === n.newQuestId) || (n.kind === 'drop' && l.kind !== 'sets' && l.newQuestId === n.questId) || (n.kind === 'swap' && l.kind === 'swap' && l.questId === n.newQuestId && l.newQuestId === n.questId));
  const day = fresh[0].day;
  const old = (coach.lessons || []).filter(l => today <= addDaysISO(l.at, LESSON_DAYS) && !(l.until && l.until < today))
    .map(l => (!l.until && (ids.has(lessonId(l)) || clash(l)) ? { ...l, until: day } : l)).filter(l => !(l.until && l.day >= l.until));
  return { ...coach, lessons: [...old, ...fresh.map(l => ({ ...l, id: `${lessonId(l)}@${l.day}` }))].slice(-MAX_LESSONS) };
}
export const dropLesson = (coach, id) => ({ ...coach, lessons: (coach.lessons || []).filter(l => l.id !== id) });
/** « Annuler les corrections » d'un jour : les règles qui en viennent ne servent plus non plus. */
export const switchLessons = (coach, day, off) => ((coach.lessons || []).some(l => l.day === day) ? { ...coach, lessons: coach.lessons.map(l => (l.day === day ? { ...l, off } : l)) } : coach);

/** Une relecture sans rien à redire sur ces règles les confirme : leur durée repart. */
export function renewLessons(coach, session, profile, today) {
  const f = frameKey(coach, profile);
  const has = id => session.exercises.some(e => e.questId === id);
  return (coach.lessons || []).length ? { ...coach, lessons: coach.lessons.map(l => (!l.off && !l.until && l.frame === f && (l.type ? l.type === typeKey(session) : has(l.questId)) ? { ...l, at: today } : l)) } : coach;
}
/** Règles à montrer : ni annulées, ni remplacées. */
export const liveLessons = coach => (coach.lessons || []).filter(l => !l.off && !l.until);

export const situationKey = (coach, session, profile) => `${typeKey(session)}|${frameKey(coach, profile)}`;

/**
 * L'IA a-t-elle quelque chose à apprendre de cette séance ? Non si : séance allégée (règles de l'appli) ; situation déjà relue sans
 * correction dans les 6 semaines ; ou déjà 2 relectures. Oui si la situation est nouvelle, ou si 2 exercices ne lui ont jamais été montrés.
 */
export function needsReview(coach, session, profile, today) {
  if (session.light) return false;
  const r = (coach.reviewLog || {})[situationKey(coach, session, profile)];
  if (!r || today > addDaysISO(r.from, RECHECK_DAYS)) return true;
  if (r.n >= MAX_REVIEWS) return false;
  return !r.clean || session.exercises.filter(e => !(r.seen || []).includes(e.questId)).length >= 2;
}
export function logReview(coach, session, profile, clean, today) {
  const k = situationKey(coach, session, profile);
  const all = coach.reviewLog || {};
  const old = all[k] && today <= addDaysISO(all[k].from, RECHECK_DAYS) ? all[k] : { from: today, n: all[k] ? MAX_REVIEWS - 1 : 0, seen: (all[k] && all[k].seen) || [] };
  const next = { from: old.from, n: old.n + 1, clean: !!clean, seen: [...new Set([...old.seen, ...session.exercises.map(e => e.questId)])].slice(-60) };
  const keep = Object.entries(all).filter(([x, v]) => x !== k && today <= addDaysISO(v.from, LESSON_DAYS)).slice(-(MAX_LOG - 1));
  return { ...coach, reviewLog: { ...Object.fromEntries(keep), [k]: next } };
}

/** Une règle en clair, pour la mémoire du coach. */
export function lessonText(l, quests) {
  const name = id => ((quests || []).find(q => q.id === id) || {}).name || 'Exercice retiré';
  const s = n => `${n} série${n > 1 ? 's' : ''}`;
  if (l.kind === 'sets') return `${name(l.questId)} : ${s(l.sets)}${l.before === null ? '' : l.dir < 0 ? (l.before ? ` si ce muscle a déjà fait au moins ${s(l.before)} dans la semaine` : '') : ` si ce muscle n’a pas fait plus de ${s(l.before)} dans la semaine`}`;
  if (l.kind === 'reps') return `${name(l.questId)} : autour de ${l.reps} répétitions`;
  if (l.kind === 'swap') return `${name(l.newQuestId)} à la place de ${name(l.questId)}`;
  if (l.kind === 'add') return `${name(l.newQuestId)} ajouté quand ce muscle a peu travaillé`;
  return `${name(l.questId)} retiré quand ce muscle a déjà bien travaillé`;
}
