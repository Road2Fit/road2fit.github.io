// 4.75 : durée RÉELLE d'une séance guidée, d'après l'heure de chaque série validée (g.times = [{ q, j, t }]).
import { isUnilateral } from '../lib/unilateral';
import { planPartSec, sessionMinutes, setWorkSec } from './methods';

const TOO_FAST = 8;            // s : deux séries cochées à la suite (rattrapage) : pas une vraie mesure
const isTest = it => it.method === 'max_test'; // échauffement et repos à part : ne sert pas à apprendre
const kindOf = it => ({ plyo: /^ply_/.test(String(it.catalogId || '')), timed: !!it.timed, uni: isUnilateral(it) });
const planOf = it => (Array.isArray(it.plan) && it.plan.length ? it.plan : null);
const workOf = (it, d, j) => { const p = planOf(it); const reps = Number((d.reps || [])[j]) || 0; return p && p[j] ? planPartSec({ ...p[j], reps }, kindOf(it)) : setWorkSec(reps, kindOf(it)); };
const restOf = (it, j) => { if (it.superset && it.superset.first) return 15; const p = planOf(it); return Number(p && p[j] ? p[j].rest : it.restSec) || 0; };
const r2 = v => Math.round(v * 100) / 100;

/**
 * @returns {null | { id, date, min, est, set?, change?, start? }} min = durée réelle (jusqu'à la dernière série, sans les longues
 * interruptions), est = ce que l'appli estimait pour les MÊMES séries (une séance écourtée ne fausse donc rien).
 * null si les heures ne veulent rien dire (séries cochées après coup, moins de 4 séries).
 */
export function measureSession(g, date) {
  if (!g || !g.startedAt || !Array.isArray(g.times)) return null;
  const items = new Map((g.items || []).map(it => [it.questId, it]));
  const last = new Map(); // une série refaite après un retour en arrière : la dernière heure compte
  g.times.forEach(e => { if (e && Number(e.t) >= g.startedAt) last.set(`${e.q}|${e.j}`, e); });
  const ev = [...last.values()].filter(e => { const d = (g.data || {})[e.q]; return !d || (d.done || [])[e.j]; }).sort((a, b) => a.t - b.t);
  if (ev.length < 4) return null;
  let paused = 0; let fast = 0;
  let real = 0; let model = 0; let nSet = 0;
  const changes = []; let first = null;
  ev.forEach((e, i) => {
    const it = items.get(e.q); const d = (g.data || {})[e.q];
    const from = i ? ev[i - 1] : { t: g.startedAt };
    const gap = (e.t - from.t) / 1000;
    const work = it && d ? workOf(it, d, e.j) : 45;
    const prev = i ? items.get(from.q) : null;
    const pair = prev && it && prev.superset && prev.superset.partner === it.questId;
    const same = i > 0 && (from.q === e.q || pair);
    const expect = !i ? 360 + work : same && prev ? restOf(prev, from.j) + work : 60 + work;
    // téléphone oublié, longue discussion : au-delà de 10 min de plus que prévu (et du triple), le surplus n'est pas de l'entraînement
    const cap = Math.max(expect * 3, expect + 600);
    if (gap > cap) { paused += gap - expect; return; }
    if (i && gap < TOO_FAST) { fast += 1; return; }
    if (!it || !d || isTest(it) || (prev && isTest(prev))) return;
    if (!i) first = { gap, work };
    else if (same) { real += gap; model += expect; nSet += 1; }
    else changes.push({ gap, work });
  });
  if (fast > (ev.length - 1) * 0.3) return null;
  const set = nSet >= 3 && model > 0 ? real / model : null;
  const k = set || 1;
  const change = changes.length ? Math.max(0, changes.reduce((s, c) => s + c.gap - k * c.work, 0) / changes.length / 60) : null;
  const start = first ? Math.max(0, (first.gap - k * first.work) / 60 - (change === null ? 1 : change)) : null;
  const did = [...items.values()].map(it => {
    const d = (g.data || {})[it.questId] || {};
    const idx = (d.done || []).map((x, j) => (x ? j : -1)).filter(j => j >= 0);
    if (!idx.length) return null;
    const reps = idx.map(j => Number((d.reps || [])[j]) || 0); const p = planOf(it);
    return { ...it, sets: idx.length, targetReps: reps, plan: p ? idx.map((j, n) => ({ ...(p[j] || p[p.length - 1]), reps: reps[n] })) : null };
  }).filter(Boolean);
  return {
    id: `t_${g.startedAt}`, date,
    min: Math.max(1, Math.round(((ev[ev.length - 1].t - g.startedAt) / 1000 - paused) / 60)),
    est: did.some(isTest) ? null : sessionMinutes(did),
    ...(set !== null ? { set: r2(set) } : {}), ...(change !== null ? { change: r2(change) } : {}), ...(start !== null ? { start: r2(start) } : {}),
  };
}
