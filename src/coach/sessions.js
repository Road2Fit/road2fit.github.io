import { coachSlotFor } from './planning';
import { capPlyoBlock, dayStylesOf, exStylesOf, isLegPlyo, plyoContacts, plyoQuests, stylesLabel } from './contraction';
import { getExperience } from './experience';
import { dayTypeOf, themeLabel } from './dayTheme';
import { COACH_ARENAS, COACH_TYPES, coachDaysBetween, coachIsCompound, coachRealEntries, coachRound, coachStep, getCoachSettings } from './settings';
import { coachSuggestExercises } from './suggest';
import { FAST_PULL, coachOn, coachableQuests, doableAtHome, isHomeDay, placeOf, throwsOff } from './equipment';
import { allGoals, focusQuestIds, muscleGoalArenas, packQuestIds } from './goals';
import { sportArmIds, sportPerf } from '../data/sportPerf';
import { sportCovered } from './sportLoad';
import { composeTemplates, computeExerciseTarget } from './targets';
import { MATCH_LEG_SETS, MAX_PER_MUSCLE, busiest, chooseExercises, pushPull, sessionLimits, totalSets, weakSide } from './choice';

import { profileOpts } from './profiles';
import { applyChanges, learnedChanges, reviewFor, reviewSig, selfReview } from './review';
import { applyMethods } from './methodChoice';
import { restFor } from './rest';
import { exerciseMinutes, sessionMinutes, setWorkSec } from './methods';
import { buildMaxTest, maxTestWarmup, pickMaxLifts } from './maxTest';
import { cleanDuoPlan, duoSession, duoThemeLabel } from './duo';
import { calculateStrengthCalories } from '../lib/calories';
import { doneEntries, getAllEntries } from '../lib/quests';
import { arenaOf, arenaTier, isAbsArena, isLegArena, isOptimized, pushPullSide, typeArenas } from '../data/muscles';
// poussée / tirage : un exercice du mauvais côté (curl un jour de poussée…) est écarté
const sideOk = (side, q) => { if (!side) return true; const s = pushPullSide(arenaOf(q), q.name); return !s || s === side; };

// Durée estimée d'une séance (échauffement 5 min + séries et repos)
function coachEstimateMin(exercises) {
  // avec une forme de séries (pyramide, dégressive…), le détail série par série donne la durée ; superset : un seul repos pour la paire
  return sessionMinutes(exercises);
}

// Complète (ou allège) la séance proposée pour tenir la durée voulue par l'utilisateur.
// On ajoute d'abord des séries (jusqu'à 4 par exercice), puis des exercices de ses propres objectifs.
function coachFitDuration(state, exercises, di, opts, targetMin, notes) {
  if (!targetMin || opts.deload || !exercises.length) return exercises;
  let ex = exercises.map(e => ({ ...e, targetReps: e.targetReps.slice() }));
  const est = list => coachEstimateMin(list) + (opts.extraMin || 0); // 4.73 : le lancer ajouté en tête compte dans la durée
  const startMin = est(ex);
  const startSets = ex.reduce((s, e) => s + e.sets, 0);
  const startNames = ex.map(e => e.questId);
  const legsAllowed = di.legsOk && !opts.matchWeek;
  const arenaCount = a => ex.filter(e => e.arena === a).length;
  const arenaSets = a => ex.filter(e => e.arena === a).reduce((s, e) => s + e.sets, 0);
  const pool = () =>
    coachableQuests(state, di.iso).filter(q => {
      if (q.type !== 'strength' || q.goalMode === 'free_mode') return false;
      if (ex.some(e => e.questId === q.id)) return false;
      const a = arenaOf(q);
      if (opts.allowedArenas && !opts.allowedArenas.includes(a)) return false;
      if (!sideOk(opts.side, q)) return false;
      if (isLegArena(a) && !legsAllowed) return false;
      return arenaCount(a) < (arenaTier(a) === 1 ? 2 : 1);
    });
  const addSet = e => { e.sets += 1; e.targetReps.push(e.targetReps[e.targetReps.length - 1]); };
  const lim = sessionLimits(targetMin); // 5.3 : on ne remplit plus la durée au-delà de ce qui est utile
  let guard = 0;
  while (est(ex) < targetMin - 3 && totalSets(ex) < lim.maxSets && guard++ < 40) {
    const cands = pool().sort((x, y) => {
      const ax = arenaOf(x), ay = arenaOf(y);
      const d = arenaSets(ax) - arenaSets(ay);
      if (d) return d;
      return (coachIsCompound(y.name) ? 1 : 0) - (coachIsCompound(x.name) ? 1 : 0);
    });
    const allThree = ex.every(e => e.sets >= 3);
    const canSet = ex
      .filter(e => e.sets < 4 && !e.manualSets && !e.repsFixed && !e.sportCut && !(opts.matchWeek && isLegArena(e.arena))) // 4.60.6 : séries choisies par la personne : jamais retouchées
      .sort((a, b) => a.sets - b.sets || (b.compound ? 1 : 0) - (a.compound ? 1 : 0));
    if (allThree && cands.length && ex.length < lim.maxEx) {
      const q = cands[0];
      ex.push(computeExerciseTarget(q, { ...profileOpts(state, di.iso), today: di.iso, deload: false, reduceSets: false }));
    } else if (canSet.length) {
      addSet(canSet[0]);
    } else if (cands.length && ex.length < lim.maxEx) {
      ex.push(computeExerciseTarget(cands[0], { ...profileOpts(state, di.iso), today: di.iso, deload: false, reduceSets: false }));
    } else break;
  }
  // Allègement si la séance dépasse nettement la durée voulue
  // un exercice à qui la personne a donné sa façon de travailler ce jour-là (4.56 : test de max…) n'est jamais retiré
  const kept = e => !!(opts.exStyles && opts.exStyles[e.questId]) || !!(opts.focus && opts.focus.has(e.questId)) || !!(opts.keep && opts.keep.has(e.questId)); // 4.60 : exercice visé par un objectif
  const dropIdx = list => { let best = -1, bt = -1; list.forEach((e, i) => { if (kept(e)) return; const t = arenaTier(e.arena); if (t >= bt) { bt = t; best = i; } }); return best; };
  guard = 0;
  while (est(ex) > targetMin + 8 && guard++ < 30) {
    const big = ex.filter(e => e.sets > 3 && !e.manualSets && !e.repsFixed).sort((a, b) => b.sets - a.sets)[0];
    if (big) { big.sets -= 1; big.targetReps.pop(); continue; }
    const i = ex.length > 3 ? dropIdx(ex) : -1;
    // 4.74 : exercices d'un geste en priorité : une série de moins ailleurs plutôt que de perdre le SEUL exercice d'un groupe
    if (i >= 0 && opts.keep && opts.keep.size && arenaCount(ex[i].arena) === 1) {
      const cut = ex.filter(e => e.sets > 2 && !e.manualSets && !e.repsFixed && !(Array.isArray(e.plan) && e.plan.length)).sort((x, y) => y.sets - x.sets || (kept(y) ? 1 : 0) - (kept(x) ? 1 : 0))[0];
      if (cut) { cut.sets -= 1; cut.targetReps.pop(); continue; }
    }
    if (i >= 0) { ex.splice(i, 1); continue; } // d'abord les muscles les moins prioritaires (mode optimisé)
    break;
  }
  ex.sort((a, b) => {
    // 4.60 : exercice visé par un objectif d'abord (frais)
    const fa = opts.focus && opts.focus.has(a.questId) ? 0 : 1, fb = opts.focus && opts.focus.has(b.questId) ? 0 : 1;
    if (fa !== fb) return fa - fb;
    const ia = COACH_ARENAS.indexOf(a.arena), ib = COACH_ARENAS.indexOf(b.arena);
    if (ia !== ib) return ia - ib;
    return (b.compound ? 1 : 0) - (a.compound ? 1 : 0);
  });
  const endMin = est(ex);
  const endSets = ex.reduce((s, e) => s + e.sets, 0);
  const added = ex.filter(e => !startNames.includes(e.questId));
  if (endSets > startSets || added.length) {
    notes.push(`Séance complétée pour tenir environ ${targetMin} min : ${added.length ? `${added.length} exercice(s) ajouté(s) (${added.map(e => e.name).join(', ')})` : ''}${added.length && endSets - startSets - added.reduce((s, e) => s + e.sets, 0) > 0 ? ' et ' : ''}${endSets - startSets - added.reduce((s, e) => s + e.sets, 0) > 0 ? `${endSets - startSets - added.reduce((s, e) => s + e.sets, 0)} série(s) en plus` : ''}.`);
  } else if (endMin < startMin) {
    notes.push(`Séance ajustée à ta durée voulue : environ ${targetMin} min.`);
  }
  if (endMin < targetMin - 8 && endSets < lim.maxSets - 2) {
    notes.push(`Avec tes exercices actuels, la séance dure environ ${endMin} min (objectif ${targetMin}). Ajoute un ou deux exercices (surtout pour les groupes les moins travaillés) pour la compléter.`);
  }
  return ex;
}

