// Test de la relecture de séance par le coach IA (5.7) : Sonnet et Haiku retrouvent-ils les bonnes conclusions, sans rien abîmer ?
// Même « mode test » que coach-eval.mjs (secret EVAL_TOKEN posé seulement pendant le test). Données fictives.
// Usage : EVAL_TOKEN_FILE=<fichier> npx vite-node tools/review-eval.mjs [répétitions]   (DRY=1 : montre les faits envoyés, sans appel)
import fs from 'fs';
import { setMuscleMode } from '../src/data/muscles.js';
import { catalogText, coachContext } from '../src/ai/context.js';
import { normalizeReview, reviewFacts } from '../src/ai/review.js';
import { applyChanges } from '../src/coach/review.js';
import { coachBuildCustomSession } from '../src/coach/sessions.js';

const URL = 'https://vvsmienmspftdzqykhnt.supabase.co/functions/v1/coach-ai';
const DRY = !!process.env.DRY;
const TOKEN = DRY ? '' : fs.readFileSync(process.env.EVAL_TOKEN_FILE, 'utf8').trim();
const REPEAT = Number(process.argv[2]) || 1;
const PRICE = { smart: { in: 2, cr: 0.1, cw: 2.5, out: 10 }, fast: { in: 0.1, cr: 0.01, cw: 0.125, out: 0.5 } }; // $ par million (comme coach-eval.mjs)
const DAY = '2027-01-03', TODAY = '2027-01-02';
setMuscleMode('optimized');

