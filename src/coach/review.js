// 5.7 (Gabin : « je veux que le coach ait le même processus de pensée : qu'il autocritique ce qu'il propose, qu'il modifie en
// fonction, qu'il se le note et s'en rappelle ») : relecture critique d'une séance.
//  1. selfReview : règles de l'appli, sans internet (objectif de force ↔ charge, séries de la SEMAINE par muscle, sauts, rowing) ;
//  2. la relecture du coach IA (ai/review.js) propose les mêmes `changes`, gardés dans coach.reviews[jour] ;
//  3. applyChanges : seul passage pour appliquer une correction, d'où qu'elle vienne. Jamais un réglage de la personne, jamais
//     une charge au-delà de ce qu'elle a montré, jamais une séance moins bien notée qu'avant.
import { fineGroupOf, isAbsArena, isLegArena } from '../data/muscles';
import { doneEntries } from '../lib/quests';
import { addDaysISO } from '../lib/dates';
import { stripAccents } from '../lib/text';
import { estimateQuestMax } from '../lib/maxima';
import { MATCH_LEG_SETS, MAX_PER_MUSCLE, busiest, isJump, sessionLimits, totalSets } from './choice';
import { isCable } from './equipment';
import { focusQuestIds, strengthQuestIds } from './goals';
import { goalsKey, lessonChanges, lessonsFrom } from './lessons';
import { applyMethods } from './methodChoice';
import { sessionMinutes, withMethod } from './methods';
import { painFor } from './pains';
import { activeProfile, profileOpts } from './profiles';
import { restFor } from './rest';
import { coachRateSession } from './rating';
import { coachRealEntries, coachRound, coachStep, getCoachSettings } from './settings';
import { coachSuggestExercises } from './suggest';
import { computeExerciseTarget } from './targets';

// sauts à fond : peu de répétitions, toutes de qualité (pas les sautillements ni les exercices de réception)
const MAX_JUMPS = ['ply_cmj', 'ply_tuck_jump', 'ply_box_jump', 'ply_broad_jump', 'ply_approach_jump', 'ply_block_jump', 'ply_drop_jump', 'ply_squat_jump'];
const JUMP_REPS = 6;
const num = n => String(Math.round(n * 10) / 10).replace('.', ',');
const questOf = state => { const m = Object.fromEntries((state.quests || []).map(q => [q.id, q])); return e => m[e.baseId || e.questId] || e; };

/** Exercice réglé par la personne (crayon, séance dictée, façon choisie, test de max…) : la relecture n'y touche jamais. */
export function isOwnChoice(state, e, exStyles = {}) {
  const q = questOf(state)(e);
  return !!(e.manual || (e.manualSets && !e.fromBase) || e.repsFixed || e.zones || e.dictated || e.repeat || e.fast || e.duo || e.method === 'max_test'
    || exStyles[e.questId] || (q.coachMethod && q.coachMethod !== 'auto'));
}

/** Séries par muscle : 6 jours d'avant + cette séance (les sauts ne comptent pas). → { muscle: { before, here } } */
export function weekSets(state, session, iso = session.date) {
  const Q = questOf(state);
  const out = {};
  const add = (g, k, n) => { if (!g) return; out[g] = out[g] || { before: 0, here: 0 }; out[g][k] += n; };
  const from = addDaysISO(iso, -6);
  (state.quests || []).filter(q => q.type === 'strength' && !isJump(q)).forEach(q => doneEntries(q).forEach(h => {
    if (h.date >= from && h.date < iso) add(fineGroupOf(q), 'before', Array.isArray(h.setDetails) ? h.setDetails.length : Number(h.sets) || 0);
  }));
  session.exercises.filter(e => !isJump(e)).forEach(e => add(fineGroupOf(Q(e)), 'here', e.sets));
  return out;
}

/** Max connu de l'exercice (record saisi ou estimé d'après les séances récentes), 0 si inconnu. */
export function knownMaxes(state, q, iso) {
  const r = (state.maxRecords || {})[q.id] || {};
  let est = 0;
  try { est = Number(estimateQuestMax(q, {}, { today: iso }).estimate) || 0; } catch { /* rien */ }
  return { record: Number(r.kg) || 0, date: r.date || '', est };
}
/** Max à ne pas dépasser : l'estimation récente d'abord (un vieux record ne dit plus ce que la personne peut faire). */
export const knownMax = (state, q, iso) => { const m = knownMaxes(state, q, iso); return m.est || m.record; };