// Durée visée : durée voulue, plafonnée par le créneau de salle de ce jour
function coachTargetMinutes(coach, iso, opts) {
  const base = opts.minutes !== undefined ? Number(opts.minutes) || 0 : Number(coach.sessionMinutes) || 0;
  const slot = coachSlotFor(coach, iso);
  if (base > 0 && slot && slot.min > 0) return Math.min(base, slot.min);
  return base;
}

// Assemble une séance à partir d'une liste d'exercices
// Mode optimisé : un muscle travaillé hier est laissé au repos (repère d'environ 48 h entre deux séances d'un même muscle).
// On ne retire rien si la séance deviendrait trop courte (moins de 3 exercices).
function restMuscles(state, quests, iso, notes) {
  if (!isOptimized()) return quests;
  const tired = new Set();
  getAllEntries(state).forEach(e => {
    if (e.quest.type === 'strength' && e.date < iso && coachDaysBetween(e.date, iso) <= 1) tired.add(arenaOf(e.quest));
  });
  if (!tired.size) return quests;
  const kept = quests.filter(q => !tired.has(arenaOf(q)));
  if (kept.length < 3 || kept.length === quests.length) return quests;
  const left = [...new Set(quests.filter(q => tired.has(arenaOf(q))).map(arenaOf))];
  notes.push(`Repos musculaire : ${left.join(', ')} ${left.length > 1 ? 'ont été travaillés' : 'a été travaillé'} hier, laissé${left.length > 1 ? 's' : ''} de côté aujourd’hui (environ 48 h entre deux séances d’un même muscle).`);
  return kept;
}

// Minutes d'échauffement propres aux tests de max (montée en charge avant les essais)
const testWarmMin = exs => exs.filter(e => e.method === 'max_test').reduce((m, e) => m + (maxTestWarmup(e) || []).reduce((x, w) => x + (setWorkSec(w.reps) + w.restSec) / 60, 0), 0);

/**
 * 4.56 (Gabin : « séance normale, sauf le développé couché où je veux un test de max ») : exercices passés en « Test de max »
 * pour cette séance (coach.exStyles) : construits par buildMaxTest et placés EN PREMIER (on teste frais, juste après
 * l'échauffement), le reste de la séance suit normalement.
 */
function applyExMax(state, exercises, iso, exStyles, notes) {
  const want = exercises.filter(e => exStyles && exStyles[e.questId] === 'max' && e.method !== 'max_test');
  if (!want.length) return exercises;
  const t = buildMaxTest(state, want, iso);
  const done = new Set(t.exercises.map(e => e.questId));
  const left = want.filter(e => !done.has(e.questId));
  const rest = exercises.filter(e => !done.has(e.questId));
  if (t.exercises.length) {
    const names = t.exercises.map(e => e.name).join(', ');
    notes.push(`Test de max sur ${names} : en premier, quand tu es frais (échauffement général 5 à 10 min, puis celui du test), et la suite de la séance normalement${rest.length ? ' : les exercices des mêmes muscles peuvent sembler plus durs après le test, garde de la marge' : ''}.`);
    notes.push(...t.notes.filter(n => !/^Test de max( prévu)? ?:/.test(n)));
  }
  if (left.length) notes.push(`Pas de test de max possible sur ${left.map(e => e.name).join(', ')} (exercice pas encore pratiqué) : séries normales.`);
  return [...t.exercises, ...rest];
}

/**
 * 4.73 (Gabin) : objectif « progresser au volley » → dans chaque séance haut du corps ou corps entier, les exercices du geste
 * d'attaque passent en priorité : 1 lancer (frais, en premier) + 2 exercices, les moins récents d'abord, jamais retirés pour la durée.
 */
const ARM_PER_SESSION = 2;
const ARM_MAX = 3; // plusieurs gestes travaillés en même temps : 3 exercices au plus en tout
/** Gestes travaillés : celui du sport (volley : l'attaque) et ceux trouvés par le coach (4.74, goal.gesture). */
function armPrograms(state, coach, iso) {
  const last = q => coachRealEntries(q).map(h => h.date).sort().pop() || '';
  const home = isHomeDay(coach, iso) || placeOf(coach) === 'home';
  return allGoals(coach).filter(g => g.kind === 'sport').map(g => {
    const sport = g.sport || coach.sport;
    const ids = g.gesture ? g.gesture.ids || [] : sportArmIds(sport);
    const list = (state.quests || []).filter(q => q.type === 'strength' && ids.includes(q.catalogId) && !q.paused && q.goalMode !== 'free_mode' && (!home || doableAtHome(q, coach)))
      .sort((a, b) => last(a).localeCompare(last(b)) || ids.indexOf(a.catalogId) - ids.indexOf(b.catalogId));
    return { label: g.gesture ? g.gesture.label : (sportPerf(sport).arm || {}).label, custom: !!g.gesture, throws: list.filter(q => /^ply_/.test(q.catalogId) && !throwsOff(coach)), strength: list.filter(q => !/^ply_/.test(q.catalogId)) };
  }).filter(p => p.throws.length || p.strength.length);
}

