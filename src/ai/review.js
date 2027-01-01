// 5.7 : relecture critique de la prochaine séance par le coach IA (tâche « review » de la fonction coach-ai).
// L'appli prépare les faits (séance, séries de la semaine par muscle, max connus, réglages intouchables, conclusions passées) ;
// l'IA critique et propose ; normalizeReview ne garde que ce qui est valable, et applyChanges (coach/review.js) a le dernier mot.
import { COACH_DAY_NAMES, coachDow, getCoachSettings } from '../coach/settings';
import { exStylesOf } from '../coach/contraction';
import { coachDayInfo } from '../coach/planning';
import { lessonText, liveLessons } from '../coach/lessons';
import { isOwnChoice, knownMaxes, selfReview, stampChanges, weekSets } from '../coach/review';
import { reviewAllowed } from '../coach/sessions';
import { doable } from '../coach/equipment';
import { EXERCISE_CATALOG } from '../data/catalog';
import { arenaOf } from '../data/muscles';
import { assistText } from '../lib/assist';
import { callAi } from './client';
import { catalogText, coachContext } from './context';

const n1 = v => Math.round((Number(v) || 0) * 10) / 10;
const clip = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);

/** Les faits à critiquer, calculés par l'appli (l'IA n'a aucune addition à faire). */
export function reviewFacts(state, session, { iso = session.date, rating = null, custom = false } = {}) {
  const coach = getCoachSettings(state);
  const exSt = exStylesOf(state.coach, iso);
  const byId = Object.fromEntries((state.quests || []).map(q => [q.id, q]));
  const L = [`Séance à relire : ${COACH_DAY_NAMES[coachDow(iso)]} ${iso}${session.typeLabel ? `, type ${session.typeLabel}` : ''}, environ ${session.estMin} min${Number(coach.sessionMinutes) ? ` (durée voulue : ${coach.sessionMinutes} min)` : ''}${session.light ? ', ALLÉGÉE exprès (semaine allégée ou fatigue) : ne charge pas plus' : ''}${custom ? ', modifiée par la personne' : ''}.`];
  session.exercises.forEach(e => {
    const q = byId[e.baseId || e.questId] || {};
    const reps = Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps;
    const m = e.kind === 'load' ? knownMaxes(state, q, iso) : {};
    const pct = v => `${n1(v)} kg (la charge prévue = ${Math.round((e.load / v) * 100)} %)`;
    L.push(`- ${e.questId} | ${e.name} | ${arenaOf(q)} | ${Number(e.baseSets) || e.sets} x ${reps.join('-')}${e.timed ? ' s' : ''}${e.kind === 'load' ? ` à ${n1(e.load)} kg` : e.kind === 'assisted' ? ` (${assistText(e.assist)})` : ''} | repos ${e.restSec} s | forme ${e.method || 'straight'}${m.est ? ` | max estimé d'après ses dernières séances ${pct(m.est)}` : ''}${m.record ? ` | record saisi${m.date ? ` le ${m.date}` : ''} ${pct(m.record)}` : ''}${isOwnChoice(state, e, exSt) ? ' | RÉGLÉ PAR LA PERSONNE : intouchable' : ''}`);
  });
  const wk = weekSets(state, session, iso);
  L.push(`Séries par muscle sur 7 jours (6 jours d'avant + cette séance, sauts non comptés) : ${Object.entries(wk).map(([g, v]) => `${g} ${v.before} + ${v.here} = ${v.before + v.here}`).join(' ; ') || 'aucune'}.`);
  const own = selfReview(state, session, { exStyles: exSt });
  const seen = [...own.points.map(p => `${p.text}${p.fix ? ` ${p.fix}` : ''}`), ...own.ideas.map(i => `${i.name} : ${i.why}`), ...(rating ? rating.items.filter(i => i.level !== 'ok').map(i => i.text) : [])];
  L.push(`Première critique faite par l'appli : ${seen.length ? seen.join(' / ') : 'rien à signaler'}.${rating ? ` Note de l'appli : ${rating.score}/10.` : ''}`);
  const inS = new Set(session.exercises.map(e => e.questId));
  const can = [...reviewAllowed(state, iso, coachDayInfo(iso, coach), session)].filter(id => !inS.has(id));
  L.push(`Autres exercices suivis possibles ce jour-là (seuls newQuestId permis) : ${can.length ? can.map(id => `${id} (${byId[id].name})`).join(', ') : 'aucun'}.`);
  const ins = coach.insights || [];
  L.push(`Tes conclusions des relectures passées : ${ins.length ? ins.map(i => `[${i.id}] ${i.at} ${i.text}`).join(' ; ') : 'aucune pour l’instant'}.`);
  const les = coach.lessons || [];
  if (les.length) L.push(`Règles que l'appli applique déjà seule grâce à toi : ${liveLessons(coach).map(l => lessonText(l, state.quests)).join(' ; ') || 'aucune'}.${les.some(l => l.off) ? ` Corrections que la personne a ANNULÉES, ne les repropose pas : ${les.filter(l => l.off).map(l => lessonText(l, state.quests)).join(' ; ')}.` : ''}`);
  return L.join('\n');
}

/** Réponse de l'IA → relecture sûre : identifiants connus, nombres plausibles, textes courts. */
export function normalizeReview(state, session, data) {
  const coach = getCoachSettings(state);
  const d = data && typeof data === 'object' ? data : {};
  const ids = new Set(session.exercises.map(e => e.questId));
  const quests = new Set((state.quests || []).map(q => q.id));
  const owned = new Set((state.quests || []).map(q => q.catalogId));
  const pos = (v, max) => (Number(v) > 0 && Number(v) <= max ? Number(v) : 0);
  const changes = (Array.isArray(d.changes) ? d.changes : []).slice(0, 6).map(c => {
    const why = clip(c && c.why, 200);
    if (!c || !why) return null;
    if (c.type === 'add') return quests.has(c.newQuestId) && !ids.has(c.newQuestId) ? { type: 'add', newQuestId: c.newQuestId, why } : null;
    if (!ids.has(c.questId)) return null;
    if (c.type === 'drop') return { type: 'drop', questId: c.questId, why };
    if (c.type === 'swap') return quests.has(c.newQuestId) && !ids.has(c.newQuestId) ? { type: 'swap', questId: c.questId, newQuestId: c.newQuestId, why } : null;
    if (c.type !== 'set') return null;
    const sets = pos(c.sets, 6); const reps = pos(c.reps, 30); const load = pos(c.load, 500);
    return sets || reps || load ? { type: 'set', questId: c.questId, ...(sets ? { sets } : {}), ...(reps ? { reps } : {}), ...(load ? { load } : {}), why } : null;
  }).filter(Boolean);
  const ideas = (Array.isArray(d.ideas) ? d.ideas : []).slice(0, 2).map(i => {
    const c = EXERCISE_CATALOG.find(x => x.id === (i && i.catalogId));
    return c && c.type === 'strength' && !owned.has(c.id) && doable(c, coach) ? { catalogId: c.id, name: c.name, why: clip(i.why, 200) } : null;
  }).filter(Boolean);
  const known = new Set((coach.insights || []).map(i => i.id));
  return {
    verdict: clip(d.verdict, 240),
    points: (Array.isArray(d.points) ? d.points : []).map(p => clip(p, 240)).filter(Boolean).slice(0, 4),
    changes: stampChanges(state, changes), ideas,
    learn: (Array.isArray(d.learn) ? d.learn : []).map(t => clip(t, 220)).filter(Boolean).slice(0, 3),
    forget: (Array.isArray(d.forget) ? d.forget : []).filter(id => known.has(id)),
  };
}

/** Demande la relecture (1 demande du quota). Lance une AiError en cas d'échec : la séance reste celle de l'appli. */
export async function askReview(state, session, today, opts = {}) {
  const data = await callAi('review', { facts: reviewFacts(state, session, opts), context: coachContext(state, today), catalog: catalogText() }, { timeoutMs: 120000 });
  return normalizeReview(state, session, data);
}