/** Relecture par les règles de l'appli. → { points: [{ level: 'ok'|'info'|'warn', text, fix }], changes, ideas: [{ catalogId, name, why }] } */
export function selfReview(state, session, { exStyles = {}, light = !!session.light } = {}) {
  const points = [];
  const changes = [];
  const ideas = [];
  if (!session || !session.exercises.length || session.maxTest || session.duo) return { points, changes, ideas };
  const Q = questOf(state);
  const coach = getCoachSettings(state);
  const heavy = new Set(strengthQuestIds(coach));
  session.exercises.forEach(e => {
    const own = isOwnChoice(state, e, exStyles);
    // objectif de force : la charge et les reps suivent-elles ?
    if (heavy.has(e.questId) && e.kind === 'load' && e.compound && !light && e.method !== 'max_test' && Math.min(...(e.baseReps || e.targetReps)) > 6) {
      const t = computeExerciseTarget(Q(e), { ...profileOpts(state, session.date), today: session.date });
      const text = `${e.name} : ${Math.min(...(e.baseReps || e.targetReps))} répétitions à ${num(e.load)} kg, c’est léger pour ton objectif de force.`;
      if (own || t.manual) points.push({ level: 'info', text, fix: 'C’est ton réglage : je n’y touche pas. Des séries de 4 à 6 répétitions, plus lourdes, t’en rapprocheraient plus vite.' });
      else {
        points.push({ level: 'warn', text, fix: `Plutôt ${t.sets} × ${t.targetReps[0]} à ${num(t.load)} kg.` });
        changes.push({ type: 'set', questId: e.questId, sets: t.sets, reps: t.targetReps[0], load: t.load, why: 'Ton objectif de force sur cet exercice demande des séries lourdes.' });
      }
    }
    if (MAX_JUMPS.includes(Q(e).catalogId) && Math.max(...e.targetReps) > JUMP_REPS) {
      const text = `${e.name} : ${Math.max(...e.targetReps)} sauts à fond par série, les derniers sont moins hauts.`;
      if (own) points.push({ level: 'info', text, fix: 'C’est ton réglage : je n’y touche pas. 5 par série suffisent pour la détente.' });
      else {
        points.push({ level: 'info', text, fix: '5 par série.' });
        changes.push({ type: 'set', questId: e.questId, sets: e.sets, reps: 5, why: 'Pour la détente : peu de sauts, tous à fond.' });
      }
    }
  });
  // « est-ce que 2 séries suffisent ? » : c'est le total de la semaine qui répond
  const wk = weekSets(state, session);
  const few = {};
  session.exercises.filter(e => !isJump(e) && e.sets <= 2 && !isAbsArena(e.arena) && !changes.some(c => c.questId === e.questId)).forEach(e => { const g = fineGroupOf(Q(e)); (few[g] = few[g] || []).push(e.name); });
  Object.entries(few).forEach(([g, names]) => {
    const { before, here } = wk[g] || { before: 0, here: 0 };
    if (here > 3) return;
    if (before + here >= 8) points.push({ level: 'ok', text: `${names.join(', ')} : ${here} séries suffisent, tu en as déjà fait ${before} pour ${g.toLowerCase()} ces derniers jours (${before + here} en tout).`, fix: '' });
    else if (before + here < 6) points.push({ level: 'info', text: `${names.join(', ')} : ${here} série${here > 1 ? 's' : ''}, et seulement ${before + here} pour ${g.toLowerCase()} sur 7 jours.`, fix: 'C’est peu : une série de plus aujourd’hui, ou ce muscle en priorité la prochaine fois.' });
  });
  // tirage horizontal absent de tous les exercices suivis
  const upper = session.exercises.some(e => !isLegArena(e.arena) && !isAbsArena(e.arena) && !isJump(e));
  const row = q => /rowing|tirage horizontal|tirage assis/.test(stripAccents(String(q.name || '').toLowerCase()));
  if (upper && !(state.quests || []).some(q => q.type === 'strength' && !q.paused && row(q))) {
    const c = coachSuggestExercises(state, fineGroupOf({ catalogId: 'barbell_row', name: 'Rowing Barre Buste Penché', category: 'Dos' }), 40).concat(coachSuggestExercises(state, 'Dos', 40)).find(row);
    if (c) ideas.push({ catalogId: c.id, name: c.name, why: 'Aucun rowing dans tes exercices : il complète les tractions et équilibre le développé couché.' });
  }
  return { points, changes, ideas };
}

/** Empreinte d'une séance proposée : une relecture ne vaut que pour la séance et les objectifs qu'elle a lus. */
export function reviewSig(state, session) {
  return [session.exercises.map(e => e.questId).sort().join(','), goalsKey(getCoachSettings(state)), session.light ? 'L' : ''].join('|');
}