function coachAssemble(state, quests, di, opts, notes, allowedArenas) {
  const coach = getCoachSettings(state);
  const eff = { ...opts, deload: !!opts.deload || !!opts.tired, allowedArenas };
  const later = []; // notes écrites une fois le choix final fait (5.3) : keep(id) = exercice gardé
  if (opts.tired && !opts.deload) notes.push('Séance allégée (−10 % de charge, une série de moins) parce que tu as indiqué être fatigué aujourd’hui.');
  // 4.60 : exercices visés par un objectif (principal ou en plus) : dans chaque séance où ils ont leur place (groupe du
  // jour, jambes permises, faisables là où on s'entraîne), EN PREMIER (frais), jamais retirés pour tenir la durée
  const coachable = new Set(coachableQuests(state, di.iso).map(q => q.id));
  const focusQ = focusQuestIds(coach).map(id => (state.quests || []).find(q => q.id === id))
    .filter(q => q && q.type === 'strength' && q.goalMode !== 'free_mode' && !q.paused && coachable.has(q.id)
      && (!allowedArenas || allowedArenas.includes(arenaOf(q))) && (di.legsOk !== false || !isLegArena(arenaOf(q))));
  const focusAdd = focusQ.filter(q => !quests.some(x => x.id === q.id));
  if (focusAdd.length) quests = [...quests, ...focusAdd];
  // 4.73 : geste du sport (attaque au volley), sauf les jours de jambes ; 4.74 : geste trouvé par le coach, là où ses muscles ont leur place
  const upperDay = !allowedArenas || allowedArenas.some(a => !isLegArena(a) && !isAbsArena(a));
  const armHere = q => (!allowedArenas || allowedArenas.includes(arenaOf(q))) && (di.legsOk !== false || !isLegArena(arenaOf(q)));
  const armOk = q => coachable.has(q.id) && armHere(q) && sideOk(opts.side, q);
  // seulement ce qui a sa place ce jour-là ; un geste sans exercice possible ne prend la place d'aucun autre
  const programs = armPrograms(state, coach, di.iso).filter(p => p.custom || upperDay)
    .map(p => ({ ...p, strength: p.strength.filter(armOk), throws: p.throws.filter(q => (p.custom ? armHere(q) : true)) }))
    .filter(p => p.strength.length || p.throws.length);
  const matchNext = (coach.matchDates || []).some(d => coachDaysBetween(di.iso, d) === 1);
  // 5.5 : pas de lancer possible dans la salle → le pull-over poulie bras tendus, léger et rapide, prend sa place (5.9, Gabin : pas en premier, avec les autres exercices à la poulie : choice.js)
  const fastQ = throwsOff(coach) && !matchNext && !eff.deload
    ? programs.filter(p => !p.custom).flatMap(p => p.strength).find(q => q.catalogId === FAST_PULL && !focusQ.includes(q)) || null : null;
  if (fastQ) { programs.forEach(p => { p.strength = p.strength.filter(q => q.id !== fastQ.id); p.throws = p.custom ? p.throws : [fastQ]; }); quests = quests.filter(q => q.id !== fastQ.id); }
  // élastique ou poulie : le même geste une seule fois par séance
  const sameMove = q => String(q.catalogId).replace(/_(band|cable)_/, '_');
  const armIn = [];
  programs.forEach((p, k) => p.strength.filter((q, i, l) => l.findIndex(x => sameMove(x) === sameMove(q)) === i && !armIn.some(x => x.id === q.id))
    .slice(0, Math.min(k ? 1 : ARM_PER_SESSION, ARM_MAX - armIn.length)).forEach(q => armIn.push(q)));
  const armSet = new Set(armIn.map(q => q.id));
  const armAdd = armIn.filter(q => !quests.some(x => x.id === q.id));
  if (armAdd.length) {
    // chacun prend la place d'un exercice d'isolation du même muscle : la séance ne s'allonge pas pour rien
    armAdd.forEach(q => {
      const i = quests.findIndex(x => arenaOf(x) === arenaOf(q) && !armSet.has(x.id) && !focusQ.includes(x) && !coachIsCompound(x.name));
      quests = i >= 0 ? quests.map((x, j) => (j === i ? q : x)) : [...quests, q];
    });
  }
  // un lancer, pas la veille d'un match (la personne peut toujours l'ajouter)
  const throwQ = matchNext ? null
    : programs.flatMap(p => p.throws)[0] || null;
  // 4.65 : programme d'un objectif (sport, souplesse, santé) : 2 de ses exercices par séance au plus, les moins récents d'abord,
  // là où ils ont leur place ; ils peuvent être retirés pour tenir la durée (pas comme l'exercice d'un objectif chiffré)
  const lastDone = q => doneEntries(q).map(h => h.date).sort().pop() || '';
  const packQ = packQuestIds(coach).map(id => (state.quests || []).find(q => q.id === id))
    .filter(q => q && q.type === 'strength' && q.goalMode !== 'free_mode' && !q.paused && coachable.has(q.id) && !focusQ.includes(q) && !armSet.has(q.id)
      && (!allowedArenas || allowedArenas.includes(arenaOf(q))) && (di.legsOk !== false || !isLegArena(arenaOf(q))));
  const packIn = packQ.filter(q => quests.some(x => x.id === q.id)).length;
  const packAdd = packQ.filter(q => !quests.some(x => x.id === q.id)).sort((a, b) => lastDone(a).localeCompare(lastDone(b))).slice(0, Math.max(0, 2 - packIn - armIn.length));
  if (packAdd.length) {
    quests = [...quests, ...packAdd];
    later.push(keep => packAdd.some(q => keep(q.id)) && `Pour ton objectif : ${packAdd.filter(q => keep(q.id)).map(q => q.name).join(' et ')} dans cette séance.`);
  }
  quests = restMuscles(state, quests, di.iso, notes);
  const armQ = [...(throwQ ? [throwQ] : []), ...quests.filter(q => armSet.has(q.id))];
  later.push(keep => armQ.some(q => keep(q.id)) && `Priorité à ton objectif (${programs.filter(p => [...p.strength, ...p.throws].some(q => armSet.has(q.id) || (throwQ && q.id === throwQ.id))).map(p => p.label).join(', ')}) : ${armQ.filter(q => keep(q.id)).map(q => q.name).join(', ')}.`);
  const focus = new Set(focusQ.filter(q => quests.some(x => x.id === q.id)).map(q => q.id));
  if (focus.size) {
    quests = [...quests.filter(q => focus.has(q.id)), ...quests.filter(q => !focus.has(q.id))];
    notes.push(`Ton objectif sur ${quests.filter(q => focus.has(q.id)).map(q => q.name).join(' et ')} : en premier, quand tu es frais${focusAdd.some(q => focus.has(q.id)) ? ', ajouté à cette séance' : ''}.`);
  }
  // 4.56 : exercice à qui la personne (ou le coach IA à sa demande) a donné une façon de travailler ce jour-là : toujours dans la séance
  const wanted = Object.keys(opts.exStyles || {}).filter(id => !quests.some(q => q.id === id))
    .map(id => (state.quests || []).find(q => q.id === id && q.type === 'strength' && q.goalMode !== 'free_mode' && !q.paused)).filter(Boolean);
  if (wanted.length) quests = [...quests, ...wanted];
  // 4.67 : groupe déjà bien servi par la musculation + le sport des 4 dernières semaines (volley, course…) : une série de moins
  // (pas sur un exercice visé par un objectif ni sur un groupe de l'objectif « plus de muscle »)
  const covered = sportCovered(state, di.iso);
  const goalArenas = new Set(muscleGoalArenas(coach));
  const sportCut = q => !focus.has(q.id) && !armSet.has(q.id) && !goalArenas.has(arenaOf(q)) && covered.has(arenaOf(q));
  const cutNames = new Set();
  let exercises = quests.map(q => {
    const cut = !opts.matchWeek && sportCut(q);
    const e = computeExerciseTarget(q, {
      ...profileOpts(state, di.iso),
      today: di.iso,
      deload: eff.deload,
      matchLegs: !!opts.matchWeek && isLegArena(arenaOf(q)),
      reduceSets: !!opts.matchWeek && isLegArena(arenaOf(q)) ? true : cut ? 'Ton sport fait déjà travailler ce muscle : une série de moins.' : false
    });
    if (cut && /Ton sport/.test(e.reason || '')) { cutNames.add(arenaOf(q)); return { ...e, sportCut: true }; } // jamais remise pour remplir la durée
    return e;
  });
  if (cutNames.size) notes.push(`Ton sport et ton cardio font déjà bien travailler ${[...cutNames].join(', ')} (comptés dans l’équilibre des muscles) : une série de moins sur ${cutNames.size > 1 ? 'ces groupes' : 'ce groupe'} aujourd’hui.`);
  const slot = coachSlotFor(coach, di.iso);
  const target = coachTargetMinutes(coach, di.iso, opts);
  if (slot && slot.min > 0) notes.push(`Créneau de salle : ${slot.start}–${slot.end} (${slot.min} min)${target && target < (Number(coach.sessionMinutes) || 0) ? ` : séance adaptée à ${target} min.` : target && target <= slot.min - 10 ? `. Ta durée de séance voulue est réglée sur ${target} min : pour utiliser tout ton créneau, change-la dans les réglages du coach.` : '.'}`);
  const throwT = throwQ ? computeExerciseTarget(throwQ, { ...profileOpts(state, di.iso), today: di.iso, deload: eff.deload }) : null;
  const lancer = !throwT ? null : throwQ === fastQ ? { ...throwT, fast: true } : capPlyoBlock([throwT], 40)[0];
  exercises = coachFitDuration(state, exercises, di, { ...eff, focus, keep: armSet, extraMin: lancer ? exerciseMinutes(lancer) : 0 }, target, notes);
  const short = notes.findIndex(n => /^Séance ajustée à ta durée/.test(n));
  if (short >= 0 && notes.some(n => /durée de séance voulue est réglée/.test(n))) notes.splice(short, 1); // déjà dit avec le créneau
  let room = 99;
  if (opts.plyo) {
    // pliométrie : en début de séance, frais, après l'échauffement ; nombre de contacts au sol limité
    const last = q => doneEntries(q).map(h => h.date).sort().pop() || '';
    const pq = plyoQuests(state, di.legsOk).filter(q => !throwQ || q.id !== throwQ.id && !programs.some(p => !p.custom && p.throws.includes(q)))
      .filter((q, i, l) => upperDay || isLegPlyo(q) || !l.some(isLegPlyo)) // jour de jambes : des sauts, pas des lancers
      .sort((a, b) => (last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0));
    if (pq.length) {
      const exp = getExperience(state);
      const contacts = plyoContacts(exp && exp.level);
      const block = capPlyoBlock(pq.map(q => computeExerciseTarget(q, { ...profileOpts(state, di.iso), today: di.iso, deload: eff.deload })), eff.deload ? Math.round(contacts * 0.6) : contacts);
      // les sauts REMPLACENT autant d'exercices (au moins 3 autres gardés). 5.3 : lesquels ? choice.js décide, et alterne
      // (avant : toujours l'isolation des jambes, leg curl et mollets ne revenaient jamais)
      const others = exercises.filter(e => !block.some(b => b.questId === e.questId));
      exercises = [...block, ...others];
      room = Math.max(others.length, 3 + block.length) + (lancer ? 1 : 0);
    } else notes.push('Séance avec pliométrie prévue, mais tu ne suis encore aucun exercice de sauts : ajoute-les depuis Coach → Réglages → Sauts.');
  }
  if (lancer && !exercises.some(e => e.questId === lancer.questId)) exercises = [lancer, ...exercises];
  exercises = applyExMax(state, exercises, di.iso, opts.exStyles, notes);
  // 5.3 (Gabin) : le coach choisit ce qui compte le plus aujourd'hui (choice.js) ; les formes de séries peuvent ajouter des
  // séries (objectif « plus de muscle ») : on refait alors le choix avec un peu moins de place
  const lim = sessionLimits(target);
  const jumpIds = new Set(exercises.filter(e => /^ply_/.test(e.catalogId || '') && !(lancer && e.questId === lancer.questId)).map(e => e.questId));
  const all = exercises;
  let meth = null;
  let choice = null;
  const qById = Object.fromEntries((state.quests || []).map(q => [q.id, q]));
  let boost = null;
  let muscleLess = 0;
  let legsLess = 0;
  for (let less = 0, k = 0; k < 14; k++) {
    choice = chooseExercises(all, {
      boost, muscleLess, legsLess, state, iso: di.iso, maxEx: Math.min(lim.maxEx, room), maxSets: lim.maxSets - less, minutes: target, estimate: coachEstimateMin, focus, goalArenas: [...goalArenas], matchWeek: !!opts.matchWeek, light: !!eff.deload,
      arm: new Set([...armSet, ...(lancer ? [lancer.questId] : [])]), throws: new Set(lancer ? [lancer.questId] : []), jumps: jumpIds, locked: new Set(Object.keys(opts.exStyles || {})),
    });
    meth = applyMethods(state, choice.exercises, { iso: di.iso, deload: eff.deload, minutes: target || 0, dayStyle: opts.dayStyle, exStyles: opts.exStyles || {} });
    const over = totalSets(meth.exercises) - lim.maxSets;
    if (over > 0) { less += over; continue; }
    const questOf = e => qById[e.questId] || e;
    if (busiest(meth.exercises, questOf) > MAX_PER_MUSCLE && muscleLess < 4) { muscleLess += 1; continue; }
    if (opts.matchWeek && totalSets(meth.exercises.filter(e => isLegArena(e.arena))) > MATCH_LEG_SETS && legsLess < 3) { legsLess += 1; continue; }
    // équilibre mesuré sur la séance FINALE : le repos-pause peut faire passer les tractions de 3 à 5 séries
    const weak = weakSide(pushPull(meth.exercises, questOf));
    if (!weak || (boost && boost.side !== weak)) break;
    boost = { side: weak, n: (boost ? boost.n : 0) + 1 };
  }
  exercises = meth.exercises;
  const kept = new Set(exercises.map(e => e.questId));
  notes.unshift(...later.map(f => f(id => kept.has(id))).filter(Boolean));
  const jumpsIn = exercises.filter(e => jumpIds.has(e.questId));
  if (jumpsIn.length) notes.push(`Pliométrie : les sauts d’abord, quand tu es frais, après l’échauffement (environ ${jumpsIn.reduce((n, e) => n + e.sets * e.targetReps[0], 0)} répétitions au total). Chaque saut au maximum, réception propre, repos complet.`);
  const dropped = choice.dropped.filter(e => !kept.has(e.questId));
  if (dropped.length) notes.push(`Le coach a choisi : ${dropped.slice(0, 3).map(e => e.name).join(', ')}${dropped.length > 3 ? ` et ${dropped.length - 3} autre${dropped.length > 4 ? 's' : ''}` : ''} ${dropped.length > 1 ? 'attendront' : 'attendra'} une prochaine séance. Mieux vaut moins d’exercices, bien faits.`);
  notes.push(...meth.notes);
  const w = Number(state.userWeightKg) || 82;
  const estMin = Math.round(coachEstimateMin(exercises) + testWarmMin(exercises));
  const estKcal = exercises.reduce(
    (sum, e) => sum + calculateStrengthCalories({ unit: e.unit, timed: !!e.timed, weightKg: e.kind === 'load' ? e.load : 0, assistanceKg: e.kind === 'assisted' ? e.assist : 0, setDetails: e.targetReps, rpe: 7, userWeightKg: w }),
    0
  );
  const first = exercises.find(e => e.kind === 'load' && e.load >= 20 && e.method !== 'max_test'); // le test a son propre échauffement
  const warmup = first
    ? `Échauffement conseillé sur « ${first.name} » : 1 × 8 à ${coachRound(first.load * 0.5, coachStep({ catalogId: '', name: first.name }, first.load))} kg, puis 1 × 4-5 à ${coachRound(first.load * 0.75, coachStep({ catalogId: '', name: first.name }, first.load))} kg, avant la première série de travail.`
    : '';
  // Suggestions pour compléter une séance trop courte
  let fillSuggestions = [];
  if (target && estMin < target - 8 && !eff.deload && exercises.length < lim.maxEx && totalSets(exercises) < lim.maxSets - 2) {
    const legsAllowed = di.legsOk && !opts.matchWeek;
    const arenas = (allowedArenas || COACH_ARENAS)
      .filter(a => !isAbsArena(a) && (!isLegArena(a) || legsAllowed) && exercises.filter(e => e.arena === a).length < (arenaTier(a) === 1 ? 2 : 1))
      .sort((x, y) => exercises.filter(e => e.arena === x).length - exercises.filter(e => e.arena === y).length)
      .slice(0, 3);
    const sugState = { ...state, coach: coachOn(state.coach, di.iso) }; // séance exceptionnellement à la maison : suggestions faisables
    arenas.forEach(a => coachSuggestExercises(sugState, a, 2).forEach(c => fillSuggestions.push({ id: c.id, name: c.name, arena: a })));
  }
  return { exercises, notes, estMin, estKcal, warmup, fillSuggestions, slot, target, leftOut: dropped.map(e => e.questId) };
}

