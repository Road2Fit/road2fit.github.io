import { STRENGTH_GOAL, learnedProfile, profileFor } from './profiles';
import { hasSides, isPlank, isUnilateral, zoneList, zonesOf } from '../lib/unilateral';
import { repSchemeOf } from './repScheme';
import { restFor } from './rest';
import { assistChangeText, assistText, nextAssistDown } from '../lib/assist';
import { CONTRACTION_METHODS, normalizeForProgress } from './methods';
import { decideProfileTarget } from './profileTarget';
import { perfTarget } from '../data/perfMeasure';
import { COACH_ARENAS, coachDaysBetween, coachEquip, coachIsCompound, coachKind, coachRealEntries, coachRound, coachSetsOf, coachStep } from './settings';

import { getTodayISODate } from '../lib/dates';
import { evaluateQuestProgress } from '../lib/progress';
import { isTimedQuest } from '../lib/quests';
import { arenaOf, arenaTier, isAbsArena, isOptimized } from '../data/muscles';

// Objectif de la prochaine séance pour UN exercice
export function computeExerciseTarget(q, opts = {}) {
  const today = opts.today || getTodayISODate();
  const kind = coachKind(q);
  const T = isTimedQuest(q);
  const inc = T ? 5 : 1;
  let sets = Math.max(1, Math.min(6, Number(q.goalSets) || 3));
  const R = Math.max(1, Number(q.goalReps) || 6);
  const goalAssist = Number(q.goalAssistanceKg) || 0;
  const entries = coachRealEntries(q);
  const normal = entries.filter(e => !CONTRACTION_METHODS.includes(e.method) && e.method !== 'max_test' && !e.circuit); // circuit (4.70) et test de max (4.50) : ne règle pas non plus la charge
  const progEntries = normal.length ? normal : entries; // une séance d'isométrie ou d'excentrique ne règle pas la charge habituelle
  // dernière séance, quelle que soit sa forme (pyramide, dégressives, séance dictée…) : ramenée à ce qui juge la progression
  // 4.72 : planche avec les côtés : seules les séries AU CENTRE jugent la planche (les côtés ont leur propre durée, plus bas)
  const last = plankCenter(q, normalizeForProgress(progEntries[progEntries.length - 1] || null, kind, R), sets, progEntries);
  const arena = arenaOf(q);
  const compound = coachIsCompound(q.name);
  const boss = evaluateQuestProgress(q).isBossDefeated;

  let load = kind === 'load' ? Number(q.currentValue) || 0 : 0;
  let assist = kind === 'assisted' ? Number(q.currentAssistanceKg) || 0 : 0;
  let reps = Array(sets).fill(R);
  let change = 'new';
  let reason = '';

  // Profil de travail choisi (puissance / hypertrophie / endurance de force) : il fixe la fourchette de répétitions,
  // les séries, le repos et la charge ; sans profil (« automatique »), c'est l'ancien calcul ci-dessous.
  const scheme = repSchemeOf(q);
  // 5.7 : objectif de force sur cet exercice : séries lourdes, sauf si la personne a déjà choisi le profil Puissance
  const heavy = kind === 'load' && compound && opts.profile !== 'puissance' && (opts.strength || []).includes(q.id);
  const lr = !heavy && !scheme && !T && !opts.deload && !opts.matchLegs && kind === 'load' ? Number((opts.learned || {})[q.id]) || 0 : 0; // 5.8 : reps retenues d'une relecture
  const P = scheme || T ? null : heavy ? STRENGTH_GOAL : lr ? learnedProfile(lr, compound, { base: profileFor(opts.profile, compound), goalSets: q.goalSets, bigStep: coachStep(q, Number((last && last.value) || load)) > 0.1 * Number((last && last.value) || load) }) : profileFor(opts.profile, compound);
  const pr = P
    ? decideProfileTarget({ q, P, kind, last, today, opts, boss, load, assist, compound, goalAssist })
    : null;
  if (pr) {
    sets = pr.sets;
    load = pr.load;
    assist = pr.assist;
    reps = pr.reps;
    change = pr.change;
    reason = pr.reason;
  } else if (!last) {
    change = 'new';
    reason =
      kind === 'load'
        ? `Charge de départ : ${load} kg. Ajuste-la pendant la séance si c'est trop lourd ou trop léger.`
        : kind === 'assisted'
          ? `Départ : ${assistText(assist)}.`
          : T ? `Objectif : ${R} s par série. Pars de ce que tu tiens proprement et ajoute environ 5 s par séance.` : `Objectif : ${R} répétitions par série.`;
  } else {
    let prevSets = coachSetsOf(last, sets, R);
    // Charge (ou aide) changée entre deux séries : la référence est celle de la DERNIÈRE série réalisée, et on ne juge
    // les répétitions que sur les séries faites à cette charge ou plus dures (les plus légères servaient à monter / descendre).
    const perSet = kind === 'load' ? last.setLoads : kind === 'assisted' ? last.setAssists : null;
    const mixed = Array.isArray(perSet) && perSet.length === prevSets.length && new Set(perSet.map(Number)).size > 1;
    const refSet = mixed ? Number(perSet[perSet.length - 1]) || 0 : null;
    if (mixed) prevSets = prevSets.filter((_, i) => (kind === 'load' ? Number(perSet[i]) >= refSet : Number(perSet[i]) <= refSet));
    // séries manquantes à la charge de référence : comptées juste sous l'objectif (on garde cette charge et on vise l'objectif)
    const missing = mixed ? Math.max(0, R - inc) : 0;
    const padded = Array.from({ length: sets }, (_, i) => (prevSets[i] !== undefined ? Number(prevSets[i]) || 0 : missing));
    const minReps = Math.min(...padded);
    const excess = minReps - R;
    const rpe = Number(last.rpe) || 7;
    const gap = coachDaysBetween(last.date, today);
    const lastLoad = kind === 'load' ? (mixed ? refSet : Number(last.value) || load) : 0;
    const lastAssist = kind === 'assisted' ? (mixed ? refSet : Number(last.assistanceKg) || 0) : 0;
    load = lastLoad;
    assist = lastAssist;
    const stepL = coachStep(q, load);
    const holdWord = kind === 'load' ? 'charge' : kind === 'assisted' ? 'aide' : 'difficulté';

    if (gap >= 14) {
      change = 'resume';
      const f = gap >= 21 ? 0.9 : 0.95;
      if (kind === 'load') load = Math.max(stepL, coachRound(load * f, stepL));
      if (kind === 'assisted') assist = assist + (gap >= 21 ? 5 : 2.5);
      reps = Array(sets).fill(R);
      reason = `Reprise après ${gap} jours sans cet exercice : on repart un peu plus léger pour retrouver les sensations.`;
    } else if (minReps >= R) {
      if (boss) {
        change = 'goal';
        reason = 'Objectif atteint ! Valide le niveau suivant dans l’onglet Exercices pour définir un nouveau but.';
      } else if (rpe >= 9 && excess < 2) {
        change = 'hold';
        reason = `Séance précédente ressentie très dure (RPE ${rpe}) : on consolide la même ${holdWord} une séance de plus.`;
      } else if (kind === 'load' && !scheme && stepL / Math.max(0.1, load) > 0.1 && minReps < R + topExtra(R)) {
        // charge légère (haltère de 4 kg, poulie…) : le plus petit cran ferait +15 à +50 % d'un coup. Double progression :
        // +1 rép par série jusqu'à R + quelques reps, puis le cran de charge en repartant de R (ACSM 2009 : +2 à 10 %).
        const top = R + topExtra(R);
        change = 'up';
        reps = Array(sets).fill(Math.min(top, minReps + 1));
        reason = `${minReps} reps réussies partout. À ${load} kg, le plus petit cran (+${stepL} kg) ferait +${Math.round((stepL / Math.max(0.1, load)) * 100)} % d’un coup : on monte d’abord les répétitions (jusqu’à ${top}), puis la charge.`;
      } else if (kind === 'load') {
        let pct = excess >= 2 ? 0.05 : excess === 1 ? 0.035 : 0.025;
        const easy = rpe <= 6; // ressenti facile : on peut monter un peu plus fort
        if (easy) pct = Math.min(0.075, pct + 0.025);
        let nl = coachRound(load * (1 + pct), stepL);
        if (nl <= load) nl = coachRound(load + stepL, stepL);
        const goalV = Number(q.goalValue) || 0;
        if (goalV > load && nl > goalV) nl = goalV;
        change = 'up';
        reason = `${R} reps réussies sur toutes les séries (ressenti ${rpe}/10${easy ? ', facile : on monte un peu plus' : ''}) → +${coachRound(nl - load, 0.5)} kg (+${Math.round(((nl - load) / Math.max(1, load)) * 100)} %). Repère ACSM : +2 à 10 %.`;
        load = nl;
      } else if (kind === 'assisted') {
        const easy = rpe <= 6; // ressenti facile : un cran de plus
        const step = nextAssistDown(assist, goalAssist, easy ? 2.5 : 0);
        if (step.reached) {
          change = 'goal';
          reason = step.lest ? 'Objectif de lest atteint ! Valide le niveau suivant dans l’onglet Exercices.' : 'Objectif atteint sans aide ! Valide le niveau suivant dans l’onglet Exercices.';
        } else {
          change = 'assist_down';
          reason = `${R} reps réussies partout (ressenti ${rpe}/10${easy ? ', facile' : ''}) → ${assistChangeText(assist, step.value)}.`;
          assist = step.value;
        }
      } else {
        change = 'goal';
        reason = T ? 'Objectif de durée atteint ! Valide le niveau suivant dans l’onglet Exercices.' : 'Objectif de répétitions atteint ! Valide le niveau suivant dans l’onglet Exercices.';
      }
      if (!reps) reps = Array(sets).fill(R);
    } else {
      change = 'hold';
      reps = padded.map(r => Math.min(R, Math.max(1, r + inc)));
      reason = `Dernière fois : ${(last.centerSets || padded).join(' - ')}${T ? ' s' : ''}. On garde la même ${holdWord} et on vise +${inc}${T ? ' s' : ' rép'} par série (objectif ${R}${T ? ' s' : ''}).`;
      const prev = progEntries[progEntries.length - 2];
      if (prev) {
        const pSets = Array.from({ length: sets }, (_, i) => Number(coachSetsOf(prev, sets, R)[i]) || 0);
        const sameLoad = kind === 'load' ? Number(prev.value) === Number(last.value) : Number(prev.assistanceKg || 0) === Number(last.assistanceKg || 0);
        // un recul n'est justifié que si la dernière séance était vraiment dure (ressenti 8 ou plus)
        if (sameLoad && !mixed && Math.min(...pSets) < R && rpe >= 8) {
          if (kind === 'load') {
            const nl = coachRound(load * 0.93, stepL);
            if (nl < load) {
              load = nl;
              change = 'down';
              reps = Array(sets).fill(R);
              reason = `${R} reps non atteintes 2 séances de suite : on recule d’environ 7 % pour repartir proprement.`;
            }
          } else if (kind === 'assisted') {
            assist = assist + 2.5;
            change = 'down';
            reps = Array(sets).fill(R);
            reason = `${R} reps non atteintes 2 séances de suite : ${assist > 0 ? `l’aide remonte à ${assist} kg` : `on passe à ${assistText(assist)}`} pour consolider.`;
          }
        }
      }
    }
  }

  if (opts.deload) {
    if (kind === 'load') load = Math.max(coachStep(q, load), coachRound(load * 0.9, coachStep(q, load)));
    sets = Math.max(2, sets - 1);
    reason += ' • Semaine allégée : −10 % de charge, une série de moins.';
  } else if (opts.reduceSets && sets > 2) {
    sets = sets - 1;
    reason += ` • ${typeof opts.reduceSets === 'string' ? opts.reduceSets : 'Semaine de compétition : une série de moins.'}`;
  }
  reps = Array.from({ length: sets }, (_, i) => reps[i] !== undefined ? reps[i] : reps[reps.length - 1] || R);
  if (last && last.equivalentOf) reason += ` • Dernière séance à charges différentes : ta meilleure série vaut environ ${last.value} kg pour ${R} reps (max estimé ${last.equivalentOf.best} kg).`;

  // Décision de l'utilisateur : elle prime sur la proposition du coach jusqu'à la prochaine séance de cet exercice
  // (voir « Tu décides » dans l'onglet Coach). On garde la proposition du coach pour pouvoir y revenir.
  // 4.60.3 : « toujours le même nombre de reps » : la moyenne arrondie à chaque série
  if (opts.evenReps && reps.length > 1 && reps.some(r => r !== reps[0])) { const avg = Math.round(reps.reduce((t, r) => t + r, 0) / reps.length); reps = reps.map(() => avg); }
  const suggested = { load, assist, sets, targetReps: reps.slice(), change };
  const choice = q.coachOverride;
  const manual = !!(choice && choice.entries === entries.length);
  if (manual) {
    if (kind === 'load' && choice.load !== undefined) load = Number(choice.load) || 0;
    if (kind === 'assisted' && choice.assist !== undefined) assist = Number(choice.assist) || 0; // négatif = lest
    if (choice.repsDelta) reps = reps.map(r => Math.max(1, r + choice.repsDelta));
    // nombre de séries choisi (1 à 10) : la dernière série est répétée, ou on retire les dernières
    if (choice.sets) { sets = Math.max(1, Math.min(10, Math.round(Number(choice.sets)) || sets)); reps = Array.from({ length: sets }, (_, i) => (reps[i] !== undefined ? reps[i] : reps[reps.length - 1])); }
    // 4.59 : répétitions imposées série par série (coach IA : « 6, 6, 6, 6 ») : telles quelles
    if (Array.isArray(choice.reps) && choice.reps.length) { reps = choice.reps.map(r => Math.max(1, Math.round(Number(r)) || 1)).slice(0, 10); sets = reps.length; }
    change = 'manual';
    const was = kind === 'load' ? `${suggested.load} kg` : kind === 'assisted' ? assistText(suggested.assist) : suggested.targetReps.join(' - ') + (T ? ' s' : ' reps');
    reason = `Ta décision : tu as choisi toi-même cet objectif. Le coach proposait ${was}.`;
  }

  // 4.60.6 : machine d'abdos à obliques : séries réparties centre / oblique droit / oblique gauche (choix de la personne)
  const zl = zoneList(zonesOf(q));
  if (zl) {
    const avg = Math.max(1, Math.round(reps.reduce((t, x) => t + x, 0) / reps.length));
    sets = zl.length;
    const imposed = manual && Array.isArray(choice.reps) && choice.reps.length === zl.length;
    if (!isPlank(q)) reps = zl.map(() => avg);
    else if (!imposed) {
      const side = Math.max(inc, plankSideTarget(progEntries, avg, R, inc) + (manual && Number(choice.repsDelta) ? Number(choice.repsDelta) : 0));
      reps = zl.map(z => (z === 'center' ? avg : side));
      if (hasSides(zl)) reason += ` • Côtés : ${side}${T ? ' s' : ' reps'} sur chaque bras.`;
    }
  }
  return {
    questId: q.id, catalogId: q.catalogId, name: q.name, icon: q.icon, arena, kind, compound, uni: isUnilateral(q), ...(zl ? { zones: zl } : {}),
    // repos calculé pour CET exercice et cette charge (coach/rest.js) ; profil endurance : repos courts voulus (≤ 90 s, ACSM 2009)
    restSec: restOf(q, arena, reps, T, compound, pr ? P.id : null), sets, targetReps: reps, goalReps: pr ? pr.hi : R,
    profile: pr ? P.id : null, ...(heavy && pr ? { heavy: true } : {}), ...(lr && pr ? { lr } : {}), scheme: scheme ? scheme.id : null, repRange: pr ? [pr.lo, pr.hi] : null,
    load, assist, change, reason, unit: q.unit, equip: coachEquip(q), timed: T, manual, manualSets: !!zl || !!(manual && (choice.sets || (Array.isArray(choice.reps) && choice.reps.length))), repsFixed: !!(manual && Array.isArray(choice.reps) && choice.reps.length), suggested,
    // sauts mesurés en hauteur ou en distance (4.52) ; 4.60.3 : hauteur de la caisse / de chute choisie par la personne
    perf: manual && Number(choice.perf) > 0 && perfTarget(q) ? { ...perfTarget(q), cm: Number(choice.perf), reason: `Hauteur choisie par toi : ${Number(choice.perf)} cm.` } : perfTarget(q),
    // réglage annulé par « Revenir à la proposition du coach » : on peut le remettre tant qu'aucune séance n'a été faite
    canRestore: !manual && !!(q.coachOverridePrev && q.coachOverridePrev.entries === entries.length)
  };
}