const entriesOf = (state, id) => coachRealEntries((state.quests || []).find(q => q.id === id) || {}).length;
/** Garde avec chaque correction l'état de l'exercice au moment de la relecture : refait depuis = correction périmée. */
export const stampChanges = (state, changes) => changes.map(c => ({ ...c, n: entriesOf(state, c.questId) }));

function setOne(state, e, c, { iso, light, matchWeek }) {
  const q = questOf(state)(e);
  const base = { sets: Number(e.baseSets) || e.sets, reps: (Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps).map(Number) };
  let sets = c.sets ? Math.max(1, Math.min(6, Math.round(Number(c.sets)) || base.sets)) : base.sets;
  if (light || (matchWeek && isLegArena(e.arena))) sets = Math.min(sets, base.sets);
  let reps = c.reps ? Math.round(Number(c.reps)) || 0 : 0;
  if (e.timed) reps = 0; // durées (gainage) : seul le nombre de séries se corrige
  if (reps) reps = Math.max(1, Math.min(30, reps));
  // jamais moitié plus de répétitions que prévu d'un coup
  if (reps) reps = Math.min(reps, Math.max(6, Math.ceil(Math.max(...base.reps) * 1.5)));
  // au poids du corps : pas plus d'un tiers au-dessus de ce qui était prévu
  if (reps && e.kind !== 'load') reps = Math.min(reps, Math.ceil(Math.max(...base.reps) * 1.34));
  let load = e.load;
  if (e.kind === 'load') {
    const step = coachStep(q, e.load);
    // au plus 10 % au-dessus de la dernière séance, si elle est récente ; jamais plus lourd que prévu après une pause, un recul,
    // une douleur sur la zone, en séance allégée, ou pour les jambes avant une compétition
    const h = coachRealEntries(q).slice(-1)[0];
    const last = h && h.date >= addDaysISO(iso, -14) ? Math.max(Number(h.value) || 0, ...(Array.isArray(h.setLoads) ? h.setLoads.map(x => Number(x) || 0) : [])) : 0;
    const careful = light || e.careful || ['resume', 'down'].includes(e.change) || (matchWeek && isLegArena(e.arena)) || !!painFor(q, getCoachSettings(state));
    const top = careful ? e.load : Math.max(e.load, last * 1.1);
    if (Number(c.load) > 0) load = Math.max(coachRound(e.load * 0.8, step), Math.min(Number(c.load), top));
    load = coachRound(load, step);
    if (load > top) load = Math.max(e.load, Math.round((load - step) * 100) / 100);
    // faisable : charge et répétitions sous le max connu (formule d'Epley)
    const max = knownMax(state, q, iso);
    const r = reps || Math.max(...base.reps);
    if (max && load > e.load && load * (1 + r / 30) > max * 1.03) load = Math.max(e.load, Math.floor((max * 1.03) / (1 + r / 30) / step) * step);
    if (max && reps > Math.max(...base.reps) && load * (1 + reps / 30) > max * 1.03) reps = 0;
  }
  const newReps = reps ? Array(sets).fill(reps) : Array.from({ length: sets }, (_, i) => base.reps[Math.min(i, base.reps.length - 1)]);
  const same = sets === base.sets && load === e.load && newReps.every((r, i) => r === base.reps[i]);
  if (same) return null;
  const { baseSets, baseReps, plan, ...rest } = e;
  const onlySets = load === e.load && !reps;
  const next = {
    ...rest, sets, targetReps: newReps, load,
    restSec: onlySets ? e.restSec : isJump(e) ? Math.max(90, e.restSec) : restFor({ id: e.catalogId, name: e.name, reps: Math.min(...newReps), timed: e.timed, compound: e.compound, arena: e.arena }).sec,
    change: 'review', reviewed: c.why || '', reason: c.why || e.reason,
    ...(e.careful || ['resume', 'down'].includes(e.change) ? { careful: true } : {}), // la prudence survit à une 2e correction
  };
  // la forme de séries reste si seules les séries changent ; sinon séries simples (sauts : toujours « pliométrie »)
  const m = isJump(e) ? 'plyo' : onlySets ? e.method : 'straight';
  return withMethod(next, m || 'straight', m === e.method ? e.methodWhy : '');
}

/**
 * Applique des corrections à une séance ; renvoie { session, applied } (applied vide = séance inchangée).
 * @param ctx { iso, light, matchWeek, minutes, exStyles, allowed (Set d'id d'exercices possibles ce jour-là), today }
 */