// Construit une séance complète (liste d'exercices avec objectifs chiffrés), mode full body A/B
function coachBuildSession(state, templateIdx, di, opts = {}) {
  const coach = getCoachSettings(state);
  const templates = composeTemplates(coachableQuests(state, di.iso), coach.sessionsPerWeek);
  const t = templates[templateIdx % templates.length];
  const notes = [];
  let quests = t.quests;
  if (!di.legsOk) {
    const without = quests.filter(q => !isLegArena(arenaOf(q)));
    if (without.length !== quests.length) notes.push(`Pas d'exercices de jambes (${di.legsWhy}) pour garder les jambes fraîches.`);
    quests = without;
  }
  const r = coachAssemble(state, quests, di, opts, notes, null);
  return { templateIdx, templateId: t.id, date: di.iso, ...r };
}

// Nombre maximal d'exercices par groupe dans une séance typée (mode simple : comme avant ; mode optimisé : un par petit muscle, deux pour les gros)
function typedCaps(type) {
  if (!isOptimized()) {
    if (type === 'PUSH') return { Pectoraux: 3, 'Épaules & Bras': 2, Abdominaux: 1 };
    if (type === 'PULL') return { Dos: 3, 'Épaules & Bras': 2, Abdominaux: 1 };
    return type === 'LEGS' ? { Jambes: 3, Abdominaux: 1 } : type === 'UPPER' ? { Dos: 2, Pectoraux: 2, 'Épaules & Bras': 2, Abdominaux: 1 } : { Jambes: 2, Dos: 2, Pectoraux: 2, 'Épaules & Bras': 2, Abdominaux: 1 };
  }
  const big = type === 'LEGS' ? ['Quadriceps', 'Ischio-jambiers'] : type === 'UPPER' ? ['Dos', 'Pectoraux'] : type === 'PUSH' ? ['Pectoraux', 'Épaules'] : type === 'PULL' ? ['Dos'] : [];
  const caps = {};
  typeArenas(type).forEach(a => { caps[a] = big.includes(a) ? 2 : 1; });
  return caps;
}

