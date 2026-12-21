// 4.61 (Gabin : « le coach doit pouvoir voir au long terme s'il veut proposer des choses intéressantes au niveau de la
// progression ; je pensais que tu le faisais déjà ») : vue LONG TERME, fonctions pures.
//  - exerciseTrend : par exercice, une valeur par semaine sur 12 semaines (force estimée en kg, ou durée tenue), la tendance
//    (régression sur les séances des 8 dernières semaines), l'évolution sur 4 et 12 semaines, le blocage ;
//  - goalPlan : pour chaque objectif (principal et en plus), où on en est, le rythme actuel, la date estimée, le rythme
//    nécessaire pour la date voulue, des étapes toutes les 4 semaines ;
//  - weeksAhead : les 8 prochaines semaines (profil de travail, semaine allégée, séances prévues) ;
//  - longTermText : le tout en quelques lignes pour le coach IA.
// Force estimée = meilleure série de la séance, charge × (1 + reps/30) (Epley 1985), reps plafonnées à 12 ; au poids du
// corps : charge réellement soulevée (poids du corps × part soulevée − aide + lest). C'est un repère de tendance, pas un max.
import { coachDaysBetween, coachKind, coachRealEntries, coachSetsOf, getCoachSettings } from './settings';
import { coachPlateau } from './advice';
import { coachIsDeloadWeek, coachCycleInfo } from './cycle';
import { coachProfileAt, activeProfile } from './profiles';
import { allGoals, goalLoad } from './goals';
import { goalProgress } from './goal';
import { PROFILES } from './profiles';
import { addDaysISO, getWeekStart } from '../lib/dates';
import { isTimedQuest } from '../lib/quests';
import { entryAssists, entryLoads } from '../lib/setLoads';
import { bodyweightFactor } from '../lib/maxima';

export const WEEKS_BACK = 12;
const TREND_WEEKS = 8;
const r1 = x => Math.round(x * 10) / 10;

const bodyweightAt = (state, date) => {
  const list = (state.weightHistory || []).filter(w => w.date && Number(w.weightKg) > 0).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!list.length) return Number(state.userWeightKg) || 80;
  const before = list.filter(w => w.date <= date);
  return Number((before.length ? before[before.length - 1] : list[0]).weightKg);
};

/** Valeur d'une séance : force estimée (kg) de la meilleure série, ou durée tenue (s) ; et reps sans aide (poids du corps). */
export function sessionValue(q, e, state) {
  const kind = coachKind(q);
  const sets = coachSetsOf(e, Number(q.goalSets) || 3, Number(q.goalReps) || 8).map(Number);
  if (isTimedQuest(q)) return { value: Math.max(0, ...sets), unit: 's' };
  const loads = entryLoads({ ...e, setDetails: sets });
  const assists = entryAssists({ ...e, setDetails: sets });
  const bw = kind === 'load' ? 0 : bodyweightAt(state, e.date) * bodyweightFactor(q.name);
  let best = 0;
  let freeReps = 0;
  sets.forEach((reps, i) => {
    if (!(reps >= 1)) return;
    const w = kind === 'load' ? Number(loads[i]) || 0 : bw - (Number(assists[i]) || 0);
    if (w > 0) best = Math.max(best, w * (1 + Math.min(12, reps) / 30));
    if (kind !== 'load' && (Number(assists[i]) || 0) === 0) freeReps = Math.max(freeReps, reps);
  });
  return { value: best, unit: 'kg', freeReps, bw };
}

const slopePerWeek = pts => {
  if (pts.length < 3) return null;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  const den = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  if (!den || coachDaysBetween(pts[0].d, pts[n - 1].d) < 10) return null;
  return (pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / den) * 7;
};

