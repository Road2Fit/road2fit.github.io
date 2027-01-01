// 5.3 (Gabin : « le coach me propose une séance qu'il note lui-même 6,5 ; il doit faire des choix, travailler des exercices des
// fois et des fois non, selon les priorités ») : dernière étape de la construction d'une séance. Tout ce qui a été réuni (base,
// objectifs, geste du sport, sauts…) est comparé, et le coach ne garde que ce qui compte le plus aujourd'hui. Ce qui est laissé de
// côté devient prioritaire la fois suivante (ancienneté + retard de la semaine).
// Repères (sources : data/volumeSources.js) :
//  - Remmert 2026 : gain par séance de plus en plus faible ; plus de gain détectable au-delà d'environ 11 séries par muscle (masse)
//    et 2 séries directes (force) dans une séance ;
//  - Iversen 2021 : au minimum un exercice de jambes, un tirage et une poussée, poly-articulaires d'abord ;
//  - Nunes 2021, ACSM 2026 : on progresse le plus en force sur ce qu'on fait en premier ;
//  - Ramirez-Campillo 2020 : au volley, moins de 2 000 sauts sur tout un programme font autant gagner en détente que davantage.
// Le nombre d'exercices et de séries au total n'est PAS fixé par une étude : c'est un repère pratique (8 exercices, 20 séries).
import { addDaysISO } from '../lib/dates';
import { doneEntries } from '../lib/quests';
import { arenaBand, arenaOf, arenaTier, arenasOf, fineGroupOf, isAbsArena, isLegArena, pushPullSide } from '../data/muscles';
import { isCable } from './equipment';
import { coachDaysBetween } from './settings';

export const MAX_PER_MUSCLE = 10;
export const MATCH_LEG_SETS = 6;
/** Place disponible dans une séance selon la durée voulue (0 = pas de durée : comme 75 min). */
export function sessionLimits(minutes) {
  const m = Number(minutes) || 75;
  return { maxEx: m <= 35 ? 5 : m <= 50 ? 6 : m <= 65 ? 7 : m < 85 ? 8 : 9, maxSets: m >= 100 ? 24 : m >= 85 ? 22 : 20 };
}
export const isJump = e => e.method === 'plyo' || /^ply_/.test(e.catalogId || '');
/** Séries qui comptent pour la fatigue : un saut ou un lancer (quelques répétitions, repos complet, loin de l'épuisement) compte pour moitié. */
export const totalSets = list => list.reduce((n, e) => n + (isJump(e) ? e.sets / 2 : e.sets), 0);

/** Côté d'un exercice du haut du corps pour l'équilibre : pectoraux et développés d'épaules / dos. Petits exercices (bras seuls,
 *  élévations, face pull, rotations) : aucun. */
export function sideOf(e, q) {
  const g = fineGroupOf(q || e);
  if (isJump(e)) return null;
  return g === 'Pectoraux' ? 'push' : g === 'Dos' ? 'pull' : g === 'Épaules' && e.compound && pushPullSide(g, e.name) === 'push' ? 'push' : null;
}
export function pushPull(list, questOf) {
  const n = { push: 0, pull: 0 };
  list.forEach(e => { const s = sideOf(e, questOf(e)); if (s) n[s] += e.sets; });
  return n;
}
/** Côté nettement en retard (plus de 2 fois moins de séries), ou null. */
/** Séries du muscle le plus chargé (sauts non comptés). */
export function busiest(list, questOf) {
  const n = {};
  list.filter(e => !isJump(e)).forEach(e => { const g = fineGroupOf(questOf(e)); n[g] = (n[g] || 0) + e.sets; });
  return Math.max(0, ...Object.values(n));
}
export const weakSide = ({ push, pull }) => (push && pull ? (pull > 2 * push ? 'push' : push > 2 * pull ? 'pull' : null) : null);

const region = (e, q) => (isLegArena(e.arena) ? 'legs' : isAbsArena(e.arena) ? 'abs' : sideOf(e, q) || 'other');
const fixedSets = e => !!(e.manualSets || e.repsFixed || e.zones || e.method === 'max_test' || (Array.isArray(e.plan) && e.plan.length));

/**
 * @param list exercices calculés (computeExerciseTarget), tout compris
 * @param ctx { state, iso, maxEx, maxSets, minutes, estimate(list) → min, focus, arm, jumps, locked (Set d'id), goalArenas, matchWeek }
 * → { exercises, dropped }
 */