// Exercices d'une séance typée : les moins récemment travaillés d'abord
function coachTypedQuests(state, type, legsOk, iso = null) {
  const arenas = COACH_TYPES[type].arenas;
  const caps = typedCaps(type);
  const side = COACH_TYPES[type].side;
  const qs = coachableQuests(state, iso).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode' && sideOk(side, q));
  const lastDate = q => { const es = coachRealEntries(q); return es.length ? es[es.length - 1].date : ''; };
  const out = [];
  COACH_ARENAS.filter(a => arenas.includes(a) && (legsOk || !isLegArena(a))).forEach(a => {
    qs.filter(q => arenaOf(q) === a)
      .sort((x, y) => lastDate(x).localeCompare(lastDate(y)) || (coachIsCompound(y.name) ? 1 : 0) - (coachIsCompound(x.name) ? 1 : 0))
      .slice(0, caps[a])
      .sort((x, y) => (coachIsCompound(y.name) ? 1 : 0) - (coachIsCompound(x.name) ? 1 : 0))
      .forEach(q => out.push(q));
  });
  return out;
}

function coachBuildTypedSession(state, type, di, opts = {}) {
  const notes = [];
  let tp = type;
  if (tp === 'LEGS' && !di.legsOk) {
    tp = 'UPPER';
    notes.push(`Pas de jambes aujourd'hui (${di.legsWhy}) : séance haut du corps à la place.`);
  }
  if (tp === 'FB' && !di.legsOk) notes.push(`Pas d'exercices de jambes (${di.legsWhy}) pour garder les jambes fraîches.`);
  const quests = coachTypedQuests(state, tp, di.legsOk, di.iso);
  const r = coachAssemble(state, quests, di, { ...opts, side: COACH_TYPES[tp].side }, notes, COACH_TYPES[tp].arenas.filter(a => !isLegArena(a) || di.legsOk));
  return { templateIdx: -1, templateId: COACH_TYPES[tp].label, type: tp, typeLabel: COACH_TYPES[tp].label, date: di.iso, ...r };
}

/** Durée, calories et échauffement d'une séance dont les exercices ont été corrigés. */
export function refreshSession(state, s) {
  const w = Number(state.userWeightKg) || 82;
  const first = s.exercises.find(e => e.kind === 'load' && e.load >= 20 && e.method !== 'max_test');
  const at = k => coachRound(first.load * k, coachStep({ catalogId: '', name: first.name }, first.load));
  return {
    ...s,
    estMin: Math.round(coachEstimateMin(s.exercises) + testWarmMin(s.exercises)),
    estKcal: s.exercises.reduce((sum, e) => sum + calculateStrengthCalories({ unit: e.unit, timed: !!e.timed, weightKg: e.kind === 'load' ? e.load : 0, assistanceKg: e.kind === 'assisted' ? e.assist : 0, setDetails: e.targetReps, rpe: 7, userWeightKg: w }), 0),
    warmup: first ? `Échauffement conseillé sur « ${first.name} » : 1 × 8 à ${at(0.5)} kg, puis 1 × 4-5 à ${at(0.75)} kg, avant la première série de travail.` : '',
  };
}
/** Exercices que la relecture peut proposer ce jour-là : faisables, pas en pause, muscles reposés, jambes permises. */
export function reviewAllowed(state, iso, di, session) {
  const arenas = session.type && COACH_TYPES[session.type] ? COACH_TYPES[session.type].arenas : null;
  const side = session.type && COACH_TYPES[session.type] ? COACH_TYPES[session.type].side : null;
  const list = coachableQuests(state, iso).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode' && !q.paused && sideOk(side, q)
    && (!arenas || arenas.includes(arenaOf(q))) && (di.legsOk !== false || !isLegArena(arenaOf(q)) || session.exercises.some(e => isLegArena(e.arena))));
  return new Set(restMuscles(state, list, iso, []).map(q => q.id));
}
// 5.7 : toute séance proposée est relue avant d'être montrée : règles de l'appli, puis relecture du coach IA si elle existe
function reviewed(state, s, slot, di, opts) {
  if (!s || !s.exercises || !s.exercises.length || s.duo || s.maxTest) return s;
  const key = slot.iso || di.iso;
  const exStyles = exStylesOf(state.coach, key);
  const light = !!(opts.deload || opts.tired);
  const ctx = { iso: di.iso, light, deload: light, matchWeek: !!opts.matchWeek, exStyles, allowed: reviewAllowed(state, di.iso, di, s) };
  const s0 = light ? { ...s, light: true } : s;
  const own0 = applyChanges(state, s0, selfReview(state, s0, { exStyles }).changes, ctx);
  // 5.8 : puis les règles retenues des relectures passées du coach IA (sans internet)
  const known = applyChanges(state, own0.session, learnedChanges(state, own0.session, di.iso), ctx);
  const own = { session: known.session, applied: [...own0.applied, ...known.applied] };
  const sig = reviewSig(state, own.session);
  const ai = reviewFor(state, key, sig);
  const r = ai && !ai.off ? applyChanges(state, own.session, ai.changes, ctx) : { session: own.session, applied: [] };
  const out = own.applied.length || r.applied.length ? refreshSession(state, r.session) : r.session;
  return { ...out, review: { key, sig, own: own.applied, ai: r.applied } };
}