// 4.72 : planche : dernière séance ramenée à ses séries au centre (répétées jusqu'au nombre de séries habituel)
function plankCenter(q, last, sets, entries) {
  if (!last || !isPlank(q) || !hasSides(last.setZones)) return last;
  const center = e => (hasSides(e.setZones) ? (e.setDetails || []).filter((_, i) => e.setZones[i] !== 'right' && e.setZones[i] !== 'left') : e.setDetails || []).map(Number);
  // que des côtés la dernière fois : la durée au centre vient de la séance d'avant
  const c = center(last).length ? center(last) : center([...entries].reverse().find(e => center(e).length) || {});
  const { setZones, ...rest } = last;
  if (!c.length) return null;
  return { ...rest, setDetails: Array.from({ length: Math.max(sets, c.length) }, (_, i) => (c[i] !== undefined ? c[i] : c[c.length - 1])), centerSets: c };
}
// 4.72 : durée sur chaque bras : la première fois les 2/3 du centre (même rapport que planche / gainage latéral dans le catalogue),
// ensuite le bras le plus faible + 5 s, sans dépasser l'objectif ; séance ressentie très dure : on garde la même durée
function plankSideTarget(entries, center, R, inc) {
  const e = [...entries].reverse().find(x => hasSides(x.setZones) && Array.isArray(x.setDetails) && x.setZones.length === x.setDetails.length);
  const list = e ? e.setDetails.filter((_, i) => e.setZones[i] === 'right' || e.setZones[i] === 'left').map(Number).filter(n => n > 0) : [];
  if (!list.length) return Math.max(inc, Math.round((center * 2) / 3 / inc) * inc);
  return Math.min(R, Math.min(...list) + ((Number(e.rpe) || 7) >= 9 ? 0 : inc));
}

