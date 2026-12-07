// 4.63 (amélioration n° 1 validée par Gabin : « le coach pendant la séance guidée ») : le coach IA agit sur la séance EN
// COURS (g = état de la séance guidée, useGuidedSession). Fonctions pures, testées dans liveSession.test.js.
//  - liveContext : la séance en cours en texte pour le coach IA ;
//  - normalizeLive : vérifie une action « en direct » (live_load, live_sets, live_remove, live_swap, live_add) ;
//  - applyLive : applique live_load / live_sets / live_remove à g (live_swap et live_add passent par le hook, qui crée
//    l'exercice et sa cible).
import { assistText } from '../lib/assist';
import { coachFmt } from './labels';
import { EXERCISE_CATALOG } from '../data/catalog';

export const LIVE_TYPES = ['live_load', 'live_sets', 'live_remove', 'live_swap', 'live_add'];
const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const inRange = (v, lo, hi) => { const n = num(v); return n === null || n < lo || n > hi ? null : n; };
const loadsOf = d => (Array.isArray(d.loads) && d.loads.length === d.reps.length ? d.loads : d.reps.map(() => Number(d.load) || 0));
const assistsOf = d => (Array.isArray(d.assists) && d.assists.length === d.reps.length ? d.assists : d.reps.map(() => Number(d.assist) || 0));
const unitOf = it => (it.timed ? ' s' : ' reps');

/** La séance en cours, en texte (identifiants des exercices, séries faites, séries restantes). */
export function liveContext(g, nowMs = Date.now()) {
  if (!g || !Array.isArray(g.items)) return '';
  const min = g.startedAt ? Math.round((nowMs - g.startedAt) / 60000) : null;
  const lines = [`SÉANCE EN COURS (séance guidée ouverte${min !== null ? `, commencée il y a ${min} min` : ''}) : utilise les actions live_* pour la changer MAINTENANT.`];
  g.items.forEach((it, i) => {
    const d = g.data[it.questId] || { reps: [], done: [] };
    const L = loadsOf(d), A = assistsOf(d);
    const set = k => `${d.reps[k]}${unitOf(it)}${it.kind === 'load' && Number(L[k]) > 0 ? ` × ${coachFmt(L[k])} kg` : it.kind === 'assisted' && Number(A[k]) ? ` (${assistText(A[k])})` : ''}`;
    const done = d.reps.map((_, k) => k).filter(k => d.done[k]);
    const left = d.reps.map((_, k) => k).filter(k => !d.done[k]);
    lines.push(`  ${i === g.idx ? '▶ ' : ''}${it.questId} | ${it.name} | ${done.length ? `faites : ${done.map(set).join(', ')}` : 'pas commencé'} | ${left.length ? `restantes : ${left.map(set).join(', ')}` : 'terminé'}`);
  });
  if (g.rest && g.rest.endAt > nowMs) lines.push(`  En repos : encore ${Math.ceil((g.rest.endAt - nowMs) / 1000)} s.`);
  return lines.join('\n');
}

const itemOf = (g, id) => (g && Array.isArray(g.items) ? g.items.find(x => x.questId === id) : null);

/** Vérifie une action « en direct ». null si invalide. */
export function normalizeLive(a, g, state) {
  if (!a || !LIVE_TYPES.includes(a.type)) return null;
  let x = a.args;
  if (typeof x === 'string') { try { x = JSON.parse(x); } catch { return null; } }
  if (!x || typeof x !== 'object') return null;
  const it = itemOf(g, x.questId);
  let args = null;
  if (a.type === 'live_load' && it) {
    if (it.kind === 'load') { const l = inRange(x.load, 0, 600); if (l !== null) args = { questId: it.questId, load: Math.round(l * 4) / 4 }; }
    else if (it.kind === 'assisted' || x.assist !== undefined) { const v = inRange(x.assist, -150, 80); if (v !== null) args = { questId: it.questId, assist: Math.round(v * 2) / 2 }; }
  }
  if (a.type === 'live_sets' && it) {
    const o = { questId: it.questId };
    const s = inRange(x.sets, 0, 10); if (s !== null) o.sets = Math.round(s); // séries RESTANTES
    const r = inRange(x.reps, 1, it.timed ? 600 : 100); if (r !== null) o.reps = Math.round(r);
    if (o.sets !== undefined || o.reps !== undefined) args = o;
  }
  if (a.type === 'live_remove' && it) args = { questId: it.questId };
  if (a.type === 'live_swap' && it) {
    const q = (state.quests || []).find(z => z.id === x.toQuestId && z.type === 'strength');
    const c = !q && x.catalogId ? EXERCISE_CATALOG.find(z => z.id === x.catalogId && z.type !== 'cardio') : null;
    if ((q && !itemOf(g, q.id)) || c) args = { questId: it.questId, ...(q ? { toQuestId: q.id, name: q.name } : { catalogId: c.id, name: c.name }) };
  }
  if (a.type === 'live_add') {
    const q = (state.quests || []).find(z => z.id === x.questId && z.type === 'strength');
    const c = !q && x.catalogId ? EXERCISE_CATALOG.find(z => z.id === x.catalogId && z.type !== 'cardio') : null;
    if ((q && !itemOf(g, q.id)) || c) {
      args = { ...(q ? { questId: q.id, name: q.name } : { catalogId: c.id, name: c.name }) };
      const s = inRange(x.sets, 1, 8); if (s !== null) args.sets = Math.round(s);
      const r = inRange(x.reps, 1, 100); if (r !== null) args.reps = Math.round(r);
    }
  }
  if (!args) return null;
  const label = String(a.label || '').replace(/\s+/g, ' ').trim().slice(0, 160) || liveLabel(a.type, args, g);
  return { type: a.type, label, args };
}