// Construit la séance prévue (mode A/B ou mode 3 séances)
export function coachBuildPlanned(state, slot, di, opts = {}) {
  return reviewed(state, buildPlanned(state, slot, di, opts), slot, di, opts);
}
function buildPlanned(state, slot, di, opts = {}) {
  // thème choisi par la personne (4.36) : respecté même un jour où le coach éviterait les jambes, avec un avertissement
  const chosen = dayTypeOf(state.coach, slot.iso || di.iso);
  // façon de travailler (4.42) : jour « Pliométrie » choisi, ou jour de sauts prévu par le coach (coach.plyo.perWeek)
  const styles = dayStylesOf(state.coach, slot.iso || di.iso).filter(x => !(opts.noMax && x === 'max'));
  const style = styles[0] || null;
  const autoPlyo = !!(slot.week && (slot.week.plyoDays || []).includes(slot.iso || di.iso)) && !(chosen && !COACH_TYPES[chosen].legs);
  const plyoDay = styles.includes('plyo') || autoPlyo;
  // 4.56 : façon choisie exercice par exercice pour ce jour (celles du jour PRÉVU si la séance est faite en avance)
  const exStyles = exStylesOf(state.coach, slot.iso || di.iso);
  opts = { ...opts, dayStyle: styles, exStyles };
  // séance à deux acceptée ce jour-là (4.51) : le plan commun passe avant tout le reste
  const duo = state.coach && state.coach.duos && state.coach.duos[slot.iso || di.iso];
  if (duo && duo.plan && !opts.noDuo) {
    const d = duoSession(state, duo, di.iso);
    if (d.exercises.length) {
      const w = Number(state.userWeightKg) || 82;
      const estKcal = d.exercises.reduce((sum, e) => sum + calculateStrengthCalories({ unit: e.unit, timed: !!e.timed, weightKg: e.kind === 'load' ? e.load : 0, assistanceKg: e.kind === 'assisted' ? e.assist : 0, setDetails: e.targetReps, rpe: 7, userWeightKg: w }), 0);
      const first = d.exercises.find(e => e.kind === 'load' && e.load >= 20);
      return {
        templateIdx: -1, templateId: 'Séance à deux', date: di.iso, exercises: d.exercises, estMin: d.estMin, estKcal, fillSuggestions: [], slot: coachSlotFor(getCoachSettings(state), di.iso), target: 0,
        duo: { id: duo.id || '', v: duo.plan.v === 2 ? 2 : 1, with: duo.with || '', theme: (duo.plan && duo.plan.theme) || 'auto' },
        warmup: first ? `Échauffement conseillé sur « ${first.name} » : 1 × 8 à ${coachRound(first.load * 0.5, coachStep({ catalogId: '', name: first.name }, first.load))} kg, puis 1 × 4-5 à ${coachRound(first.load * 0.75, coachStep({ catalogId: '', name: first.name }, first.load))} kg.` : '',
        notes: [`Séance à deux${duo.with ? ` avec ${duo.with}` : ''} (${duoThemeLabel((duo.plan && duo.plan.theme) || 'auto').toLowerCase()}) : vous faites les mêmes exercices, dans le même ordre, avec les mêmes séries${duo.plan.v === 2 ? ' et le même repos. Chacun a ses répétitions et sa charge, tirées' : ' et répétitions. Chacun a sa charge, tirée'} de ses propres séances : alternez sur le même poste pendant les repos.`, ...(duo.plan.min && d.estMin < duo.plan.min - 10 ? [`Vous vouliez environ ${duo.plan.min} min, mais vos exercices ne remplissent que ${d.estMin} min sur ce thème : ajoutez des exercices à vos listes ou choisissez « Corps entier ».`] : [])],
      };
    }
  }
  if (styles.includes('max') && !opts.noMax) {
    const t = coachBuildMaxTest(state, di, chosen, exStyles);
    if (t) return isHomeDay(state.coach, di.iso) && placeOf(state.coach) !== 'home' ? { ...t, home: true } : t;
    const s0 = buildPlanned(state, slot, di, { ...opts, noMax: true });
    return { ...s0, notes: ['Test de max prévu, mais aucun exercice à tester (pas encore pratiqué, ou tous passés à une autre façon de travailler) : séance normale aujourd’hui.', ...(s0.notes || []).filter(n => !/^Test de max prévu/.test(n))] };
  }
  if (plyoDay) opts = { ...opts, plyo: true };
  let s;
  if (chosen) {
    const legs = COACH_TYPES[chosen].legs && !di.legsOk;
    s = coachBuildTypedSession(state, chosen, legs ? { ...di, legsOk: true } : di, opts);
    s = { ...s, chosenType: chosen, notes: [`Séance « ${themeLabel(chosen)} » : c’est toi qui l’as choisie.`, ...(legs ? [`D’habitude le coach évite les jambes ce jour-là (${di.legsWhy}) : garde de la marge.`] : []), ...(s.notes || [])] };
  } else s = slot.type ? coachBuildTypedSession(state, slot.type, di, opts) : coachBuildSession(state, slot.templateIdx, di, opts);
  if (style) s = { ...s, style, styles, notes: [`Façon de travailler : « ${stylesLabel(styles)} », c’est toi qui l’as choisie.`, ...(s.notes || [])] };
  else if (plyoDay) s = { ...s, style: 'plyo' };
  // séance exceptionnellement à la maison (coach.homeDays) : repérée pour l'affichage et le « Machine prise ou pas le matériel ? »
  return isHomeDay(state.coach, di.iso) && placeOf(state.coach) !== 'home' ? { ...s, home: true } : s;
}

// Séance « Test de max » (4.50, maxTest.js) : 1 à 3 gros exercices, échauffement en montée puis essais ; null si
// aucun exercice ne s'y prête (la séance normale est alors construite, avec une note).
function coachBuildMaxTest(state, di, chosen, exStyles = {}) {
  const allowed = chosen ? COACH_TYPES[chosen].arenas : null;
  // 4.53.3 (Gabin : « bas du corps » choisi pour son test de max, mais pas de jambes) : un thème choisi avec des jambes
  // passe avant la règle « jambes au repos » (veille de sport ou de match), comme pour une séance normale
  const forced = !!(chosen && COACH_TYPES[chosen].legs && !di.legsOk);
  const legsOk = di.legsOk || forced;
  const lifts = pickMaxLifts(state, { legsOk, allowedArenas: allowed, quests: coachableQuests(state, di.iso) });
  const targets = lifts.map(q => computeExerciseTarget(q, { ...profileOpts(state, di.iso), today: di.iso }));
  // 4.56 : un exercice passé à une autre façon de travailler (crayon) n'est pas testé : il se fait normalement, après les tests
  const other = e => exStyles[e.questId] && exStyles[e.questId] !== 'max';
  const t = buildMaxTest(state, targets.filter(e => !other(e)), di.iso);
  if (!t.exercises.length) return null;
  const rest = applyMethods(state, targets.filter(other), { iso: di.iso, dayStyle: [], exStyles }).exercises;
  const exercises = [...t.exercises, ...rest];
  const notes = [...(forced ? [`D’habitude le coach évite les jambes ce jour-là (${di.legsWhy}) : tu as choisi de les tester, garde de la marge.`] : di.legsOk ? [] : [`Pas de test des jambes aujourd’hui (${di.legsWhy}). Pour les tester quand même, choisis le thème « Bas du corps » ou « Corps entier ».`]), ...t.notes];
  if (rest.length) notes.push(`${rest.map(e => e.name).join(', ')} : pas de test, la façon que tu as choisie, après les tests.`);
  const w = Number(state.userWeightKg) || 82;
  const estKcal = exercises.reduce((sum, e) => sum + calculateStrengthCalories({ unit: e.unit, timed: !!e.timed, weightKg: e.kind === 'load' ? e.load : 0, assistanceKg: e.kind === 'assisted' ? e.assist : 0, setDetails: e.targetReps, rpe: 9, userWeightKg: w }), 0);
  return {
    templateIdx: -1, templateId: 'Test de max', date: di.iso, exercises, notes,
    estMin: Math.round(sessionMinutes(exercises) + testWarmMin(exercises)), estKcal, warmup: '', fillSuggestions: [], slot: coachSlotFor(getCoachSettings(state), di.iso), target: 0,
    style: 'max', styles: ['max'], maxTest: t.mode, ...(chosen ? { chosenType: chosen } : {}),
  };
}