/** Tendance d'un exercice de musculation sur 12 semaines. null s'il n'a aucune séance. */
export function exerciseTrend(q, state, today) {
  if (!q || q.type !== 'strength') return null;
  const es = coachRealEntries(q);
  if (!es.length) return null;
  const ws0 = getWeekStart(today);
  const weeks = Array.from({ length: WEEKS_BACK }, (_, i) => addDaysISO(ws0, -7 * (WEEKS_BACK - 1 - i)));
  const vals = es.map(e => ({ e, ...sessionValue(q, e, state) })).filter(v => v.value > 0);
  if (!vals.length) return null;
  const unit = vals[0].unit;
  const weekly = weeks.map(w => {
    const inW = vals.filter(v => getWeekStart(v.e.date) === w);
    return inW.length ? r1(Math.max(...inW.map(v => v.value))) : null;
  });
  const since = addDaysISO(today, -7 * TREND_WEEKS);
  const recent = vals.filter(v => v.e.date >= since);
  const t0 = recent.length ? recent[0].e.date : today;
  const slope = slopePerWeek(recent.map(v => ({ x: coachDaysBetween(t0, v.e.date), y: v.value, d: v.e.date })));
  const last = vals[vals.length - 1];
  const best = Math.max(...vals.map(v => v.value));
  const valueAt = d => { const b = vals.filter(v => v.e.date <= d); return b.length ? Math.max(...b.slice(-3).map(v => v.value)) : null; };
  const now = Math.max(...vals.slice(-3).map(v => v.value));
  const ch = d => { const v = valueAt(d); return v ? r1(((now - v) / v) * 100) : null; };
  const pctWeek = slope !== null && now > 0 ? (slope / now) * 100 : null;
  const plateau = coachPlateau(q);
  const status = pctWeek === null ? 'unknown' : plateau && pctWeek < 0.5 ? 'stall' : pctWeek <= -1 ? 'down' : pctWeek >= 0.4 ? 'up' : 'stall';
  // reps sans aide (exercices au poids du corps) : meilleure série, et reps possibles d'après la force estimée
  const bw = last.bw || 0;
  const freeBest = Math.max(0, ...vals.map(v => v.freeReps || 0));
  const repsFrom = E => (bw > 0 && E > bw ? Math.min(30, Math.floor(30 * (E / bw - 1))) : 0);
  return {
    questId: q.id, name: q.name, unit, weeks, weekly, slope: slope === null ? null : r1(slope), pctWeek: pctWeek === null ? null : r1(pctWeek),
    change4: ch(addDaysISO(today, -28)), change12: ch(addDaysISO(today, -84)), now: r1(now), best: r1(best),
    sessions12: vals.filter(v => v.e.date >= weeks[0]).length, lastDate: last.e.date, plateau, status,
    ...(coachKind(q) !== 'load' && unit === 'kg' ? { bodyweight: r1(bw), freeBest, freeRepsNow: repsFrom(now), freeRepsSlope: slope && bw ? r1((30 * slope) / bw) : null } : {}),
  };
}

const weeksBetween = (a, b) => Math.max(0, coachDaysBetween(a, b) / 7);

