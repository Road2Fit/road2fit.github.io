// Simulation de profils pour les tests (6 semaines vécues avec le coach, chaque séance proposée est faite). Jamais importé par l'appli.
import { EXERCISE_CATALOG } from '../data/catalog';
import { addDaysISO } from '../lib/dates';
import { coachOverview } from './advice';
import { startArm } from './goalSetup';
import { coachRateSession } from './rating';
import { setMuscleMode } from '../data/muscles';

export const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const CORE = ['squat', 'bench_press', 'barbell_row', 'lat_pulldown', 'overhead_press', 'deadlift', 'fp_rdl', 'fp_leg_press', 'fp_leg_curl_lying', 'pullups', 'fp_seated_row', 'dips', 'barbell_curl', 'fp_plank', 'incline_dumbbell', 'fp_lateral_db', 'fp_hip_thrust_bar', 'fp_calf_standing', 'fp_face_pull', 'fp_hammer_curl', 'fp_triceps_pushdown', 'crunches_floor'];
export const START = '2026-11-02';
const mk = (c, when) => {
  const kg = c.unit === 'kg';
  const v = kg ? c.start || 30 : 8;
  return { id: `q_${c.id}`, catalogId: c.id, name: c.name, category: c.category, type: 'strength', unit: c.unit, goalMode: 'sets_reps', level: 1, startValue: v, currentValue: v, goalValue: kg ? v * 2 : 15, goalSets: 3, goalReps: 8, setDetails: [8, 8, 8], history: when ? [entry(when, kg ? v : 8, [8, 8, 8])] : [] };
};
const entry = (date, value, reps) => ({ id: `${date}-${Math.round(value)}-${reps.length}`, date, value, sets: reps.length, reps: Math.max(...reps), setDetails: reps, rpe: 8 });
const byId = id => EXERCISE_CATALOG.find(c => c.id === id);

/** Profil tiré au hasard (toujours le même pour un numéro donné). */
export function makeProfile(n) {
  const r = rng(n * 7919 + 13);
  const pick = a => a[Math.floor(r() * a.length)];
  const plain = EXERCISE_CATALOG.filter(c => (c.type || 'strength') === 'strength' && !/^ply_/.test(c.id) && (c.unit === 'kg' || c.unit === 'reps'));
  const ids = new Set(CORE.filter(id => byId(id) && r() < 0.75));
  ['squat', 'bench_press', 'barbell_row'].forEach(id => ids.add(id));
  const extra = Math.floor(r() * 14);
  for (let i = 0; i < extra; i++) ids.add(pick(plain).id);
  const jumps = r() < 0.45;
  if (jumps) ['ply_approach_jump', 'ply_block_jump', 'ply_pogo', 'ply_box_jump'].forEach(id => byId(id) && ids.add(id));
  const quests = [...ids].map(byId).filter(Boolean).map(c => mk(c, r() < 0.85 ? addDaysISO(START, -2 - Math.floor(r() * 12)) : null));
  const per = pick([2, 3, 3, 3, 4, 5, 6]);
  const days = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] }[per];
  const minutes = pick([30, 45, 60, 60, 75, 75, 90, 120]);
  const slots = Object.fromEntries(days.map(d => [d, { start: '18:00', end: pick(['19:30', '20:00', '20:30']) }]));
  let coach = { sessionsPerWeek: per, sessionMinutes: minutes, volleyDays: r() < 0.5 && per < 4 ? [2, 4].filter(d => !days.includes(d)) : [], sport: 'volley', matchDates: r() < 0.3 ? ['2026-11-14', '2026-11-28'] : [], splitMode: pick(['auto', 'auto', 'auto', 'ppl', 'upperlower', 'trio']), gymSlots: slots, cycleWeeks: pick([0, 0, 4]), cycleStart: START, methodStyle: pick(['evidence', 'evidence', 'variety', 'classic']), workProfile: pick(['auto', 'auto', 'puissance', 'hypertrophie', 'endurance']) };
  if (coach.splitMode === 'trio') coach.sessionsPerWeek = 3;
  const goals = [];
  if (r() < 0.5) goals.push({ kind: 'strength', questId: 'q_squat', target: 140, text: 'Squat' });
  if (r() < 0.35 && ids.has('pullups')) goals.push({ kind: 'reps', questId: 'q_pullups', target: 15, text: 'Tractions' });
  const mode = pick(['simple', 'optimized', 'pro']);
  if (r() < 0.2) goals.push({ kind: 'muscle', arena: 'Pectoraux', text: 'Pecs' });
  coach.mainGoal = goals[0] || null; coach.goals = goals.slice(1);
  // choix de la personne certains jours : thème, façon de travailler
  if (r() < 0.3) coach.dayTypes = { '2026-11-09': pick(['UPPER', 'LEGS', 'PUSH', 'PULL', 'FB']), '2026-11-18': pick(['UPPER', 'PUSH', 'FB']) };
  if (r() < 0.3) coach.dayStyles = { '2026-11-11': pick(['plyo', 'iso', 'max', 'ecc', 'normal']), '2026-11-23': pick(['max', 'expl', 'iso_hold']) };
  if (r() < 0.2) coach.readiness = { date: pick(['2026-11-09', '2026-11-16', '2026-11-20']), level: 'low' };
  if (jumps) coach.plyo = { perWeek: pick([1, 2]) };
  let state = { quests, userWeightKg: 80, weightHistory: [], muscleMode: mode, coach };
  if (r() < 0.35) state = startArm(state, 'volley', START);
  return state;
}

/** Vit `weeks` semaines : chaque séance proposée est notée, puis faite telle quelle. → [{ iso, session, rating, state }] */
export function live(state, weeks = 4) {
  setMuscleMode(state.muscleMode);
  const out = [];
  let st = state;
  for (let d = 0; d < weeks * 7; d++) {
    const iso = addDaysISO(START, d);
    const ov = coachOverview(st, iso);
    if (!ov.session || ov.first.iso !== iso || !ov.session.exercises.length) continue;
    out.push({ iso, session: ov.session, rating: coachRateSession(st, ov.session, iso), state: st });
    const done = Object.fromEntries(ov.session.exercises.map(e => [e.questId, e]));
    st = { ...st, quests: st.quests.map(q => (done[q.id] ? { ...q, history: [...q.history, entry(iso, q.unit === 'kg' ? done[q.id].load || q.currentValue : Math.max(...done[q.id].targetReps), done[q.id].targetReps.slice())] } : q)) };
  }
  return out;
}