// 4.59 (Gabin : « le coach peut mettre plusieurs fois le même exercice, travaillé autrement : tractions 3 × 10 puis, plus
// tard, tractions en isométrique ») : passages EN PLUS d'un exercice déjà dans la séance, avec leur propre façon de
// travailler. Chaque passage a un identifiant de séance à lui (`questId` = « id#2 », « id#3 »…) et garde l'exercice dans
// `baseId` ; à l'enregistrement il rejoint l'entrée du jour de l'exercice (lib/sessionRecord.js, `extraBlocks`).
export const REPEAT_STYLES = ['normal', 'iso', 'iso_hold', 'ecc', 'expl'];
export const MAX_REPEATS = 4;
export const baseQuestId = id => String(id || '').split('#')[0];
export function addRepeats(state, exercises, repeats, iso, { deload = false } = {}) {
  if (!Array.isArray(repeats) || !repeats.length) return exercises;
  const byId = Object.fromEntries((state.quests || []).map(q => [q.id, q]));
  const out = exercises.slice();
  const count = {};
  repeats.slice(0, MAX_REPEATS).forEach(r => {
    const q = r && byId[r.questId];
    if (!q || q.type !== 'strength' || q.goalMode === 'free_mode' || !REPEAT_STYLES.includes(r.style)) return;
    const e = computeExerciseTarget(q, { ...profileOpts(state, iso), today: iso, deload });
    const n = Math.round(Number(r.sets));
    if (n >= 1 && n <= 8) {
      e.targetReps = Array.from({ length: n }, (_, i) => e.targetReps[Math.min(i, e.targetReps.length - 1)]);
      e.sets = n;
      e.manualSets = true;
    }
    const x = applyMethods(state, [e], { iso, deload, minutes: 0, dayStyle: [], exStyles: { [q.id]: r.style } }).exercises[0] || e;
    count[q.id] = (count[q.id] || 1) + 1;
    const k = count[q.id];
    const item = {
      ...x, questId: `${q.id}#${k}`, baseId: q.id, repeat: k, superset: null,
      name: `${q.name} (${k}e passage)`,
      reason: `${k}e passage de cet exercice dans la séance, travaillé autrement. ${x.reason || ''}`.trim(),
    };
    const at = Number.isInteger(r.at) && r.at >= 0 && r.at < out.length ? r.at : out.length;
    out.splice(at, 0, item);
  });
  return out;
}

// Séance construite à la main par l'utilisateur (liste d'exercices + date choisie)
// réglage de séries / reps de la personne (pas la charge) : s'il change après coup, il passe avant la séance de départ
const setsChoice = q => { const o = (q && q.coachOverride) || {}; return JSON.stringify([o.sets || 0, o.reps || 0, o.repsDelta || 0]); };
const loadChoice = q => { const o = (q && q.coachOverride) || {}; return o.load === undefined ? null : Number(o.load); };

/**
 * Ce qu'une séance personnalisée garde de la séance affichée (Personnaliser, Échanger) : séries et reps de chaque exercice.
 * 4.98.1 (Gabin : « j'ai changé un exercice et ça m'a changé le squat ») : une séance à deux garde aussi son repos commun.
 */
export function keepSession(state, session) {
  const sets = {};
  const base = {};
  const duo = session && session.duo ? session.duo : null;
  ((session && session.exercises) || []).forEach(e => {
    if (e.repeat) return;
    sets[e.questId] = Number(e.baseSets) || e.sets;
    if (e.method === 'max_test') return;
    base[e.questId] = {
      ...(!duo && e.lr ? { lr: e.lr } : {}),
      // 5.5.1 (Gabin : « juste en cliquant sur modifier, ça change l'exercice ») : la façon de travailler est gardée aussi
      ...(duo ? {} : { m: e.method || 'straight', why: e.methodWhy || '', ...(e.fast ? { fast: true } : {}), ...(e.superset ? { ss: e.superset } : {}) }),
      reps: (Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps).slice(),
      // 5.7 : corrigé par la relecture : sa charge et sa raison suivent aussi (tant que l'exercice n'est pas refait ou réglé)
      ...(!duo && e.change === 'review' ? { rv: e.reviewed || '', n: coachRealEntries((state.quests || []).find(q => q.id === e.questId) || {}).length, ...(e.kind === 'load' ? { load: e.load } : {}) } : {}),
      ...(duo ? { rest: e.restSec, choice: setsChoice((state.quests || []).find(q => q.id === e.questId)), ...(duo.v === 1 && e.kind === 'load' ? { load: e.load, loadChoice: loadChoice((state.quests || []).find(q => q.id === e.questId)) } : {}) } : {}),
    };
  });
  return { sets, base, ...(duo ? { duo } : {}) };
}

