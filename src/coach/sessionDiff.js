// 4.62 (amélioration n° 2 proposée à Gabin : « voir le résultat avant d'appliquer, et vérifier après ») : la prochaine
// séance TELLE QUE LA PERSONNE LA VOIT (séance personnalisée comprise), sa comparaison avant / après un changement, et la
// vérification qu'une demande au coach IA a vraiment changé ce qu'elle devait changer. Fonctions pures.
import { coachOverview } from './advice';
import { coachBuildCustomSession } from './sessions';
import { planDuo } from './duo';
import { coachPlanWeek } from './planning';
import { dayStylesOf, exStylesOf } from './contraction';
import { planShort } from './methods';
import { coachFmt } from './labels';
import { getCoachSettings } from './settings';
import { assistText } from '../lib/assist';
import { formatDayFr, getWeekStart } from '../lib/dates';

/** La prochaine séance comme dans « Prochaine séance » (CoachPanel). null s'il n'y en a pas. */
export function nextSessionOf(state, today) {
  const coach = getCoachSettings(state);
  const plan = coach.plan && Array.isArray(coach.plan.questIds) && coach.plan.date >= today ? coach.plan : null;
  if (plan) {
    const w = coachPlanWeek(state, getWeekStart(plan.date), today);
    return coachBuildCustomSession(state, plan.questIds, plan.date, {
      dayStyle: dayStylesOf(coach, plan.date), exStyles: exStylesOf(coach, plan.date), deload: w.deload, matchWeek: w.matchInWeek,
      sets: plan.sets, repeats: plan.repeats, base: plan.base, duo: planDuo(coach, plan), targets: plan.targets,
    });
  }
  const ov = coachOverview(state, today);
  return ov && ov.session && ov.hasExercises ? ov.session : null;
}

/** Une ligne courte par exercice : « 4 × 8 à 50 kg », « 9-9-8-9 · aide 15 kg », « Repos-pause … ». */
export function exerciseLine(e) {
  const unit = e.timed ? ' s' : e.kind === 'load' ? '' : ' reps';
  const reps = Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps || [];
  const uniform = reps.every(r => r === reps[0]);
  const shape = e.plan && planShort(e) ? planShort(e) : uniform ? `${reps.length} × ${reps[0]}${unit}` : `${reps.join('-')}${unit}`;
  const load = e.kind === 'load' && Number(e.load) > 0 && !e.plan ? ` à ${coachFmt(e.load)} kg` : e.kind === 'assisted' && Number(e.assist) ? ` · ${assistText(e.assist)}` : '';
  return `${shape}${load}`;
}

/** Vue simple d'une séance (pour comparer) : date et lignes par exercice. */
export function sessionView(s) {
  if (!s) return null;
  return { date: s.date || null, min: Number(s.estMin) || 0, items: (s.exercises || []).map(e => ({ id: e.questId, catalogId: e.catalogId || null, name: e.name, line: exerciseLine(e) })) };
}

/** Différences entre deux vues de séance : [{ kind: 'date'|'added'|'removed'|'changed'|'order', text }]. */
export function diffSessions(a, b) {
  const out = [];
  if (!a && !b) return out;
  if (!a) return [{ kind: 'added', text: 'Une séance est ajoutée.' }];
  if (!b) return [{ kind: 'removed', text: 'Plus de prochaine séance.' }];
  if (a.date !== b.date) out.push({ kind: 'date', text: `Date : ${a.date || '?'} → ${b.date || '?'}` });
  const A = Object.fromEntries(a.items.map(x => [x.id, x]));
  const B = Object.fromEntries(b.items.map(x => [x.id, x]));
  b.items.forEach(x => { if (!A[x.id]) out.push({ kind: 'added', id: x.id, text: `+ ${x.name} : ${x.line}` }); });
  a.items.forEach(x => { if (!B[x.id]) out.push({ kind: 'removed', id: x.id, text: `− ${x.name}` }); });
  b.items.forEach(x => { if (A[x.id] && A[x.id].line !== x.line) out.push({ kind: 'changed', id: x.id, text: `${x.name} : ${A[x.id].line} → ${x.line}` }); });
  const ka = a.items.map(x => x.id).filter(id => B[id]).join(',');
  const kb = b.items.map(x => x.id).filter(id => A[id]).join(',');
  if (ka !== kb) out.push({ kind: 'order', text: 'Ordre des exercices changé.' });
  return out;
}