/** Plan d'un objectif : où on en est, rythme, date estimée, rythme nécessaire pour la date voulue, étapes. */
export function goalPlan(state, goal, today) {
  if (!goal || !goal.kind) return null;
  const q = goal.questId ? (state.quests || []).find(x => x.id === goal.questId) : null;
  const prog = goalProgress(state, goal, today) || {};
  const target = Number(goal.target) || 0;
  let current = prog.current === undefined ? null : prog.current;
  let rate = null; // par semaine, dans l'unité de l'objectif
  let unit = prog.unit || '';
  let estimated = false; // valeur actuelle estimée (pas encore mesurée)
  const tr = q ? exerciseTrend(q, state, today) : null;
  if (goal.kind === 'strength' && tr) { rate = tr.slope; unit = 'kg'; }
  if (goal.kind === 'reps' && tr) {
    unit = 'reps';
    const load = goalLoad(goal);
    if (load && q && q.unit === 'kg') {
      // 4.65 : reps à une charge donnée : rythme d'après la force estimée (Epley inversé : reps = 30 × (max / charge − 1))
      rate = tr.slope === null ? null : Math.round(((30 * tr.slope) / load) * 10) / 10;
      if (current === null || current === undefined) { current = Number.isFinite(prog.estimate) ? prog.estimate : null; estimated = current !== null; }
    } else if (tr.freeRepsSlope !== undefined) {
      // poids du corps : reps sans aide visées ; rythme d'après la force estimée (marche aussi avec des séances à l'élastique)
      rate = tr.freeRepsSlope;
      if (current === null || current === undefined) { current = tr.freeRepsNow || null; estimated = current !== null; }
    } else rate = null;
  }
  if (goal.kind === 'weight') {
    const hist = (state.weightHistory || []).filter(w => w.date && w.date <= today && w.date >= addDaysISO(today, -42)).sort((a, b) => a.date.localeCompare(b.date));
    if (hist.length >= 2) {
      const t0 = hist[0].date;
      const s = slopePerWeek(hist.map(w => ({ x: coachDaysBetween(t0, w.date), y: Number(w.weightKg) || 0, d: w.date })));
      rate = s === null ? null : Math.round(s * 100) / 100;
    }
    unit = 'kg';
  }
  const out = { goal, label: goal.text || '', current, estimated, target, unit, rate, trend: tr, deadline: goal.deadline || null };
  if (!target || current === null || current === undefined) return { ...out, status: tr ? tr.status : 'unknown' };
  const toGo = goal.kind === 'weight' ? current - target : target - current;
  const dir = goal.kind === 'weight' ? (target < current ? -1 : 1) : 1;
  if ((goal.kind === 'weight' && Math.abs(current - target) < 0.3) || (goal.kind !== 'weight' && toGo <= 0)) return { ...out, status: 'reached', milestones: [] };
  const eff = rate === null ? null : goal.kind === 'weight' ? rate * dir : rate; // progrès dans le bon sens, par semaine
  const need = Math.abs(goal.kind === 'weight' ? current - target : toGo);
  const etaWeeks = eff && eff > 0 ? Math.min(104, need / eff) : null;
  const eta = etaWeeks !== null ? addDaysISO(today, Math.ceil(etaWeeks * 7)) : null;
  const left = goal.deadline ? weeksBetween(today, goal.deadline) : null;
  const required = left ? need / left : null;
  let status = eff === null ? 'unknown' : eff <= 0 ? 'stall' : 'up';
  if (required !== null && eff !== null) status = eff >= required * 0.9 ? 'on_track' : 'behind';
  // étapes toutes les 4 semaines : au rythme nécessaire (date voulue) sinon au rythme actuel
  const step = required || (eff && eff > 0 ? eff : null);
  const milestones = step ? [4, 8, 12].map(w => {
    const v = goal.kind === 'weight' ? current + dir * Math.min(need, step * w) : Math.min(target, current + step * w);
    return { date: addDaysISO(today, w * 7), value: unit === 'reps' ? Math.round(v) : r1(v) };
  }).filter((m, i, a) => i === 0 || m.value !== a[i - 1].value) : [];
  return { ...out, status, etaWeeks: etaWeeks === null ? null : r1(etaWeeks), eta, weeksLeft: left === null ? null : r1(left), required: required === null ? null : Math.round(required * 100) / 100, milestones };
}

/** Les n prochaines semaines : profil de travail, semaine allégée, numéro dans le cycle. */
export function weeksAhead(state, today, n = 8) {
  const coach = getCoachSettings(state);
  const ws0 = getWeekStart(today);
  return Array.from({ length: n }, (_, i) => {
    const ws = addDaysISO(ws0, 7 * i);
    const p = coachProfileAt(coach, ws);
    const prof = p.id || activeProfile(state, ws).id || null;
    const cyc = coachCycleInfo(coach, ws);
    return { weekStart: ws, profile: prof, profileLabel: prof && PROFILES[prof] ? PROFILES[prof].label : 'automatique', deload: coachIsDeloadWeek(coach, ws), cycle: cyc ? `${cyc.n}/${cyc.len}` : null };
  });
}