export function coachBuildCustomSession(state, questIds, dateIso, opts = {}) {
  const byId = {};
  (state.quests || []).forEach(q => { byId[q.id] = q; });
  const quests = (questIds || []).map(id => byId[id]).filter(q => q && q.type === 'strength' && q.goalMode !== 'free_mode');
  const deloadOn = !!opts.deload || !!opts.tired;
  // 4.51.3 (retour de Gabin : « personnaliser remet tout à zéro ») : la façon de travailler du jour de la séance reste ;
  // jour « Test de max » : les exercices choisis deviennent des tests (tous types)
  const styles = opts.dayStyle !== undefined ? [].concat(opts.dayStyle || []) : dayStylesOf(state.coach, dateIso);
  // 4.56 : façon choisie exercice par exercice (crayon) : un jour « Test de max », un exercice passé à une autre façon n'est
  // pas testé ; un autre jour, un exercice passé en « Test de max » est testé en premier, le reste suit normalement
  const exSt = { ...(opts.exStyles !== undefined ? opts.exStyles || {} : exStylesOf(state.coach, dateIso)) };
  if (styles.includes('max')) quests.forEach(q => { if (!exSt[q.id]) exSt[q.id] = 'max'; });
  if (quests.length && quests.every(q => exSt[q.id] === 'max')) {
    const targets = quests.map(q => computeExerciseTarget(q, { ...profileOpts(state, dateIso), today: dateIso }));
    const t = buildMaxTest(state, targets, dateIso);
    if (t.exercises.length) {
      const warmMin = t.exercises.reduce((m, e) => m + (maxTestWarmup(e) || []).reduce((x, w) => x + (setWorkSec(w.reps) + w.restSec) / 60, 0), 0);
      const w = Number(state.userWeightKg) || 82;
      const estKcal = t.exercises.reduce((sum, e) => sum + calculateStrengthCalories({ unit: e.unit, timed: !!e.timed, weightKg: e.kind === 'load' ? e.load : 0, assistanceKg: e.kind === 'assisted' ? e.assist : 0, setDetails: e.targetReps, rpe: 9, userWeightKg: w }), 0);
      return { templateIdx: -1, templateId: 'Test de max', date: dateIso, exercises: t.exercises, notes: ['Ta liste d’exercices, en test de max.', ...t.notes], estMin: Math.round(sessionMinutes(t.exercises) + warmMin), estKcal, warmup: '', custom: true, style: 'max', styles: ['max'], maxTest: t.mode };
    }
  }
  // séance à deux personnalisée : elle le reste tant que l'invitation n'est pas annulée
  const duo = opts.duo && Object.values((state.coach && state.coach.duos) || {}).some(d => d && d.id === opts.duo.id) ? opts.duo : null;
  const commonRest = duo ? Object.fromEntries(((cleanDuoPlan(Object.values(state.coach.duos).find(d => d && d.id === duo.id).plan) || {}).ex || []).map(x => [x.c, x.rest])) : {};
  const exercises = quests.map(q => {
    const po = profileOpts(state, dateIso);
    // 5.8 : règle retenue APRÈS que cette séance a été gardée : elle ne la change pas (règle 5.5.1)
    const kept = opts.base && opts.base[q.id];
    if (duo) po.learned = {}; // à deux : séries communes, aucune règle personnelle
    else if (kept && po.learned[q.id] !== kept.lr) po.learned = { ...po.learned, [q.id]: kept.lr };
    const e = computeExerciseTarget(q, {
      ...po,
      today: dateIso,
      deload: deloadOn,
      matchLegs: !!opts.matchWeek && isLegArena(arenaOf(q)),
      reduceSets: !!opts.matchWeek && isLegArena(arenaOf(q))
    });
    // séance dictée ou collée (« Prochaine séance » de la dictée) : charge, séries et répétitions telles quelles,
    // sauf si la personne a réglé l'exercice ensuite (« Tu décides » : e.manual)
    const t = opts.targets && opts.targets[q.id];
    if (t && !e.manual) {
      const reps = (Array.isArray(t.reps) && t.reps.length ? t.reps : e.targetReps).map(r => Math.max(1, Number(r) || 1));
      const sets = Math.max(1, Math.min(10, Number(t.sets) || reps.length));
      e.sets = sets;
      e.targetReps = Array.from({ length: sets }, (_, i) => (reps[i] !== undefined ? reps[i] : reps[reps.length - 1]));
      if (e.kind === 'load' && Number(t.load) > 0) e.load = Number(t.load);
      if (e.kind === 'assisted' && t.assist !== undefined && t.assist !== null) e.assist = Number(t.assist) || 0;
      e.restSec = restFor({ id: e.catalogId, name: e.name, reps: Math.min(...e.targetReps), timed: e.timed, compound: e.compound, arena: e.arena }).sec;
      e.change = 'dictated';
      e.dictated = true;
      e.manualSets = true;
      e.reason = 'Ta séance, dictée ou collée par toi : le coach la reprend telle quelle. Tu peux l’ajuster ici ou revenir à sa proposition.';
      return e;
    }
    // 4.60.6 : séance personnalisée à partir de la séance proposée : mêmes séries et reps (sauf réglage de la personne ensuite)
    const b = opts.base && opts.base[q.id];
    if (duo) {
      const same = b && Array.isArray(b.reps) && b.reps.length && !(e.manual && setsChoice(q) !== b.choice);
      const n = Number(opts.sets && opts.sets[q.id]) || 3;
      if (same) e.targetReps = b.reps.slice(0, 10).map(r => Math.max(1, Math.round(Number(r)) || 1));
      else if (!e.manualSets) e.targetReps = Array.from({ length: Math.min(10, n) }, (_, i) => e.targetReps[Math.min(i, e.targetReps.length - 1)]);
      if (same || !e.manualSets) { e.zones = undefined; e.fromBase = true; }
      if (same && Number(b.load) > 0 && loadChoice(q) === b.loadChoice) e.load = Number(b.load);
      e.sets = e.targetReps.length;
      e.restSec = Number(b && b.rest) || commonRest[q.catalogId] || Math.max(90, e.restSec);
      e.manualSets = true;
      e.duo = true;
      if (!e.manual) { e.change = 'duo'; e.reason = `Séance à deux${duo.with ? ` avec ${duo.with}` : ''} : mêmes séries et même repos, ta charge et tes répétitions viennent de tes propres séances.`; }
      return e;
    }
    // 5.7 : séance gardée d'avant : 8 à 12 reps n'iraient plus avec la charge lourde d'un objectif de force
    // (et correction du coach faite avant une nouvelle séance de l'exercice, ou charge réglée depuis : ses répétitions ne vont plus avec)
    const stale = !!(b && b.rv !== undefined && (b.n !== coachRealEntries(q).length || (e.manual && e.kind === 'load')));
    const old = stale || !!(b && e.heavy && b.rv === undefined && Array.isArray(b.reps) && Math.min(...b.reps.map(Number)) > 6);
    if (b && !duo && !old) { if (b.fast) e.fast = true; if (b.m) e.kept = { m: b.m, why: b.why || '', ss: b.ss || null }; }
    // (un réglage de séries / reps fait ensuite au crayon passe avant : manualSets ; charge ou aide réglées : la base reste)
    if (old) return e;
    if (b && !e.manualSets && Array.isArray(b.reps) && b.reps.length) {
      e.targetReps = b.reps.slice(0, 10).map(r => Math.max(1, Math.round(Number(r)) || 1));
      e.sets = e.targetReps.length;
      e.manualSets = true;
      e.fromBase = true;
      if (b.rv !== undefined && !e.manual && b.n === coachRealEntries(q).length) {
        if (Number(b.load) > 0 && e.kind === 'load') e.load = deloadOn ? Math.min(e.load, Number(b.load)) : Number(b.load);
        e.restSec = restFor({ id: e.catalogId, name: e.name, reps: Math.min(...e.targetReps), timed: e.timed, compound: e.compound, arena: e.arena }).sec;
        Object.assign(e, { change: 'review', reviewed: b.rv, reason: b.rv || e.reason });
      }
      return e;
    }
    const want = opts.sets && Number(opts.sets[q.id]);
    if (!deloadOn && !e.manualSets && want > e.sets && want <= 8) {
      while (e.sets < want) { e.sets += 1; e.targetReps.push(e.targetReps[e.targetReps.length - 1]); }
    }
    return e;
  });
  const maxNotes = [];
  const withTests = applyExMax(state, exercises, dateIso, exSt, maxNotes);
  const mOpts = { iso: dateIso, deload: deloadOn, minutes: 0, dayStyle: styles.filter(x => x !== 'max'), exStyles: exSt };
  // à deux : séries simples, comme la séance de départ, sauf une façon de travailler choisie pour un exercice
  const meth = duo
    ? { exercises: withTests.flatMap(e => (exSt[e.questId] ? applyMethods(state, [e], mOpts).exercises : [{ ...e, method: 'straight', plan: null }])), notes: [] }
    : applyMethods(state, withTests, mOpts);
  const exercisesM = addRepeats(state, meth.exercises, opts.repeats, dateIso, { deload: deloadOn });
  const w = Number(state.userWeightKg) || 82;
  const estMin = Math.round(coachEstimateMin(exercisesM) + testWarmMin(exercisesM));
  const estKcal = exercisesM.reduce(
    (s, e) => s + calculateStrengthCalories({ unit: e.unit, timed: !!e.timed, weightKg: e.kind === 'load' ? e.load : 0, assistanceKg: e.kind === 'assisted' ? e.assist : 0, setDetails: e.targetReps, rpe: 7, userWeightKg: w }),
    0
  );
  const first = exercisesM.find(e => e.kind === 'load' && e.load >= 20 && e.method !== 'max_test'); // le test a son propre échauffement
  const warmup = first
    ? `Échauffement conseillé sur « ${first.name} » : 1 × 8 à ${coachRound(first.load * 0.5, coachStep({ catalogId: '', name: first.name }, first.load))} kg, puis 1 × 4-5 à ${coachRound(first.load * 0.75, coachStep({ catalogId: '', name: first.name }, first.load))} kg, avant la première série de travail.`
    : '';
  return { templateIdx: -1, templateId: 'Perso', date: dateIso, exercises: exercisesM, notes: [...(opts.tired && !opts.deload ? ['Séance allégée (−10 % de charge, une série de moins) parce que tu as indiqué être fatigué aujourd’hui.'] : []), ...maxNotes, ...meth.notes], estMin, estKcal, warmup, custom: true, ...(deloadOn ? { light: true } : {}), ...(duo ? { duo } : {}) };
}