export function applyChanges(state, session, changes, ctx = {}) {
  const iso = ctx.iso || session.date;
  const Q = questOf(state);
  const exSt = ctx.exStyles || {};
  const focus = new Set(focusQuestIds(getCoachSettings(state)));
  const light = ctx.light !== undefined ? ctx.light : !!session.light;
  const lim = sessionLimits(ctx.minutes || session.target);
  const before = session.exercises;
  const legs = l => totalSets(l.filter(e => isLegArena(e.arena)));
  const fresh = q => {
    const e = computeExerciseTarget(q, { ...profileOpts(state, iso), today: iso, deload: !!ctx.deload });
    return applyMethods(state, [e], { iso, deload: light, minutes: 0, dayStyle: [], exStyles: {} }).exercises[0];
  };
  const canAdd = (id, list) => !!(ctx.allowed && ctx.allowed.has(id)) && !list.some(e => e.questId === id);
  const cable = e => isCable(Q(e));
  // 5.9 : même ordre que choice.js : gros exercices d'abord, exercices à la poulie ensemble, abdos à la fin
  const place = (list, x) => {
    const last = list.map(cable).lastIndexOf(true);
    const at = x.compound ? list.findIndex(e => (!e.compound || (!cable(x) && cable(e))) && !isJump(e) && e.method !== 'max_test' && !focus.has(e.questId))
      : cable(x) && last >= 0 ? last + 1
        : list.findIndex(e => isAbsArena(e.arena) && !cable(e));
    const out = list.slice();
    out.splice(at < 0 ? out.length : at, 0, x);
    return out;
  };
  const step = (list, c) => {
    const i = list.findIndex(e => e.questId === c.questId);
    if (c.type === 'add') {
      if (!canAdd(c.newQuestId, list) || list.length >= lim.maxEx) return null;
      const x = { ...fresh(Q({ questId: c.newQuestId })), change: 'review', reviewed: c.why || '', reason: c.why || '' };
      return place(list, x);
    }
    if (i < 0 || isOwnChoice(state, list[i], exSt)) return null;
    if (c.n !== undefined && c.n !== entriesOf(state, c.questId)) return null; // exercice refait depuis la relecture
    if (c.type === 'set') {
      const e = setOne(state, list[i], c, { iso, light, matchWeek: !!ctx.matchWeek });
      return e ? list.map((x, j) => (j === i ? e : x)) : null;
    }
    if (focus.has(c.questId)) return null; // l'exercice d'un objectif reste
    const free = list.map(x => (x.superset && x.superset.partner === c.questId ? { ...x, superset: null } : x));
    if (c.type === 'drop') return list.length > 3 ? free.filter((_, j) => j !== i) : null;
    if (c.type === 'swap') {
      if (!canAdd(c.newQuestId, list)) return null;
      const x = { ...fresh(Q({ questId: c.newQuestId })), change: 'review', reviewed: c.why || '', reason: c.why || '' };
      const same = cable(x) === cable(list[i]) && !!x.compound === !!list[i].compound;
      return same ? free.map((e, j) => (j === i ? x : e)) : place(free.filter((_, j) => j !== i), x);
    }
    return null;
  };
  const fits = list => totalSets(list) <= Math.max(totalSets(before), lim.maxSets)
    && busiest(list, Q) <= Math.max(busiest(before, Q), MAX_PER_MUSCLE)
    && (!ctx.matchWeek || legs(list) <= Math.max(legs(before), MATCH_LEG_SETS))
    && (!session.target || sessionMinutes(list) <= Math.max(sessionMinutes(before) + 1, session.target + 8));
  const run = list => {
    let ex = before;
    const applied = [];
    list.forEach(c => { const n = step(ex, c); if (n && fits(n)) { ex = n; applied.push(c); } });
    return { ex, applied };
  };
  let todo = (changes || []).slice(0, 8);
  const score = ex => coachRateSession(state, { ...session, exercises: ex }, ctx.today || iso).score;
  let ref = null;
  while (todo.length) {
    const { ex, applied } = run(todo);
    if (!applied.length) break;
    if (ref === null) ref = score(before);
    if (score(ex) >= ref) return { session: { ...session, exercises: ex }, applied };
    todo = applied.slice(0, -1); // séance moins bien notée : on retire la dernière correction
  }
  return { session, applied: [] };
}