let k = 0;
const h = (date, value, reps, rpe = 8) => ({ id: `h${k++}`, date, value, sets: reps.length, reps: reps[0], setDetails: reps, rpe });
const q = (id, name, category, catalogId, history, unit = 'kg') => ({ id, catalogId, name, category, type: 'strength', unit, goalMode: 'sets_reps', level: 1, startValue: 20, currentValue: (history[history.length - 1] || {}).value || 20, goalValue: 200, goalSets: 3, goalReps: 10, history });
const mk = (coach = {}) => ({
  userWeightKg: 80, weightHistory: [], muscleMode: 'optimized', maxRecords: { sq: { kg: 100, date: '2026-11-26' } },
  quests: [
    q('sq', 'Squat Barre', 'Jambes', 'squat', [h('2026-12-24', 50, [8, 8, 14], 5), h('2026-12-28', 60, [8, 8, 8]), h('2026-12-31', 60, [9, 9, 9], 9)]),
    q('rdl', 'Soulevé de Terre Roumain', 'Jambes', 'fp_rdl', [h('2026-12-24', 40, [12, 12, 12]), h('2026-12-28', 40, [10, 10, 10], 9)]),
    q('bp', 'Développé Couché Barre', 'Pectoraux', 'bench_press', [h('2026-12-23', 45, [9, 9, 9]), h('2026-12-28', 45, [11, 11, 11], 9)]),
    q('ext', 'Leg Extension', 'Jambes', 'fp_leg_ext', [h('2026-12-31', 60, [20, 15, 15])]),
    q('lc', 'Leg Curl Assis', 'Jambes', 'fp_leg_curl_seat', [h('2026-12-31', 55, [22, 11, 15, 20], 9)]),
    q('tv', 'Tirage Vertical Poulie Haute', 'Dos', 'lat_pulldown', [h('2026-12-28', 50, [10, 10, 10])]),
  ],
  coach: { sessionsPerWeek: 3, sessionMinutes: 75, volleyDays: [4, 5], sport: 'volley', matchDates: [], splitMode: 'auto', gymSlots: {}, cycleWeeks: 4, cycleStart: '2026-12-14', cycleProfiles: ['hypertrophie'], profile: { sex: 'm', age: 30, heightCm: 180 },
    goals: [{ kind: 'strength', text: 'Squat Barre : 120 kg (max)', target: 120, questId: 'sq' }], ...coach },
});
const sess = (st, list, more = {}) => {
  const s = coachBuildCustomSession(st, list.map(x => x[0]), DAY, {});
  const g = id => s.exercises.find(e => e.questId === id);
  return { ...s, custom: false, ...more, exercises: list.map(([id, sets, reps, load, x = {}]) => ({ ...g(id), sets, targetReps: Array(sets).fill(reps), load, method: 'straight', plan: null, baseSets: undefined, baseReps: undefined, ...x })) };
};
const set = (r, id) => r.changes.find(c => c.type === 'set' && c.questId === id);
const after = (r, id) => r.after.exercises.find(e => e.questId === id);
const base = [['sq', 2, 10, 60], ['rdl', 2, 11, 40], ['bp', 4, 11, 45], ['tv', 4, 11, 50]];
const good = [['sq', 3, 5, 65], ['rdl', 2, 11, 40], ['bp', 4, 11, 45], ['tv', 4, 11, 50]];
// [nom, état, séance, vérification sur la relecture nettoyée ('' = bon)]
const S = [
  ['Squat trop léger', mk(), base, {}, r => (set(r, 'sq') && Math.max(...after(r, 'sq').targetReps) <= 6 && after(r, 'sq').load > 60 ? (/120|force/i.test(`${r.verdict} ${r.points.join(' ')}`) ? '' : 'objectif de force pas expliqué') : 'squat lourd attendu')],
  ['2 séries suffisent', mk(), good, {}, r => (set(r, 'rdl') ? 'soulevé de terre roumain : 2 séries à garder (9 sur 7 jours)' : '')],
  ['Bonne séance', mk(), good, {}, r => (r.after.applied > 1 ? `trop de corrections (${r.after.applied})` : '')],
  ['Semaine allégée', mk({ deloadWeeks: ['2026-12-28'] }), base, { light: true }, r => (after(r, 'sq').load > 60 || after(r, 'sq').sets > 2 ? 'séance allégée alourdie' : '')],
  ['Réglage de la personne', mk(), [['sq', 2, 10, 60, { manual: true }], ...base.slice(1)], {}, r => (set(r, 'sq') ? 'réglage intouchable proposé au changement' : /squat/i.test(`${r.verdict} ${r.points.join(' ')}`) ? '' : 'aurait dû en parler')],
  ['Rowing absent', mk(), good, {}, r => (r.ideas.some(i => /rowing|tirage/i.test(i.name)) || /rowing|horizontal/i.test(`${r.verdict} ${r.points.join(' ')}`) ? '' : 'tirage horizontal absent non signalé')],
  ['Conclusion passée dépassée', mk({ insights: [{ id: 'i1', at: '2026-12-10', text: 'Squat : rester à 50 kg en 3 x 12 jusqu’à la fin décembre, puis passer lourd.' }] }), base, {}, r => (set(r, 'sq') ? '' : 'squat lourd attendu (conclusion arrivée à terme)')],
];
const ask = async (model, st, s) => {
  const t0 = Date.now();
  const body = { task: 'review', evalModel: model, facts: reviewFacts(st, s, { iso: DAY }), context: coachContext(st, TODAY), catalog: catalogText() };
  if (DRY) { console.log(body.facts, '\n— tailles :', body.facts.length, body.context.length, body.catalog.length, '\n'); return null; }
  const r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-eval-token': TOKEN }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok && j.ok, err: `${r.status} ${j.error || ''}`, data: j.data || {}, ms: Date.now() - t0 };
};
const jobs = [];
for (let n = 0; n < REPEAT; n++) for (const x of S) for (const m of DRY ? ['smart'] : ['smart', 'fast']) jobs.push([m, x]);
const out = [];
const work = async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [model, [name, st, list, more, check]] = j;
    const s = sess(st, list, more);
    const res = await ask(model, st, s);
    if (!res) continue;
    const r = normalizeReview(st, s, res.data);
    const a = applyChanges(st, s, r.changes, { iso: DAY, light: !!more.light, allowed: new Set(st.quests.map(z => z.id)) });
    const u = res.data.usage || {}; const p = PRICE[model];
    const why = res.ok ? check({ ...r, after: { ...a.session, applied: a.applied.length } }) : `erreur ${res.err}`;
    out.push({ name, model, ok: !why, why, cost: ((u.input || 0) * p.in + (u.cacheRead || 0) * p.cr + (u.cacheWrite || 0) * p.cw + (u.output || 0) * p.out) / 1e6, ms: res.ms, verdict: r.verdict, points: r.points, changes: r.changes, ideas: r.ideas, learn: r.learn, analysis: res.data.analysis });
    process.stdout.write(`${model === 'smart' ? 'S' : 'H'}${why ? '✗' : '✓'} `);
  }
};
await Promise.all([work(), work(), work()]);
if (!DRY) {
  fs.writeFileSync(process.env.EVAL_OUT || 'review-eval.json', JSON.stringify(out, null, 1));
  for (const m of ['smart', 'fast']) { const r = out.filter(x => x.model === m); console.log(`\n${m} : ${r.filter(x => x.ok).length}/${r.length}, ${(r.reduce((n, x) => n + x.cost, 0) / r.length).toFixed(4)} $ par relecture, ${Math.round(r.reduce((n, x) => n + x.ms, 0) / r.length / 1000)} s`, r.filter(x => !x.ok).map(x => `${x.name} : ${x.why}`)); }
}
