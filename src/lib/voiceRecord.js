// 4.64 : enregistrement d'une séance racontée (dictée au micro OU racontée au coach IA) : UNE seule règle pour les deux.
// items = format de voice/parser.js et ai/dictation.js. Fonction pure : renvoie le nouvel état et le résumé.
import { PROFILES, profileOpts } from '../coach/profiles';
import { coachIsCompound } from '../coach/settings';
import { isTimedCatalog } from './quests';
import { stripAccents } from './text';
import { computeXp } from './xp';
import { getTodayISODate } from './dates';

export function newQuestFromItem(item, prev, history, id) {
  // profil du moment (sauf cardio et exercices chronométrés)
  const profileId = profileOpts(prev, getTodayISODate()).profile;
  const voiceProfile = profileId && item.type === 'strength' && !item.timed && !(item.catalogRef && isTimedCatalog(item.catalogRef)) ? PROFILES[profileId] : null;
  return {
    id: id || `q_voice_${Date.now()}_${Math.random()}`,
    catalogId: item.catalogRef?.id || 'custom',
    name: item.name,
    category: item.category,
    type: item.type,
    unit: item.unit,
    timed: item.timed ? true : undefined,
    goalMode: 'sets_reps',
    cardioMode: item.type === 'cardio' ? (item.catalogRef?.cardioMode || 'run') : undefined,
    durationMin: item.type === 'cardio' ? item.durationMin : undefined,
    elevationM: item.type === 'cardio' ? item.elevationM || 0 : undefined,
    level: 1,
    icon: item.icon,
    ...(item.catalogRef && item.catalogRef.muscle ? { muscle: item.catalogRef.muscle, ...(item.catalogRef.muscle2 ? { muscle2: item.catalogRef.muscle2 } : {}) } : {}),
    startValue: item.type === 'cardio' ? (item.unit === 'min' ? item.durationMin : item.distanceKm) : item.weightKg,
    currentValue: item.type === 'cardio' ? (item.unit === 'min' ? item.durationMin : item.distanceKm) : item.weightKg,
    // la charge de départ est celle que tu viens de dicter ; séries et répétitions visées suivent ton profil du moment
    goalValue: item.unit === 'kg'
      ? Math.max(item.catalogRef?.defaultGoal || 0, Math.round(item.weightKg * 1.2), item.weightKg + 5)
      : item.catalogRef?.defaultGoal || 10,
    goalSets: voiceProfile ? (coachIsCompound(item.name) ? voiceProfile.sets : voiceProfile.setsAccessory) : item.catalogRef?.defaultGoalSets || item.setDetails?.length || 3,
    goalReps: voiceProfile ? voiceProfile.hi : item.catalogRef?.defaultGoalReps || item.setDetails?.[0] || 8,
    setDetails: item.setDetails || [8, 8, 8],
    startAssistanceKg: item.assistanceKg || 0,
    currentAssistanceKg: item.assistanceKg || 0,
    goalAssistanceKg: 0,
    history,
  };
}

const sameItem = (q, item) => q.id === item.questId || stripAccents(q.name) === stripAccents(item.name) || (item.catalogRef && q.catalogId === item.catalogRef.id);

/**
 * Enregistre les exercices racontés à la date `entryDate`.
 * Chaque item peut porter `entryId` (identifiant de l'entrée d'historique) et `newQuestId` (si l'exercice est créé) :
 * le coach IA les fixe à l'avance pour pouvoir annuler.
 * Renvoie { state, xp, kcal, created: [noms], award }.
 */
export function recordSpokenSession(prev, items, entryDate, { source = 'Dictée' } = {}) {
  let quests = [...(prev.quests || [])];
  let xp = 0;
  let kcal = 0;
  const created = [];
  const now = Date.now();
  const stamp = now.toString(36);
  (items || []).forEach((item, pos) => {
    kcal += Number(item.calories) || 0;
    xp += 80 + Math.round((Number(item.calories) || 0) * 0.15);
    const id = item.entryId || `h_voice_${Date.now()}_${Math.random()}`;
    const entry = item.type === 'cardio'
      ? {
        id, date: entryDate, value: item.unit === 'min' ? item.durationMin : item.distanceKm, durationMin: item.durationMin, elevationM: item.elevationM || 0,
        ...(Number(item.distanceKm) > 0 ? { distanceKm: item.distanceKm } : {}), ...(item.estimated ? { estimated: true } : {}),
        rpe: item.rpe || 7, rpeSet: !!item.rpe, calories: item.calories, goalBeaten: false,
        note: `${source} : ${item.summary}${item.aiNote ? ` • ${item.aiNote}` : ''}`,
      }
      : {
        id, date: entryDate, value: item.weightKg, sets: item.setDetails.length, reps: Math.max(...item.setDetails), setDetails: item.setDetails,
        assistanceKg: item.assistanceKg,
        ...(item.setLoads ? { setLoads: item.setLoads } : {}),
        ...(item.setAssists ? { setAssists: item.setAssists } : {}),
        ...(item.setKinds ? { setKinds: item.setKinds } : {}),
        ...(item.setZones ? { setZones: item.setZones } : {}),
        ...(item.method ? { method: item.method } : {}),
        rpe: item.rpe || 7, rpeSet: !!item.rpe, calories: item.calories, goalBeaten: false,
        note: `${source} : ${item.summary}${item.aiNote ? ` • ${item.aiNote}` : ''}`,
      };
    entry.at = now + pos; // ordre raconté = ordre de réalisation (lib/entryOrder.js)
    // exercices faits ensemble : même identifiant de circuit (Journal), propre à cette séance
    if (item.circuit) entry.circuit = { ...item.circuit, id: `${item.circuit.id}_${stamp}`, pos };
    const k = quests.findIndex(q => sameItem(q, item));
    if (k !== -1) {
      const q = quests[k];
      // en circuit, on travaille plus léger et loin du maximum : la charge et les séries habituelles ne changent pas
      quests[k] = item.circuit && item.type === 'strength' ? { ...q, history: [...(q.history || []), entry] } : {
        ...q,
        currentValue: item.type === 'cardio' ? Math.max(Number(q.currentValue) || 0, item.unit === 'min' ? item.durationMin : item.distanceKm) : item.weightKg,
        currentAssistanceKg: item.unit === 'reps' ? item.assistanceKg : 0,
        setDetails: item.type === 'strength' ? item.setDetails : q.setDetails,
        history: [...(q.history || []), entry],
      };
    } else {
      created.push(item.name);
      quests = [newQuestFromItem(item, prev, [entry], item.newQuestId), ...quests];
    }
  });
  const award = computeXp(prev, xp, getTodayISODate(), 'session');
  return { state: { ...prev, ...award.patch, quests }, xp, kcal, created, award };
}