const fmtV = (v, unit) => (v === null || v === undefined ? '—' : `${String(v).replace('.', ',')}${unit === 's' ? ' s' : unit === 'reps' ? ' reps' : ' kg'}`);

/** Résumé long terme pour le coach IA (quelques lignes). */
export function longTermText(state, today) {
  const lines = [];
  const qs = (state.quests || []).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode');
  const trends = qs.map(q => exerciseTrend(q, state, today)).filter(t => t && t.sessions12 > 0);
  if (trends.length) {
    lines.push(`Progression sur 12 semaines (une valeur par semaine, de la plus ancienne à cette semaine ; force estimée en kg = meilleure série × (1 + reps/30), ou durée en s ; « - » = pas de séance) :`);
    trends.forEach(t => {
      const st = { up: 'progresse', stall: 'STAGNE', down: 'RECULE', unknown: 'pas assez de séances récentes' }[t.status];
      lines.push(`  · ${t.questId} | ${t.name} : ${t.weekly.map(v => (v === null ? '-' : String(v))).join(' ')} | tendance ${t.slope === null ? '?' : `${t.slope > 0 ? '+' : ''}${t.slope} ${t.unit}/sem`} (${st}) | ${t.change4 !== null ? `4 sem ${t.change4 > 0 ? '+' : ''}${t.change4} %` : ''}${t.change12 !== null ? `, 12 sem ${t.change12 > 0 ? '+' : ''}${t.change12} %` : ''} | ${t.sessions12} séances${t.freeBest !== undefined ? ` | sans aide : record ${t.freeBest} reps, ≈ ${t.freeRepsNow} possibles` : ''}`);
    });
  }
  const goals = allGoals(getCoachSettings(state));
  if (goals.length) {
    lines.push('Projection des objectifs (au rythme des 8 dernières semaines) :');
    goals.forEach(g => {
      const p = goalPlan(state, g, today);
      if (!p) return;
      const st = { reached: 'ATTEINT', on_track: 'dans les temps', behind: 'EN RETARD sur la date voulue', up: 'progresse', stall: 'NE PROGRESSE PAS', unknown: 'rythme inconnu (pas assez de données)' }[p.status] || p.status;
      lines.push(`  · ${p.label} : actuel ${fmtV(p.current, p.unit)}${p.target ? `, visé ${fmtV(p.target, p.unit)}` : ''}${p.rate !== null && p.rate !== undefined ? `, rythme ${p.rate > 0 ? '+' : ''}${p.rate} ${p.unit}/sem` : ''}${p.eta ? `, arrivée estimée ${p.eta}` : ''}${p.deadline ? `, date voulue ${p.deadline} (rythme nécessaire ${p.required} ${p.unit}/sem)` : ''} → ${st}${p.milestones && p.milestones.length ? ` ; étapes : ${p.milestones.map(m => `${m.date} ${fmtV(m.value, p.unit)}`).join(', ')}` : ''}.`);
    });
  }
  const wa = weeksAhead(state, today, 8);
  lines.push(`8 prochaines semaines (lundi : profil${wa.some(w => w.cycle) ? ', semaine du cycle' : ''}, allégée) : ${wa.map(w => `${w.weekStart} ${w.profileLabel}${w.cycle ? ` ${w.cycle}` : ''}${w.deload ? ' ALLÉGÉE' : ''}`).join(' ; ')}.`);
  lines.push('Sers-toi de cette vue pour proposer une progression sur plusieurs semaines : semaine allégée (settings deloadWeeks) après plusieurs semaines lourdes ou en cas de stagnation générale, cycles de profils (settings cycle), changement de forme de séries / reps / exercice pour un exercice qui STAGNE, test de max quand la tendance le justifie, et dis honnêtement si un objectif est en retard (avec ce qu’il faudrait changer).');
  return lines.join('\n');
}