// « j'ajoute un rowing » alors que ce n'est qu'une idée (vu au test réel du 01/01/2027, 2 fois sur 7) : phrase retirée, jamais retenue
const SAYS_ADD = /\bj['’](ai )?r?ajout(e|é)|\bajout (d['’e]|du )|\bajoutée? /i;
const SAYS_CHANGE = /\bje (te |le |la |les )?(passe|monte|baisse|remplace|retire|enlève|allège)\b|\bj['’](enlève|allège)|\bj['’]ai (juste |seulement )?(passé|monté|baissé|remplacé|retiré|enlevé|allégé)/i;
function honest(r) {
  const added = r.changes.some(c => c.type === 'add' || c.type === 'swap') || r.changes.some(c => c.sets);
  const lie = t => (!added && SAYS_ADD.test(t)) || (!r.changes.length && SAYS_CHANGE.test(t));
  const verdict = String(r.verdict || '').split(/(?<=[.!?])\s+/).filter(t => !lie(t)).join(' ');
  return { ...r, verdict, points: r.points.filter(t => !lie(t)), learn: r.learn.filter(t => !lie(t)) };
}
/**
 * Réponse de l'IA confrontée aux garde-fous AVANT d'être montrée et retenue : une correction refusée ou réduite ne doit
 * laisser ni verdict (« j'ai monté le squat à 80 »), ni conclusion en mémoire. → relecture avec `blocked` (nombre)
 */
export function judgeReview(state, session, review, ctx = {}) {
  const { session: s, applied } = applyChanges(state, session, review.changes, ctx);
  const cut = applied.filter(c => {
    if (c.type !== 'set') return false;
    const e = s.exercises.find(x => x.questId === c.questId);
    const q = (state.quests || []).find(x => x.id === c.questId) || {};
    return (c.load && Math.abs(e.load - c.load) > coachStep(q, c.load) / 2 + 0.01) || (c.sets && e.sets !== c.sets) || (c.reps && !e.timed && Math.max(...(e.baseReps || e.targetReps)) !== c.reps);
  }).length;
  const blocked = review.changes.length - applied.length + cut;
  return blocked ? { ...review, verdict: '', points: [], changes: applied, learn: [], forget: [], blocked } : honest({ ...review, changes: applied });
}

// 5.8 : ce que l'appli sait déjà corriger seule, et ce qu'elle retient d'une relecture (coach/lessons.js)
const lessonCtx = (state, session, iso) => {
  const by = Object.fromEntries((state.quests || []).map(q => [q.id, q]));
  return { iso, profile: activeProfile(state, iso).id, week: weekSets(state, session, iso), groupOf: id => (by[id] ? fineGroupOf(by[id]) : ''), isJump };
};
export const learnedChanges = (state, session, iso) => ((state.coach && state.coach.lessons) || []).length ? lessonChanges(getCoachSettings(state), session, lessonCtx(state, session, iso)) : [];
export const teach = (state, session, changes, { iso, day = iso, today, own = false, matchWeek = false }) => (session.light || matchWeek ? [] : lessonsFrom(getCoachSettings(state), session, changes, { ...lessonCtx(state, session, iso), today, own }).map(l => ({ ...l, day })));

/** Relecture enregistrée pour ce jour, si elle parle bien de cette séance. */
export function reviewFor(state, iso, sig) {
  const r = ((state.coach && state.coach.reviews) || {})[iso];
  return r && r.sig === sig ? r : null;
}
/** Enregistre la relecture d'un jour (les jours passés sont oubliés). */
export function saveReview(coach, iso, review, today) {
  const keep = Object.fromEntries(Object.entries(coach.reviews || {}).filter(([d]) => d >= today && d !== iso));
  const n = ((coach.reviews || {})[iso] || {}).tries || 0;
  return { ...coach, reviews: { ...keep, [iso]: { ...review, tries: Math.max(1, n) } } };
}
/** Compte une demande AVANT de l'envoyer (+1), ou la rend si elle n'a rien coûté (-1) : une panne ne se répète pas à chaque ouverture. */
export function countTry(coach, iso, d) {
  const r = (coach.reviews || {})[iso] || {};
  return { ...coach, reviews: { ...coach.reviews, [iso]: { ...r, tries: Math.max(0, (r.tries || 0) + d) } } };
}

export const MAX_INSIGHTS = 12;
/** Conclusions que le coach garde d'une relecture à l'autre (séparées de ce que la personne lui a dit : coach.memory). */
export function learn(coach, texts, forget, today) {
  const old = (coach.insights || []).filter(x => !(forget || []).includes(x.id));
  const norm = t => stripAccents(String(t).toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();
  const add = (texts || []).filter(t => String(t || '').trim() && !old.some(x => norm(x.text) === norm(t)))
    .map((t, i) => ({ id: `i${Date.now().toString(36)}${i}${Math.random().toString(36).slice(2, 6)}`, text: String(t).trim().slice(0, 220), at: today }));
  return { ...coach, insights: [...old, ...add].slice(-MAX_INSIGHTS) };
}
