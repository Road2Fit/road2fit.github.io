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
import { coachDaysBetween } from './settings';

export const MAX_PER_MUSCLE = 10;
export const MATCH_LEG_SETS = 6;
/** Place disponible dans une séance selon la durée voulue (0 = pas de durée : comme 75 min). */
export function sessionLimits(minutes) {
  const m = Number(minutes) || 75;
  return { maxEx: m <= 35 ? 5 : m <= 50 ? 6 : m <= 65 ? 7 : 8, maxSets: m >= 100 ? 24 : 20 };
}
export const isJump = e => e.method === 'plyo' || /^ply_/.test(e.catalogId || '');
/** Séries qui comptent pour la fatigue : un saut ou un lancer (quelques répétitions, repos complet, loin de l'épuisement) compte pour moitié. */
export const totalSets = list => list.reduce((n, e) => n + (isJump(e) ? e.sets / 2 : e.sets), 0);

const region = (e, q) => (isLegArena(e.arena) ? 'legs' : isAbsArena(e.arena) ? 'abs' : pushPullSide(e.arena, (q && q.name) || e.name) || 'other');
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
  const cutSet = e => { e.sets -= 1; e.targetReps.pop(); };
  /** Une série de moins : d'abord au-dessus de 3, puis sur ce qui compte le moins ; jamais sous 2. */
  const trim = from => {
    const can = from.filter(e => e.sets > 2 && !fixedSets(e));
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
    const big = Object.values(per).find(l => totalSets(l) > MAX_PER_MUSCLE);
    if (big) return big;
    const legs = ex.filter(e => isLegArena(e.arena));
    if (ctx.matchWeek && totalSets(legs) > MATCH_LEG_SETS) return legs;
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
  // 4. ordre : test de max, lancer et sauts (frais), objectif, gros exercices, geste du sport, isolation, abdos
  const rank = e => (e.method === 'max_test' ? 0 : has(ctx.throws, e) ? 1 : jumpRank(e) >= 0 ? 2 : has(ctx.focus, e) ? 3 : e.compound ? 4 : isAbsArena(e.arena) ? 7 : has(ctx.arm, e) ? 5 : 6);
  ex = ex.map((e, i) => [e, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(x => (has(ctx.focus, x[0]) ? { ...x[0], focus: true } : x[0]));
  return { exercises: ex, dropped };
}