export function liveLabel(type, x, g) {
  const it = itemOf(g, x.questId);
  const n = (it && it.name) || x.name || '';
  if (type === 'live_load') return x.load !== undefined ? `${n} : séries restantes à ${coachFmt(x.load)} kg` : `${n} : séries restantes ${x.assist < 0 ? `lestées de ${coachFmt(-x.assist)} kg` : x.assist > 0 ? `avec ${coachFmt(x.assist)} kg d’aide` : 'sans aide'}`;
  if (type === 'live_sets') return `${n} : ${x.sets !== undefined ? `${x.sets} série${x.sets > 1 ? 's' : ''} restante${x.sets > 1 ? 's' : ''}` : 'séries restantes'}${x.reps !== undefined ? ` de ${x.reps}${it && it.timed ? ' s' : ' reps'}` : ''}`;
  if (type === 'live_remove') return `Retirer ${n} de la séance`;
  if (type === 'live_swap') return `Remplacer ${n} par ${x.name}`;
  if (type === 'live_add') return `Ajouter ${x.name}${x.sets ? ` (${x.sets} × ${x.reps || '…'})` : ''}`;
  return type;
}

/** Applique live_load / live_sets / live_remove à la séance en cours (séries faites jamais touchées). */
export function applyLive(g, a) {
  if (!g || !a) return g;
  const x = a.args || {};
  const d0 = g.data[x.questId];
  if (!d0) return g;
  const d = { ...d0, reps: d0.reps.slice(), done: d0.done.slice(), loads: loadsOf(d0).slice(), assists: assistsOf(d0).slice(), ...(Array.isArray(d0.kinds) ? { kinds: d0.kinds.slice() } : {}) };
  if (a.type === 'live_load') {
    d.reps.forEach((_, k) => { if (d.done[k]) return; if (x.load !== undefined) d.loads[k] = x.load; if (x.assist !== undefined) d.assists[k] = x.assist; });
    if (x.load !== undefined) d.load = x.load;
    if (x.assist !== undefined) d.assist = x.assist;
  }
  if (a.type === 'live_sets') {
    const doneIdx = d.reps.map((_, k) => k).filter(k => d.done[k]);
    const leftIdx = d.reps.map((_, k) => k).filter(k => !d.done[k]);
    const n = x.sets !== undefined ? x.sets : leftIdx.length;
    const tpl = leftIdx.length ? leftIdx[0] : d.reps.length - 1;
    const keep = [...doneIdx, ...leftIdx.slice(0, n)];
    while (keep.length < doneIdx.length + n) keep.push(tpl);
    const pick = arr => keep.map(k => arr[k]);
    const reps = pick(d.reps).map((r, i) => (i >= doneIdx.length && x.reps !== undefined ? x.reps : r));
    const next = { ...d, reps, done: keep.map((k, i) => i < doneIdx.length), loads: pick(d.loads), assists: pick(d.assists), ...(Array.isArray(d.kinds) ? { kinds: keep.map((k, i) => (i < doneIdx.length ? d.kinds[k] : d.kinds[k] || 'work')) } : {}) };
    // les séries faites restent en premier (ordre d'origine)
    return { ...g, data: { ...g.data, [x.questId]: next } };
  }
  if (a.type === 'live_remove') {
    const anyDone = d.done.some(Boolean);
    if (anyDone) {
      // déjà commencé : on garde les séries faites (enregistrées), les autres disparaissent
      const k = d.done.map((v, i) => (v ? i : -1)).filter(i => i >= 0);
      const pick = arr => k.map(i => arr[i]);
      return { ...g, data: { ...g.data, [x.questId]: { ...d, reps: pick(d.reps), done: pick(d.done), loads: pick(d.loads), assists: pick(d.assists), ...(Array.isArray(d.kinds) ? { kinds: pick(d.kinds) } : {}) } } };
    }
    const items = g.items.filter(it => it.questId !== x.questId);
    const data = { ...g.data };
    delete data[x.questId];
    if (!items.length) return { ...g, items, data, phase: 'summary', rest: null };
    const cur = g.items[g.idx] && g.items[g.idx].questId;
    let idx = items.findIndex(it => it.questId === cur);
    if (idx < 0) idx = Math.min(g.idx, items.length - 1);
    return { ...g, items, data, idx };
  }
  return { ...g, data: { ...g.data, [x.questId]: d } };
}