// répétitions en plus avant de monter un cran de charge trop gros (charge légère) : 8 → 11, 10 → 14, 12 → 16
const topExtra = R => Math.max(2, Math.round(R * 0.35));

const restOf = (q, arena, reps, timed, compound, profile) => {
  const sec = restFor({ id: q.catalogId, name: q.name, reps: Math.min(...reps.map(Number).filter(n => n > 0), 99), timed, compound, arena }).sec;
  return profile === 'endurance' ? Math.min(90, sec) : sec;
};

// Répartition des exercices de l'utilisateur dans N séances « corps entier »
export function composeTemplates(quests, N) {
  const strength = (quests || []).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode');
  const byArena = {};
  strength.forEach(q => {
    const a = arenaOf(q);
    (byArena[a] = byArena[a] || []).push(q);
  });
  const templates = Array.from({ length: N }, (_, i) => ({ idx: i, id: 'ABC'[i], quests: [] }));
  COACH_ARENAS.forEach((a, gi) => {
    const list = (byArena[a] || []).slice().sort((x, y) => String(x.id).localeCompare(String(y.id)));
    const tier = arenaTier(a);
    const cap = isAbsArena(a) ? 1 : isOptimized() && tier > 1 ? 1 : 2;
    if (!list.length) return;
    // chaque groupe est travaillé dans chaque séance (fréquence ≥ 2/semaine) :
    // les exercices sont répartis, et s'il y en a moins que de séances, ils sont répétés
    templates.forEach((t, i) => {
      // mode optimisé : les petits muscles (mollets, avant-bras, obliques…) tournent, un séance sur deux, pour garder des séances de durée raisonnable
      if (isOptimized() && tier === 3 && N > 1 && (gi + i) % 2 !== 0) return;
      let mine = list.filter((q, j) => j % N === i).slice(0, cap);
      if (!mine.length) mine = [list[i % list.length]];
      mine.forEach(q => t.quests.push(q));
    });
  });
  templates.forEach(t =>
    t.quests.sort((x, y) => {
      const ax = COACH_ARENAS.indexOf(arenaOf(x));
      const ay = COACH_ARENAS.indexOf(arenaOf(y));
      if (ax !== ay) return ax - ay;
      return (coachIsCompound(y.name) ? 1 : 0) - (coachIsCompound(x.name) ? 1 : 0);
    })
  );
  return templates;
}