export function chooseExercises(list, ctx) {
  const quests = Object.fromEntries((ctx.state.quests || []).map(q => [q.id, q]));
  const Q = e => quests[e.questId] || {};
  const has = (set, e) => !!(set && set.has(e.questId));
  const week = addDaysISO(ctx.iso, -6);
  const done = {}; // séries des 7 derniers jours par groupe (muscle secondaire : une demi-série)
  (ctx.state.quests || []).filter(q => q.type === 'strength').forEach(q => doneEntries(q).forEach(h => {
    if (h.date < week || h.date >= ctx.iso) return;
    const n = Array.isArray(h.setDetails) ? h.setDetails.length : Number(h.sets) || 0;
    arenasOf(q).forEach((a, i) => { done[a] = (done[a] || 0) + (i ? n / 2 : n); });
  }));
  const age = e => { const d = doneEntries(Q(e)).map(h => h.date).filter(x => x < ctx.iso).sort().pop(); return d ? Math.min(21, coachDaysBetween(d, ctx.iso)) : 14; };
  const jumpRank = e => [...(ctx.jumps || [])].indexOf(e.questId);

  /** Ce que l'exercice apporte à CETTE séance, compte tenu des autres. */
  const value = (e, all) => {
    if (has(ctx.locked, e) || e.method === 'max_test') return 1000;
    let v = has(ctx.focus, e) ? 500 : 0;
    const jr = jumpRank(e);
    if (jr >= 0) return v + (jr < 2 ? 230 - jr * 40 : 30);
    if (has(ctx.arm, e)) v += 200;
    const others = all.filter(x => x !== e && jumpRank(x) < 0);
    const mine = region(e, Q(e));
    if (mine !== 'abs' && mine !== 'other' && !others.some(x => region(x, Q(x)) === mine && (x.compound || !e.compound))) v += 180;
    const a = e.arena;
    const tier = arenaTier(a);
    if (!others.some(x => x.arena === a)) {
      const indirect = others.some(x => arenasOf(Q(x)).includes(a));
      v += (tier === 1 ? 60 : tier === 2 ? 25 : 10) * (indirect ? 0.5 : 1) + (done[a] ? 0 : tier === 1 ? 90 : 15);
    } else if (others.some(x => fineGroupOf(Q(x)) === fineGroupOf(Q(e)) && !!x.compound === !!e.compound)) v -= 25; // doublon
    if (e.compound) v += 30;
    if ((ctx.goalArenas || []).includes(a)) v += 60;
    const good = arenaBand(a).good || 8;
    v += Math.max(0, 1 - (done[a] || 0) / good) * 30 + age(e) * 3;
    return v;
  };

  let ex = list.map(e => ({ ...e, targetReps: e.targetReps.slice() }));
  const dropped = [];
  const weakest = (from = ex) => from.map((e, i) => ({ e, v: value(e, ex), i })).filter(x => x.v < 500).sort((x, y) => x.v - y.v || y.i - x.i)[0];
  const drop = x => { dropped.push(x.e); ex = ex.filter(e => e !== x.e); };
  // 5.7 : objectif de force : 3 séries lourdes gardées tant qu'il reste autre chose à alléger
  const floor = e => (e.heavy && has(ctx.focus, e) && !ctx.light && !(ctx.matchWeek && isLegArena(e.arena)) ? 3 : 2);
  const cutSet = e => { e.sets -= 1; e.targetReps.pop(); };
  /** Une série de moins : d'abord au-dessus de 3, puis sur ce qui compte le moins ; jamais sous 2. */
  const trim = from => {
    const can = from.filter(e => e.sets > floor(e) && !fixedSets(e));
    if (!can.length) return false;
    const big = can.filter(e => e.sets > 3);
    cutSet((big.length ? big : can).map(e => ({ e, v: value(e, ex) })).sort((x, y) => y.e.sets - x.e.sets || x.v - y.v)[0].e);
    return true;
  };

  // 1. nombre d'exercices
  while (ex.length > ctx.maxEx) { const w = weakest(); if (!w) break; drop(w); }
  // 2. séries : au total, par muscle, jambes la semaine d'un match ; puis la durée
  const over = () => {
    if (totalSets(ex) > ctx.maxSets) return ex;
    const per = {};
    ex.filter(e => jumpRank(e) < 0).forEach(e => { const g = fineGroupOf(Q(e)); (per[g] = per[g] || []).push(e); });
    const big = Object.values(per).find(l => totalSets(l) > MAX_PER_MUSCLE - (ctx.muscleLess || 0));
    if (big) return big;
    const legs = ex.filter(e => isLegArena(e.arena));
    if (ctx.matchWeek && totalSets(legs) > MATCH_LEG_SETS - (ctx.legsLess || 0)) return legs;
    return ctx.minutes && ctx.estimate(ex) > ctx.minutes + 8 ? ex : null;
  };
  let guard = 0;
  for (let from = over(); from && guard++ < 60; from = over()) {
    if (trim(from)) continue;
    const w = ex.length > 3 ? weakest(from) : null;
    if (!w) break;
    drop(w);
  }
  // 3. la place libérée profite aux exercices qui comptent le plus (jusqu'à 3 séries)
  guard = 0;
  while (!ctx.light && ctx.minutes && totalSets(ex) < ctx.maxSets && guard++ < 20) {
    const can = ex.filter(e => e.sets < 3 && !fixedSets(e) && !e.sportCut && jumpRank(e) < 0 && !has(ctx.throws, e) && !(ctx.matchWeek && isLegArena(e.arena)))
      .map(e => ({ e, v: value(e, ex) })).sort((x, y) => y.v - x.v)[0];
    if (!can) break;
    can.e.sets += 1; can.e.targetReps.push(can.e.targetReps[can.e.targetReps.length - 1]);
    if (ctx.estimate(ex) > ctx.minutes + 2) { cutSet(can.e); break; }
  }
  // 3 bis. tirage et poussée (5.3.1, Gabin : « s'il pense que c'est une bonne idée, qu'il le fasse ») : `boost` = { side, n } séries à
  // donner au côté en retard, reprises ailleurs si la séance est pleine (objectifs en dernier)
  const { side, n: more } = ctx.boost || { n: 0 };
  const sideIs = e => sideOf(e, Q(e));
  for (let k = 0; k < more; k++) {
    const up = ex.filter(e => sideIs(e) === side && e.sets < 4 && !fixedSets(e)).sort((x, y) => x.sets - y.sets || value(y, ex) - value(x, ex))[0];
    if (up) { up.sets += 1; up.targetReps.push(up.targetReps[up.targetReps.length - 1]); } else {
      // plus rien à augmenter : un exercice de ce côté, laissé de côté, prend la place d'un autre
      const back = dropped.find(e => sideIs(e) === side);
      const out = back && ex.map(e => ({ e, v: value(e, ex) })).filter(x => x.v < 500 && sideIs(x.e) !== side && !has(ctx.arm, x.e) && (x.e.arena === back.arena || ex.some(o => o !== x.e && o.arena === x.e.arena))).sort((x, y) => x.v - y.v)[0];
      if (back && (ex.length < ctx.maxEx || out)) {
        dropped.splice(dropped.indexOf(back), 1);
        if (ex.length >= ctx.maxEx) drop(out);
        ex.push(back);
      } else {
        // sinon, un peu moins de l'autre côté : une série, ou un exercice s'il en reste un autre
        const strong = ex.filter(e => sideIs(e) && sideIs(e) !== side && !fixedSets(e));
        const less = strong.filter(e => e.sets > 2 && !has(ctx.focus, e)).map(e => ({ e, v: value(e, ex) })).sort((x, y) => x.v - y.v)[0];
        if (less) { cutSet(less.e); continue; }
        const gone = strong.length > 1 && ex.length > 3 && strong.map(e => ({ e, v: value(e, ex) })).filter(x => x.v < 500 && !has(ctx.arm, x.e)).sort((x, y) => x.v - y.v)[0];
        if (!gone) break;
        drop(gone);
      }
    }
    for (let g = 0; g < 8 && (totalSets(ex) > ctx.maxSets || (ctx.minutes && ctx.estimate(ex) > ctx.minutes + 8)); g++) {
      const cut = ex.filter(e => e.sets > 2 && !fixedSets(e) && sideIs(e) !== side).map(e => ({ e, f: has(ctx.focus, e) ? 1 : 0, s: sideIs(e) ? 0 : 1, v: value(e, ex) })).sort((x, y) => x.f - y.f || x.s - y.s || x.v - y.v)[0];
      if (!cut) break;
      cutSet(cut.e);
    }
  }
  // 4. ordre : test de max, lancer et sauts (frais), objectif, gros exercices, geste du sport, isolation, abdos.
  // 5.9 (Gabin) : les exercices à la poulie se suivent ; le pull-over rapide (`fast`, à la place du lancer) n'est PAS un lancer :
  // c'est de l'isolation, à la fin du bloc poulie. Bloc juste après les tirages à la poulie s'il y en a, sinon après le reste.
  const cable = e => isCable(Q(e));
  const top = e => e.method === 'max_test' || (has(ctx.throws, e) && !e.fast) || jumpRank(e) >= 0 || has(ctx.focus, e);
  const block = ex.some(e => e.compound && cable(e) && !top(e)) ? 5 : 7;
  const small = e => (isAbsArena(e.arena) ? 0.4 : e.fast ? 0.3 : has(ctx.arm, e) ? 0.1 : 0.2);
  const rank = e => (e.method === 'max_test' ? 0 : has(ctx.throws, e) && !e.fast ? 1 : jumpRank(e) >= 0 ? 2 : has(ctx.focus, e) ? 3
    : e.compound ? (cable(e) ? 4.5 : 4) : cable(e) ? block + small(e) : isAbsArena(e.arena) ? 8 : 6 + small(e));
  ex = ex.map((e, i) => [e, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(x => (has(ctx.focus, x[0]) ? { ...x[0], focus: true } : x[0]));
  return { exercises: ex, dropped };
}