/** 4.88 : les mêmes différences, rangées pour les images : { min: [avant, après], date: [avant, après] | null, order, rows }. */
export function compareSessions(a, b) {
  const A = a ? a.items : [];
  const B = b ? b.items : [];
  const was = Object.fromEntries(A.map(x => [x.id, x]));
  const now = new Set(B.map(x => x.id));
  const rows = [
    ...B.map(x => ({ id: x.id, catalogId: x.catalogId, name: x.name, before: was[x.id] ? was[x.id].line : null, after: x.line, kind: !was[x.id] ? 'added' : was[x.id].line === x.line ? 'same' : 'changed' })),
    ...A.filter(x => !now.has(x.id)).map(x => ({ id: x.id, catalogId: x.catalogId, name: x.name, before: x.line, after: null, kind: 'removed' })),
  ];
  const da = a ? a.date : null;
  const db = b ? b.date : null;
  return { min: [a ? a.min : 0, b ? b.min : 0], date: da !== db ? [da, db] : null, order: diffSessions(a, b).some(d => d.kind === 'order'), rows };
}

const repsOf = e => (Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps || []);
const STYLE_METHOD = { normal: 'straight', iso: 'iso_pause', iso_hold: 'iso_hold', ecc: 'eccentric', expl: 'explosive', max: 'max_test' };

/**
 * Vérifie, après application, que chaque demande se voit vraiment dans la prochaine séance (ou dans les réglages).
 * Renvoie [{ ok: true|false, text }] ; seulement les actions qui touchent la séance sont contrôlées.
 */
export function verifyActions(beforeState, afterState, actions, today) {
  const out = [];
  let after;
  try { after = nextSessionOf(afterState, today); } catch (e) { after = null; }
  const find = id => (after && after.exercises || []).find(e => e.questId === id);
  const name = id => ((afterState.quests || []).find(q => q.id === id) || {}).name || id;
  (actions || []).forEach(a => {
    const x = a.args || {};
    if (a.type === 'adjust') {
      const e = find(x.questId);
      if (!e) { out.push({ ok: null, text: `${name(x.questId)} n’est pas dans ta prochaine séance : le réglage servira quand il y sera.` }); return; }
      const bad = [];
      if (Array.isArray(x.reps) && repsOf(e).join('-') !== x.reps.join('-')) bad.push(`reps demandées ${x.reps.join('-')}, séance ${repsOf(e).join('-')}`);
      if (!x.reps && x.sets && (Number(e.baseSets) || e.sets) !== x.sets) bad.push(`${x.sets} séries demandées, séance ${Number(e.baseSets) || e.sets}`);
      if (x.load !== undefined && e.kind === 'load' && Math.abs((Number(e.load) || 0) - x.load) > 0.01 && !e.plan) bad.push(`charge demandée ${coachFmt(x.load)} kg, séance ${coachFmt(e.load)} kg`);
      if (x.assist !== undefined && e.kind === 'assisted' && Math.abs((Number(e.assist) || 0) - x.assist) > 0.01 && !e.plan) bad.push(`aide demandée ${coachFmt(x.assist)} kg, séance ${coachFmt(e.assist)} kg`);
      out.push(bad.length ? { ok: false, text: `${name(x.questId)} : ${bad.join(' ; ')}.` } : { ok: true, text: `${name(x.questId)} : ${exerciseLine(e)}.` });
    } else if (a.type === 'skip') {
      const still = after && after.exercises && after.exercises.length && (x.dates || []).includes(after.date);
      out.push(still ? { ok: false, text: `La séance de ${formatDayFr(after.date)} est toujours prévue.` }
        : { ok: true, text: `Séance annulée : ${(x.dates || []).map(formatDayFr).join(', ')}.${after && after.date ? ` Prochaine séance : ${formatDayFr(after.date)}.` : ''}` });
    } else if (a.type === 'session') {
      const ids = (after && after.exercises || []).map(e => e.baseId || e.questId);
      const missing = (x.exercises || []).map(e => e.questId).filter(id => !ids.includes(id));
      out.push(missing.length ? { ok: false, text: `Absent de la séance : ${missing.map(name).join(', ')}.` } : { ok: true, text: `Séance de ${formatDayFr(x.date)} : ${(x.exercises || []).length} exercice${(x.exercises || []).length > 1 ? 's' : ''}${(x.repeats || []).length ? ` + ${x.repeats.length} passage(s) en plus` : ''}.` });
    } else if (a.type === 'day_style' && x.exercises && after && after.date && (x.dates || []).includes(after.date)) {
      Object.entries(x.exercises).forEach(([id, st]) => {
        if (!st || st === 'auto') return;
        const e = find(id);
        const want = STYLE_METHOD[st];
        if (!e) out.push({ ok: false, text: `${name(id)} n’apparaît pas dans la séance du ${after.date}.` });
        else if (want && e.method !== want && !(st === 'normal' && !e.plan)) out.push({ ok: false, text: `${name(id)} : façon demandée « ${st} », la séance montre « ${e.method || 'séries classiques'} ».` });
        else out.push({ ok: true, text: `${name(id)} : ${exerciseLine(e)}.` });
      });
    }
  });
  return out;
}
