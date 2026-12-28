// Dictée lue par le coach intelligent : sa réponse (séries par exercice) est convertie dans le même format que l'analyse locale
// (voice/parser.js), pour réutiliser l'aperçu et l'enregistrement de VoiceWorkoutAssistant.
import { calculateStrengthCalories } from '../lib/calories';
import { completeCardio } from '../lib/cardioComplete';
import { MAX_ROUNDS, finishCircuits, repsFromSeconds } from '../lib/circuit';
import { stripAccents } from '../lib/text';
import { assistText } from '../lib/assist';
import { cleanZones, zoneNote } from '../lib/unilateral';
import { EXERCISE_CATALOG } from '../data/catalog';
import { isTimedCatalog, isTimedQuest } from '../lib/quests';
import { METHODS, methodLabel } from '../coach/methods';

const n = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r1 = v => Math.round(v * 10) / 10;

/**
 * Circuits (4.70) : `circuit` = numéro du circuit (0 = aucun), `rounds` = tours où CET exercice a été fait, `sets` = UN tour ; l'appli multiplie.
 * `heard` = lecture locale du même texte : si le coach IA a oublié les tours, ceux entendus par l'appli sont repris.
 */
export function aiDictationItems(data, state, heard = []) {
  const items = Array.isArray(data && data.items) ? data.items : [];
  const userWeightKg = Number(state.userWeightKg) || 80;
  const out = [];
  const aiSaidCircuit = items.some(it => it && n(it.rounds) >= 2);
  items.forEach((it, idx) => {
    if (!it || typeof it !== 'object') return;
    const quest = (state.quests || []).find(q => q.id === it.questId) || null;
    const cat = quest ? EXERCISE_CATALOG.find(c => c.id === quest.catalogId) || null : EXERCISE_CATALOG.find(c => c.id === it.catalogId) || null;
    const ref = quest || cat;
    const name = ref ? ref.name : String(it.customName || '').trim().slice(0, 60);
    if (!name) return;
    const cardio = ref ? ref.type === 'cardio' : it.kind === 'cardio';
    const rpe = n(it.rpe) >= 1 && n(it.rpe) <= 10 ? Math.round(n(it.rpe)) : 0;
    const note = String(it.note || '').trim().slice(0, 140);
    const base = { id: `ai_${idx}_${Date.now()}`, questId: quest ? quest.id : null, catalogRef: quest ? undefined : cat || undefined, name, icon: (ref && ref.icon) || (cardio ? '🏃' : '🏋️'), rpe, aiNote: note, fromAi: true };

    const same = h => h.circuit && ((quest && h.questId === quest.id) || (ref && h.catalogRef && h.catalogRef.id === (quest ? quest.catalogId : ref.id)) || stripAccents(h.name) === stripAccents(name));
    const local = aiSaidCircuit ? null : (heard || []).find(same);
    const rounds = Math.min(MAX_ROUNDS, Math.max(1, Math.round(n(it.rounds)) || (local ? local.circuit.rounds : 1)));
    const cid = n(it.circuit) > 0 ? `c${Math.round(n(it.circuit))}` : local ? local.circuit.id : null;
    const min = Math.round(n(it.circuitMinutes)) || (local && local.circuit.min) || 0;
    const circuit = cid && rounds >= 2 ? { id: cid, rounds, ...(min ? { min } : {}) } : null;

    if (cardio) {
      const unit = (ref && ref.unit) || (n(it.distanceKm) > 0 ? 'km' : 'min');
      if (unit === 'km' && !n(it.distanceKm) && !n(it.durationMin)) return;
      const { summary, calories, ...figures } = completeCardio({ mode: (ref && ref.cardioMode) || 'run', unit, rpe, userWeightKg, said: { ...it, distanceKm: n(it.distanceKm) * rounds, durationMin: n(it.durationMin) * rounds, elevationM: n(it.elevationM) * rounds } });
      out.push({
        ...base, category: (ref && ref.category) || 'Course & Cardio', type: 'cardio', unit,
        ...figures, ...(circuit ? { circuit } : {}), calories, summary,
      });
      return;
    }

    // les séries d'échauffement ne sont jamais enregistrées ; les autres gardent leur type (série lourde, dégressive, mini-série…)
    const once = (Array.isArray(it.sets) ? it.sets : []).filter(s => s && s.kind !== 'warmup' && (n(s.reps) > 0 || n(s.seconds) > 0)).slice(0, MAX_ROUNDS);
    if (!once.length) return;
    const sets = once.length === 1 && rounds > 1 ? Array.from({ length: rounds }, () => once[0]) : once;
    const timed = quest ? isTimedQuest(quest) : cat ? isTimedCatalog(cat) : sets.every(s => n(s.seconds) > 0 && !n(s.reps));
    const anyKg = sets.some(s => n(s.kg) > 0);
    const unit = (ref && ref.unit) || (anyKg ? 'kg' : 'reps');
    const setDetails = sets.map(s => Math.round(timed ? n(s.seconds) || n(s.reps) : n(s.reps) || repsFromSeconds(n(s.seconds))));
    const fromSec = !timed && sets.every(s => !n(s.reps)) ? n(sets[0].seconds) : 0; // « 30 secondes de pompes » : répétitions estimées
    const loads = sets.map(s => r1(n(s.kg)));
    // exercice au poids du corps : des kilos dits = du lest (aide négative, lib/assist.js)
    const assists = sets.map(s => (unit === 'reps' && n(s.kg) > 0 ? -r1(n(s.kg)) : r1(Math.max(0, n(s.assistKg)))));
    const weightKg = unit === 'kg' ? (anyKg ? Math.max(...loads) : n(quest && quest.currentValue)) : Math.max(...setDetails);
    const assistanceKg = unit === 'reps' ? Math.min(...assists) : 0;
    const differs = arr => arr.some(v => v !== arr[0]);
    const kinds = sets.map(s => (['top', 'backoff', 'drop', 'mini', 'amrap', 'cluster'].includes(s.kind) ? s.kind : 'work'));
    const setZones = cleanZones(ref || { name, type: 'strength' }, sets.map(s => s.zone), sets.length); // 4.72 : planche, machines à obliques
    const method = METHODS[it.method] && it.method !== 'straight' ? it.method : null;
    out.push({
      ...base, category: (ref && ref.category) || 'Pectoraux', type: 'strength', unit, timed,
      weightKg, assistanceKg, setDetails,
      setLoads: unit === 'kg' && anyKg && differs(loads) ? loads : undefined,
      setAssists: unit === 'reps' && differs(assists) ? assists : undefined,
      setKinds: kinds.some(k => k !== 'work') ? kinds : undefined,
      method: method || undefined,
      setZones: setZones || undefined,
      ...(circuit ? { circuit } : {}),
      calories: calculateStrengthCalories({ unit, timed, weightKg: unit === 'kg' ? weightKg : 0, assistanceKg, setDetails, rpe: rpe || 7, userWeightKg }),
      summary: `${unit === 'kg' ? (differs(loads) && anyKg ? `${loads.join('/')} kg • ` : `${weightKg} kg • `) : ''}[${setDetails.join(' - ')} ${timed ? 's' : 'reps'}]${setZones ? ` • ${zoneNote(setZones, setDetails)}` : ''}${fromSec ? ` (estimé pour ${fromSec} s)` : ''}${unit === 'reps' && !timed && assistanceKg ? ` (${assistText(assistanceKg)})` : ''}${rpe ? ` • ressenti ${rpe}/10` : ''}${method ? ` • ${methodLabel(method)}` : ''}`,
    });
  });
  return finishCircuits(out, userWeightKg);
}
