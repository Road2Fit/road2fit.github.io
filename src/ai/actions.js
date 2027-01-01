// Changements proposés par le coach intelligent : vérifiés un par un (rien d'inconnu ni d'absurde ne passe), puis appliqués à l'état
// seulement quand la personne appuie sur « Appliquer ». Fonctions pures, testées dans actions.test.js.
import { coachRealEntries, getCoachSettings, skipDays } from '../coach/settings';
import { THEME_IDS, setDayType } from '../coach/dayTheme';
import { EX_STYLE_IDS, STYLE_IDS, missingPlyo, perfSport, setDayStyle, setExStyle, styleInfo } from '../coach/contraction';
import { coachPlanWeek } from '../coach/planning';
import { getWeekStart } from '../lib/dates';
import { nextSessionOf } from '../coach/sessionDiff';
import { EXERCISE_CATALOG } from '../data/catalog';
import { SPORTS, sportInfo } from '../data/sports';
import { GOAL_GUIDES } from '../data/methodSources';
import { setupGoal, startGesture } from '../coach/goalSetup';
import { makeQuestFromCatalog } from '../lib/questFactory';
import { METHODS, methodFits } from '../coach/methods';
import { MAX_REPEATS, REPEAT_STYLES, keepSession } from '../coach/sessions';
import { GOAL_KINDS } from '../coach/goal';
import { MAX_EXTRA_GOALS, extraGoals, sameGoal } from '../coach/goals';
import { COACH_ARENAS } from '../coach/settings';
import { fromAiDay } from './context';
import { applyExercise, applySettings, exerciseLabel, normalizeExercise, normalizeSettings, settingsLabel } from './settingsActions';
import { aiDictationItems } from './dictation';
import { recordSpokenSession } from '../lib/voiceRecord';
import { addDaysISO, formatDayFr } from '../lib/dates';
import { CARDIO_GOALS, CARDIO_KINDS, getCardioSettings, vdotFrom } from '../coach/cardio';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MINUTES = [0, 45, 60, 75, 90];
const WORK = ['auto', 'puissance', 'hypertrophie', 'endurance'];
const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const inRange = (v, a, b) => (num(v) !== null && num(v) >= a && num(v) <= b ? num(v) : null);
const dayList = v => (Array.isArray(v) ? [...new Set(v.map(Number).filter(d => Number.isInteger(d) && d >= 1 && d <= 7).map(fromAiDay))].sort((a, b) => a - b) : null);
const dateList = (v, today) => (Array.isArray(v) ? [...new Set(v.map(String).filter(d => ISO.test(d) && d >= today))].sort() : []);
const strengthQuest = (state, id) => (state.quests || []).find(q => q.id === id && q.type === 'strength');
const nearest = (list, v) => list.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best), list[0]);

// entrée de séance du coach IA : exercice suivi (questId) ou exercice du catalogue (catalogId : celui suivi s'il existe,
// sinon un nouveau à l'identifiant fixe q_coach_<catalogId>, créé à l'application)
function sessionEntry(e, state) {
  if (!e || typeof e !== 'object') return null;
  if (strengthQuest(state, e.questId)) return e;
  const c = EXERCISE_CATALOG.find(x => x.id === e.catalogId && x.type === 'strength');
  if (!c) return null;
  const have = (state.quests || []).find(q => q.catalogId === c.id && q.type === 'strength');
  return have ? { ...e, questId: have.id, catalogId: undefined } : { ...e, questId: `q_coach_${c.id}`, catalogId: c.id };
}

function parseArgs(a) {
  if (a && typeof a.args === 'object' && a.args) return a.args;
  try { const o = JSON.parse(String((a && a.args) || '{}')); return o && typeof o === 'object' ? o : {}; } catch { return null; }
}

/** Vérifie et nettoie une action ; null si elle est invalide ou inutile. */
export function normalizeAction(a, state, today) {
  if (!a || typeof a !== 'object') return null;
  const x = parseArgs(a);
  if (!x) return null;
  const coach = getCoachSettings(state);
  let args = null;
  switch (a.type) {
    case 'schedule': {
      const o = {};
      const spw = num(x.sessionsPerWeek);
      // 1 à 6 séances (avant : ramené à 2 ou 3, d'où des réponses à côté pour « 4 séances » ou « push pull legs »)
      if (spw !== null && spw >= 1) o.sessionsPerWeek = Math.max(1, Math.min(6, Math.round(spw)));
      if (['auto', 'ppl', 'upperlower', 'trio'].includes(x.split)) o.split = x.split;
      const m = num(x.sessionMinutes);
      if (m !== null && m >= 0 && m <= 240) o.sessionMinutes = nearest(MINUTES, m);
      const d = dayList(x.gymDays);
      if (d && d.length) o.gymDays = d;
      if (Object.keys(o).length) args = o;
      break;
    }
    case 'sport': {
      const o = {};
      if (typeof x.sport === 'string' && (x.sport === '' || SPORTS.some(s => s.id === x.sport))) o.sport = x.sport;
      const d = dayList(x.days);
      if (d) o.days = d;
      if (Object.keys(o).length) args = o;
      break;
    }
    case 'sport_dates': {
      // 4.52.2 (Gabin : « pas de volley la semaine prochaine » accepté mais rien ne changeait) : sport annulé ou ajouté
      // un jour précis, sans toucher aux jours habituels (coach.volleySkips / coach.volleyExtra, comme « Ma semaine »)
      const add = dateList(x.add, today);
      const remove = dateList(x.remove, today);
      if (add.length || remove.length) args = { add, remove };
      break;
    }
    case 'matches': {
      const add = dateList(x.add, today);
      const remove = Array.isArray(x.remove) ? x.remove.map(String).filter(d => ISO.test(d)) : [];
      if (add.length || remove.length) args = { add, remove };
      break;
    }
    case 'goal':
      if (WORK.includes(x.workProfile)) args = { workProfile: x.workProfile };
      break;
    case 'body': {
      const o = {};
      const h = inRange(x.heightCm, 120, 230);
      const ag = inRange(x.age, 10, 100);
      const tw = inRange(x.targetWeightKg, 30, 250);
      if (h !== null) o.heightCm = Math.round(h);
      if (ag !== null) o.age = Math.round(ag);
      if (x.sex === 'm' || x.sex === 'f') o.sex = x.sex;
      if (tw !== null) o.targetWeightKg = Math.round(tw * 10) / 10;
      if (Object.keys(o).length) args = o;
      break;
    }
    case 'feeling':
      if (['low', 'ok', 'high'].includes(x.level)) args = { level: x.level };
      break;
    case 'session': {
      // 4.59 : un exercice peut revenir plus tard dans la séance, travaillé autrement (`style` obligatoire pour ce passage)
      const seen = new Set();
      const exercises = [];
      const repeats = [];
      (Array.isArray(x.exercises) ? x.exercises : []).forEach(e0 => {
        // 4.64.5 (Gabin : « retire les pompes, ajoute des élévations latérales » : l'exercice nouveau n'entrait pas dans la
        // séance) : un exercice du catalogue pas encore suivi est accepté (catalogId), créé à l'application
        const e = sessionEntry(e0, state);
        if (!e) return;
        // séries : seulement pour un 2e passage ; la liste ne change jamais les séries (adjust le fait)
        const sets = inRange(e.sets, 1, 8) !== null ? Math.round(num(e.sets)) : null;
        if (!seen.has(e.questId)) {
          if (exercises.length >= 12) return;
          seen.add(e.questId);
          exercises.push({ questId: e.questId, ...(e.catalogId ? { catalogId: e.catalogId } : {}), ...(EX_STYLE_IDS.includes(e.style) ? { style: e.style } : {}) });
        } else if (!e.catalogId && REPEAT_STYLES.includes(e.style) && repeats.length < MAX_REPEATS) {
          repeats.push({ questId: e.questId, sets: sets || 3, style: e.style, at: exercises.length + repeats.length });
        }
      });
      if (exercises.length) args = { date: ISO.test(String(x.date)) && String(x.date) >= today ? String(x.date) : today, exercises, ...(repeats.length ? { repeats } : {}) };
      break;
    }
    case 'adjust': {
      const q = strengthQuest(state, x.questId);
      if (!q) break;
      const o = { questId: q.id };
      if (q.unit === 'kg' && inRange(x.load, 0, 500) !== null && num(x.load) > 0) o.load = Math.round(num(x.load) * 4) / 4;
      // exercice au poids du corps : aide (> 0) ou lest (< 0, ex. −10 = dips lestés de 10 kg)
      if (q.unit === 'reps' && !q.timed && inRange(x.assist, -150, 80) !== null && x.assist !== undefined) o.assist = Math.round(num(x.assist) * 2) / 2;
      const rd = inRange(x.repsDelta, -5, 5);
      if (rd !== null && Math.round(rd) !== 0) o.repsDelta = Math.round(rd);
      // 4.59 (Gabin : « mets mes dips en 6, 6, 6, 6 », sans effet avant) : séries et répétitions IMPOSÉES
      // reps = liste (une valeur par série) ou un nombre (toutes les séries) ; sets = nombre de séries (1 à 10)
      const st = inRange(x.sets, 1, 10);
      if (st !== null) o.sets = Math.round(st);
      const rl = (Array.isArray(x.reps) ? x.reps : x.reps !== undefined ? [x.reps] : []).map(r => inRange(r, 1, q.timed ? 600 : 100)).filter(r => r !== null).map(Math.round).slice(0, 10);
      if (rl.length) { o.reps = rl.length === 1 && o.sets ? Array.from({ length: o.sets }, () => rl[0]) : rl; delete o.repsDelta; }
      if (Object.keys(o).length > 1) args = o;
      break;
    }
    case 'add_exercise': {
      const c = EXERCISE_CATALOG.find(e => e.id === x.catalogId && e.type !== 'cardio');
      if (c && !(state.quests || []).some(q => q.catalogId === c.id)) args = { catalogId: c.id };
      break;
    }
    case 'create_exercise': {
      // exercice absent du catalogue : créé (et partagé) au moment d'« Appliquer » (CoachChat → ai/exercise.js)
      const name = String(x.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (name.length >= 2) args = { name, details: String(x.details || '').replace(/\s+/g, ' ').trim().slice(0, 200) };
      break;
    }
    case 'research': {
      // 4.74 : recherche web des meilleurs exercices pour un geste : lancée tout de suite par la discussion (CoachChat → ai/research.js)
      const t = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
      if (t(x.gesture, 160).length >= 2) args = { activity: t(x.activity, 80), gesture: t(x.gesture, 160), details: t(x.details, 300), sport: SPORTS.some(o => o.id === x.sport) ? x.sport : 'autre' };
      break;
    }
    case 'skip': {
      const dates = dateList(x.dates, today);
      if (dates.length) args = { dates };
      break;
    }
    case 'day_theme': {
      // « aujourd'hui je veux une séance de pousser, demain de tirer » (4.36)
      const dates = dateList(x.dates || (x.date ? [x.date] : []), today);
      const theme = x.theme === 'auto' ? null : THEME_IDS[x.theme];
      if (dates.length && (theme || x.theme === 'auto')) args = { dates, theme };
      break;
    }
    case 'day_style': {
      // « aujourd'hui je veux une séance axée sur l'isométrie » (4.42) : normal | iso | iso_hold | ecc | expl | plyo, plusieurs = séance mixte ; auto = le coach décide
      const dates = dateList(x.dates || (x.date ? [x.date] : []), today);
      const raw = Array.isArray(x.styles) ? x.styles : x.style !== undefined ? [x.style] : [];
      const ok = raw.filter(v => STYLE_IDS.includes(v));
      const style = raw.includes('auto') ? null : ok.length ? (ok.length > 1 ? ok : ok[0]) : undefined;
      // 4.56 : façon d'UN exercice pour cette séance : {"exercises":{"<questId>":"max"|"normal"|…|"auto"}} (auto = comme la séance)
      const exercises = {};
      if (x.exercises && typeof x.exercises === 'object' && !Array.isArray(x.exercises)) {
        Object.keys(x.exercises).slice(0, 20).forEach(id => {
          const v = x.exercises[id];
          const q = strengthQuest(state, id);
          if (q && q.goalMode !== 'free_mode' && (v === 'auto' || EX_STYLE_IDS.includes(v))) exercises[q.id] = v === 'auto' ? null : v;
        });
      }
      const hasEx = Object.keys(exercises).length > 0;
      if (dates.length && (style !== undefined || hasEx)) args = { dates, ...(style !== undefined ? { style } : {}), ...(hasEx ? { exercises } : {}) };
      break;
    }
    case 'plyo': {
      // pliométrie : séances avec des sauts par semaine (0 à 3) et exercices de sauts à ajouter (pack général ou du sport)
      const perWeek = inRange(x.perWeek, 0, 3);
      const sport = perfSport(x.sport) || perfSport(coach.sport);
      const add = x.add === false ? [] : missingPlyo(state, sport);
      if (perWeek !== null || add.length) args = { perWeek: perWeek === null ? null : Math.round(perWeek), add };
      break;
    }
    case 'extra_session': {
      const add = dateList(x.add || x.dates, today);
      const remove = Array.isArray(x.remove) ? x.remove.map(String).filter(d => ISO.test(d)) : [];
      if (add.length || remove.length) args = { add, remove };
      break;
    }
    case 'duo': {
      // séance à deux (4.51) : l'invitation part après « Appliquer » (CoachChat → useDuo.inviteByName) ; rien à changer ici
      const friend = String(x.friend || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const date = dateList([x.date], today)[0];
      const theme = ['auto', 'full', 'upper', 'lower', 'push', 'pull'].includes(x.theme) ? x.theme : 'auto';
      const m = Math.round(Number(x.minutes)); // durée voulue (4.98) ; absente = moyenne des deux
      if (friend && date) args = { friend, date, theme, ...(m >= 20 && m <= 150 ? { minutes: m } : {}) };
      break;
    }
    case 'remember': {
      const text = String(x.text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
      if (text.length >= 2) args = { text };
      break;
    }
    case 'forget':
      if ((coach.memory || []).some(m => m.id === x.id)) args = { id: x.id };
      break;
    case 'settings':
      args = normalizeSettings(x, state, today);
      break;
    case 'exercise':
      args = normalizeExercise(x, state);
      break;
    case 'muscle_mode':
      if (['simple', 'optimized', 'pro'].includes(x.mode)) args = { mode: x.mode };
      break;
    case 'method': {
      const q = strengthQuest(state, x.questId);
      if (!q) break;
      const kind = q.unit === 'kg' ? 'load' : Number(q.currentAssistanceKg) !== 0 ? 'assisted' : 'reps';
      if (x.method === 'auto' || (x.method !== 'custom' && METHODS[x.method] && methodFits(x.method, { kind, catalogId: q.catalogId }))) args = { questId: q.id, method: x.method };
      break;
    }
    case 'method_style':
      if (x.style === 'evidence' || x.style === 'classic') args = { style: x.style };
      else if (x.style === 'varied' || x.style === 'variety') args = { style: 'variety' }; // variété demandée explicitement
      break;
    case 'main_goal': {
      // 4.60 : "extra": true = objectif EN PLUS de l'objectif principal (ex. perdre du poids + progresser aux tractions)
      const extra = x.extra === true;
      if (x.clear) {
        // retirer un objectif en plus : celui du même type (et du même exercice / groupe si donné) ; sans rien : tous
        if (extra) args = { clear: true, extra: true, ...(GOAL_KINDS.includes(x.kind) ? { kind: x.kind } : {}), ...(x.gesture ? { gesture: String(x.gesture).slice(0, 60) } : {}), ...(strengthQuest(state, x.questId) ? { questId: x.questId } : {}), ...(COACH_ARENAS.includes(x.arena) ? { arena: x.arena } : {}) };
        else args = { clear: true };
        break;
      }
      if (!GOAL_KINDS.includes(x.kind)) break;
      const g = { kind: x.kind, text: String(x.text || '').replace(/\s+/g, ' ').trim().slice(0, 120) };
      if (x.kind === 'strength' || x.kind === 'reps') { const q = strengthQuest(state, x.questId); if (!q) break; g.questId = q.id; if (!g.text) g.text = q.name; }
      if (x.kind === 'muscle') { if (!COACH_ARENAS.includes(x.arena)) break; g.arena = x.arena; if (!g.text) g.text = `Plus de muscle : ${x.arena}`; }
      if (x.kind === 'sport') { const sp = sportInfo(SPORTS.some(o => o.id === x.sport) ? x.sport : (state.coach || {}).sport); g.sport = sp.id; if (!g.text) g.text = `Progresser ${sp.au}`; }
      if (['power', 'mobility', 'health'].includes(x.kind) && !g.text) g.text = GOAL_GUIDES[x.kind].label;
      const t = inRange(x.target, 1, 500);
      if (t !== null) g.target = Math.round(t * 2) / 2;
      // 4.65 : « 3 reps à 100 kg » : charge visée d'un objectif de répétitions (exercice en kg)
      const ld = x.kind === 'reps' && (strengthQuest(state, g.questId) || {}).unit === 'kg' ? inRange(x.load, 1, 500) : null;
      if (ld !== null) g.load = Math.round(ld * 4) / 4;
      if (ISO.test(String(x.deadline || '')) && String(x.deadline) >= today) g.deadline = String(x.deadline);
      // 4.60.1 : sans chiffre visé, l'objectif est de progresser petit à petit
      if ((x.kind === 'strength' || x.kind === 'reps') && g.text === (strengthQuest(state, g.questId) || {}).name) {
        const kg = g.load ? ` à ${String(g.load).replace('.', ',')} kg` : '';
        if (x.kind === 'reps' && g.target) g.text += ` : ${g.target} répétition${g.target > 1 ? 's' : ''}${kg}`;
        else if (x.kind === 'reps') g.text += ` : plus de répétitions${kg || ', petit à petit'}`;
        else if (!g.target) g.text += ' : plus de force, petit à petit';
      }
      if (!g.text) g.text = x.kind === 'weight' ? `Poids : ${g.target} kg` : 'Forme générale';
      if (x.kind === 'weight' && !g.target) break;
      args = extra ? { ...g, extra: true } : g;
      break;
    }
    case 'cardio': {
      // séances de cardio proposées par le coach (marche, course, vélo, rameur, elliptique)
      const o = {};
      if (typeof x.on === 'boolean') o.on = x.on;
      if (CARDIO_GOALS.some(g => g.id === x.goal)) o.goal = x.goal;
      if (Array.isArray(x.kinds)) { const k = [...new Set(x.kinds.filter(v => CARDIO_KINDS.some(c => c.id === v)))]; if (k.length) o.kinds = k; }
      const n = inRange(x.perWeek, 1, 5);
      if (n !== null) o.perWeek = Math.round(n);
      const m = inRange(x.minutes, 15, 120);
      if (m !== null) o.minutes = nearest([20, 30, 45, 60, 75, 90], m);
      if (typeof x.runner === 'boolean') o.runner = x.runner;
      if (Array.isArray(x.days)) o.days = dayList(x.days) || [];
      if (vdotFrom(x.refKm, x.refMin)) o.ref = { km: Number(x.refKm), min: Math.round(Number(x.refMin) * 100) / 100 };
      if (Object.keys(o).length) args = o;
      break;
    }
    case 'log_session': {
      // 4.64 (Gabin) : séance racontée au coach = enregistrée comme une dictée (même lecture, même enregistrement)
      const date = ISO.test(String(x.date || '')) && x.date <= today && x.date >= addDaysISO(today, -30) ? x.date : today;
      const stamp = Date.now().toString(36);
      const items = aiDictationItems({ items: Array.isArray(x.items) ? x.items.slice(0, 15) : [] }, state)
        .map((it, k) => ({ ...it, entryId: `h_coach_${stamp}_${k}`, newQuestId: `q_coach_${stamp}_${k}` }));
      if (items.length) args = { date, items };
      break;
    }
    default:
      return null;
  }
  if (!args) return null;
  const label = a.type === 'log_session' ? defaultLabel(a.type, args, state) : String(a.label || '').replace(/\s+/g, ' ').trim().slice(0, 160) || defaultLabel(a.type, args, state);
  return { type: a.type, label, args };
}

export const logSessionLabel = args => `Enregistrer la séance du ${formatDayFr(args.date)} : ${args.items.map(it => `${it.name} ${it.summary}`).join(' ; ')}`;

function defaultLabel(type, args, state) {
  if (type === 'log_session') return logSessionLabel(args);
  if (type === 'settings') return settingsLabel(args);
  if (type === 'exercise') return exerciseLabel(args, state);
  if (type === 'sport_dates') return [args.remove.length ? `Pas de sport le ${args.remove.join(', ')}` : '', args.add.length ? `Sport en plus le ${args.add.join(', ')}` : ''].filter(Boolean).join(' ; ');
  if (type === 'duo') return `Inviter ${args.friend} à une séance à deux le ${args.date}${args.minutes ? ` (${args.minutes} min)` : ''}`;
  if (type === 'add_exercise') return `Ajouter ${(EXERCISE_CATALOG.find(c => c.id === args.catalogId) || {}).name}`;
  if (type === 'research') return `Chercher les meilleurs exercices : ${args.gesture}`;
  if (type === 'remember') return `Retenir : ${args.text}`;
  if (type === 'adjust') return `Changer l’objectif de ${(strengthQuest(state, args.questId) || {}).name}${args.reps ? ` : ${args.reps.join(', ')}` : args.sets ? ` : ${args.sets} séries` : ''}`;
  if (type === 'main_goal') return args.clear ? (args.extra ? 'Retirer un objectif en plus' : 'Retirer l’objectif principal') : `${args.extra ? 'Objectif en plus' : 'Objectif principal'} : ${args.text}`;
  if (type === 'day_style') {
    const ex = Object.keys(args.exercises || {}).map(id => `${(strengthQuest(state, id) || {}).name || id} : ${args.exercises[id] ? (styleInfo(args.exercises[id]) || {}).label : 'comme la séance'}`);
    const day = args.style ? `Séance « ${[].concat(args.style).map(x => (styleInfo(x) || {}).label || x).join(' + ')} » le ${args.dates.join(', ')}` : args.style === null ? 'Laisser le coach décider (auto)' : `Séance du ${args.dates.join(', ')}`;
    return ex.length ? `${day} (${ex.join(' ; ')})` : day;
  }
  if (type === 'plyo') return `Pliométrie : ${args.perWeek !== null ? `${args.perWeek} séance${args.perWeek > 1 ? 's' : ''} avec des sauts par semaine` : 'exercices de sauts'}${args.add.length ? `, ${args.add.length} exercice${args.add.length > 1 ? 's' : ''} ajouté${args.add.length > 1 ? 's' : ''}` : ''}`;
  if (type === 'cardio') return args.on === false ? 'Arrêter le cardio du coach' : 'Régler le cardio du coach';
  return 'Changer un réglage du coach';
}

/** Liste propre d'actions (au plus 6, sans doublon de type identique sur le même objet). */
export function normalizeActions(list, state, today) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach(a => {
    const n = normalizeAction(a, state, today);
    if (n && out.length < 10) out.push(n); // 4.54 : jusqu'à 10 changements d'un coup
  });
  return out;
}

const memId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Applique une action déjà vérifiée. */
export function applyAction(state, a, today) {
  const coach = getCoachSettings(state);
  const withCoach = patch => ({ ...state, coach: { ...coach, ...patch } });
  let x = a.args;
  switch (a.type) {
    case 'schedule': {
      const patch = {};
      if (x.sessionsPerWeek) patch.sessionsPerWeek = x.sessionsPerWeek;
      if (x.split) { patch.splitMode = x.split; if (x.split === 'trio') patch.sessionsPerWeek = 3; }
      if (x.sessionMinutes !== undefined) patch.sessionMinutes = x.sessionMinutes;
      if (x.gymDays) {
        const old = coach.gymSlots || {};
        patch.gymSlots = x.gymDays.reduce((o, d) => ({ ...o, [d]: old[d] || { start: '18:00', end: '19:30' } }), {});
      }
      return withCoach(patch);
    }
    case 'sport': {
      const patch = {};
      if (x.sport !== undefined) patch.sport = x.sport;
      if (x.days) patch.volleyDays = x.days;
      return withCoach(patch);
    }
    case 'sport_dates': {
      const skips = new Set(coach.volleySkips || []);
      const extra = new Set(coach.volleyExtra || []);
      x.remove.forEach(d => { skips.add(d); extra.delete(d); });
      x.add.forEach(d => { extra.add(d); skips.delete(d); });
      return withCoach({ volleySkips: [...skips].sort(), volleyExtra: [...extra].sort() });
    }
    case 'matches': {
      const set = new Set(coach.matchDates || []);
      x.add.forEach(d => set.add(d));
      x.remove.forEach(d => set.delete(d));
      return withCoach({ matchDates: [...set].sort() });
    }
    case 'goal':
      return withCoach({ workProfile: x.workProfile });
    case 'body': {
      const { targetWeightKg, ...prof } = x;
      const next = withCoach({ profile: { ...(coach.profile || {}), ...prof } });
      return targetWeightKg ? { ...next, targetWeightKg } : next;
    }
    case 'feeling':
      return withCoach({ readiness: { date: today, level: x.level } });
    case 'session': {
      // 4.64.5 : exercices du catalogue pas encore suivis : créés (identifiant fixe), ou repris s'ils viennent d'être ajoutés
      let quests = state.quests || [];
      const exs = x.exercises.map(e => {
        if (!e.catalogId) return e;
        const have = quests.find(q => q.catalogId === e.catalogId && q.type === 'strength');
        if (have) return { ...e, questId: have.id, catalogId: undefined };
        const c = EXERCISE_CATALOG.find(k => k.id === e.catalogId);
        if (!c) return null;
        const { quest } = makeQuestFromCatalog(c, { ...state, quests }, today, 'ajouté par le coach intelligent');
        quests = [...quests, { ...quest, id: e.questId }];
        return e;
      }).filter(Boolean);
      state = { ...state, quests };
      x = { ...x, exercises: exs };
      // séries et reps de la séance proposée gardées (comme « Personnaliser ») : « session » choisit la liste et l'ordre,
      // jamais les séries (Gabin : « il augmente mes séries alors que je ne lui ai rien demandé ») ; séries et reps = adjust
      let kept = { base: {} };
      try { kept = keepSession(state, nextSessionOf(state, today)); } catch (err) { /* séance impossible à calculer : sans base */ }
      const base = Object.fromEntries(x.exercises.filter(e => kept.base[e.questId] && kept.base[e.questId].reps.length).map(e => [e.questId, kept.base[e.questId]]));
      // séance à deux de ce jour-là : la liste changée reste une séance à deux (4.98.1)
      const duo = kept.duo && coach.duos && coach.duos[x.date] && coach.duos[x.date].id === kept.duo.id ? { duo: kept.duo } : {};
      // façon de travailler donnée pour le premier passage : comme le crayon (coach.exStyles de ce jour)
      let exStyles = coach.exStyles;
      x.exercises.forEach(e => { if (e.style) exStyles = setExStyle({ ...coach, exStyles }, x.date, e.questId, e.style, today); });
      const repeats = x.repeats || [];
      return withCoach({ plan: { date: x.date, questIds: x.exercises.map(e => e.questId), sets: {}, base, ...duo, ...(repeats.length ? { repeats } : {}) }, ...(exStyles !== coach.exStyles ? { exStyles } : {}) });
    }
    case 'adjust':
      return {
        ...state,
        quests: state.quests.map(q => {
          if (q.id !== x.questId) return q;
          const o = { entries: coachRealEntries(q).length };
          if (x.load !== undefined) o.load = x.load;
          if (x.assist !== undefined) o.assist = x.assist;
          if (x.repsDelta) o.repsDelta = x.repsDelta;
          if (x.sets) o.sets = x.sets;
          if (Array.isArray(x.reps) && x.reps.length) { o.reps = x.reps; o.sets = x.reps.length; }
          // lest sur un exercice qui était au poids du corps seul : il devient un exercice lesté (réglé en kg, la progression ajoute du lest)
          if (x.assist !== undefined && x.assist < 0 && !(Number(q.currentAssistanceKg) < 0)) return { ...q, currentAssistanceKg: x.assist, coachOverride: o };
          return { ...q, coachOverride: o };
        }),
      };
    case 'add_exercise': {
      const c = EXERCISE_CATALOG.find(e => e.id === x.catalogId);
      if (!c || (state.quests || []).some(q => q.catalogId === c.id)) return state;
      const { quest } = makeQuestFromCatalog(c, state, today, 'ajouté par le coach intelligent');
      return { ...state, quests: [...state.quests, quest] };
    }
    case 'log_session':
      return recordSpokenSession(state, x.items, x.date, { source: 'Coach IA' }).state;
    case 'skip':
      return withCoach(skipDays(coach, x.dates));
    case 'day_theme': {
      // jour sans séance prévue : une séance en plus ce jour-là (avec ce thème)
      let cs = coach;
      const extra = new Set(coach.gymExtra || []);
      x.dates.forEach(d => {
        cs = { ...cs, dayTypes: setDayType(cs, d, x.theme, today) };
        if (x.theme) {
          let planned = false;
          try { planned = coachPlanWeek(state, getWeekStart(d), today).planned.includes(d); } catch (e) { /* rien */ }
          if (!planned) extra.add(d);
        }
      });
      return withCoach({ dayTypes: cs.dayTypes, gymExtra: [...extra].sort(), gymSkips: (coach.gymSkips || []).filter(d => !(x.theme && x.dates.includes(d))) });
    }
    case 'day_style': {
      // jour sans séance prévue : une séance en plus ce jour-là (avec cette façon de travailler)
      let cs = coach;
      const extra = new Set(coach.gymExtra || []);
      const exIds = Object.keys(x.exercises || {});
      const exOn = exIds.filter(id => x.exercises[id]);
      const adds = !!x.style || exOn.length > 0;
      x.dates.forEach(d => {
        if (x.style !== undefined) cs = { ...cs, dayStyles: setDayStyle(cs, d, x.style, today) };
        exIds.forEach(id => { cs = { ...cs, exStyles: setExStyle(cs, d, id, x.exercises[id], today) }; });
        // séance perso ce jour-là sans cet exercice : il y est ajouté (sinon la façon choisie ne servirait à rien)
        const missing = cs.plan && cs.plan.date === d && Array.isArray(cs.plan.questIds) ? exOn.filter(id => !cs.plan.questIds.includes(id)) : [];
        if (missing.length) cs = { ...cs, plan: { ...cs.plan, questIds: [...cs.plan.questIds, ...missing] } };
        if (adds) {
          let planned = false;
          try { planned = coachPlanWeek(state, getWeekStart(d), today).planned.includes(d); } catch (e) { /* rien */ }
          if (!planned) extra.add(d);
        }
      });
      return withCoach({ dayStyles: cs.dayStyles, exStyles: cs.exStyles, plan: cs.plan, gymExtra: [...extra].sort(), gymSkips: (coach.gymSkips || []).filter(d => !(adds && x.dates.includes(d))) });
    }
    case 'plyo': {
      const have = new Set((state.quests || []).map(q => q.catalogId));
      const fresh = x.add.filter(id => !have.has(id)).map(id => EXERCISE_CATALOG.find(c => c.id === id)).filter(Boolean).map(c => makeQuestFromCatalog(c, state, today, 'pliométrie (coach intelligent)').quest);
      const plyo = x.perWeek === null ? coach.plyo : { ...(coach.plyo || {}), perWeek: x.perWeek };
      return { ...state, quests: [...state.quests, ...fresh], coach: { ...coach, plyo } };
    }
    case 'extra_session': {
      const extra = new Set(coach.gymExtra || []);
      x.add.forEach(d => extra.add(d));
      x.remove.forEach(d => extra.delete(d));
      return withCoach({ gymExtra: [...extra].sort(), gymSkips: (coach.gymSkips || []).filter(d => !x.add.includes(d)) });
    }
    case 'duo':
      return state;
    case 'remember':
      return withCoach({ memory: [...(coach.memory || []), { id: memId(), text: x.text, at: today }].slice(-30) });
    case 'forget':
      return withCoach({ memory: (coach.memory || []).filter(m => m.id !== x.id) });
    case 'settings':
      return applySettings(state, x);
    case 'exercise':
      return applyExercise(state, x, today);
    case 'muscle_mode':
      return { ...state, muscleMode: x.mode };
    case 'method':
      return { ...state, quests: state.quests.map(q => (q.id === x.questId ? { ...q, coachMethod: x.method === 'auto' ? undefined : x.method } : q)) };
    case 'method_style':
      return withCoach({ methodStyle: x.style });
    case 'gesture_program':
      return startGesture(state, x.program, today);
    case 'main_goal': {
      const extras = extraGoals(coach);
      // 4.74 : retirer l'objectif d'UN geste (les autres objectifs de sport restent), qu'il soit principal ou en plus
      const label = g => String((g && g.gesture && g.gesture.label) || '').toLowerCase();
      if (x.clear && x.gesture) {
        const l = x.gesture.toLowerCase();
        const rest = extras.filter(g => label(g) !== l);
        return withCoach(label(coach.mainGoal) === l ? { mainGoal: rest[0] || null, goals: rest.slice(1) } : { goals: rest });
      }
      if (x.clear && x.extra) return withCoach({ goals: extras.filter(g => !((!x.kind || g.kind === x.kind) && (!x.questId || g.questId === x.questId) && (!x.arena || g.arena === x.arena))) });
      if (x.clear) return withCoach({ mainGoal: extras[0] || null, goals: extras.slice(1) }); // un objectif en plus prend la place
      const w = (state.weightHistory || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
      const { extra, ...rest } = x;
      const goal0 = { ...rest, createdAt: today, ...(x.kind === 'weight' ? { startWeight: w ? Number(w.weightKg) : Number(state.userWeightKg) || undefined } : {}) };
      // 4.65 : sport, explosivité, souplesse, santé : exercices ajoutés et sauts réglés (Annuler retire les exercices ajoutés)
      const { state: st, goal } = setupGoal(state, goal0, today);
      const c2 = getCoachSettings(st);
      const set = patch => ({ ...st, coach: { ...c2, ...patch } });
      if (extra) return set({ goals: [...extras.filter(g => !sameGoal(g, goal)), goal].slice(-MAX_EXTRA_GOALS) });
      return set({ mainGoal: goal, goals: extras.filter(g => !sameGoal(g, goal)) });
    }
    case 'cardio': {
      const cur = getCardioSettings(state);
      return withCoach({ cardio: { ...cur, ...x, on: x.on === undefined ? true : x.on, asked: true } });
    }
    default:
      return state;
  }
}

// Réglages du coach touchés par chaque type d'action (pour pouvoir annuler)
const COACH_KEYS = {
  gesture_program: ['mainGoal', 'goals'],
  schedule: ['sessionsPerWeek', 'sessionMinutes', 'gymSlots', 'splitMode'], sport: ['sport', 'volleyDays'], matches: ['matchDates'], sport_dates: ['volleySkips', 'volleyExtra'], settings: ['paceOff', 'throwsOk', 'place', 'equipment', 'pains', 'homeDays', 'deloadWeeks', 'cycleWeeks', 'cycleStart', 'cycleProfiles', 'gymSlots', 'experience', 'maxTest1rm', 'evenReps'], goal: ['workProfile'],
  body: ['profile'], feeling: ['readiness'], session: ['plan', 'exStyles'], skip: ['gymSkips', 'gymExtra', 'plan', 'planBackup'], extra_session: ['gymExtra', 'gymSkips'], day_theme: ['dayTypes', 'gymExtra', 'gymSkips'], day_style: ['dayStyles', 'exStyles', 'plan', 'gymExtra', 'gymSkips'], plyo: ['plyo'], method_style: ['methodStyle'], main_goal: ['mainGoal', 'goals', 'sport', 'plyo'], cardio: ['cardio'], remember: ['memory'], forget: ['memory'],
};

/** Ce qu'il faut remettre pour annuler ces actions : anciennes valeurs des réglages touchés (à prendre AVANT d'appliquer). */
export function undoSnapshot(state, actions) {
  const coach = (state && state.coach) || {};
  const snap = { coach: {}, top: {}, overrides: {}, questIds: (state.quests || []).map(q => q.id) };
  (actions || []).forEach(a => {
    (COACH_KEYS[a.type] || []).forEach(k => { if (!(k in snap.coach)) snap.coach[k] = coach[k] === undefined ? null : coach[k]; });
    if (a.type === 'body' && a.args.targetWeightKg && !('targetWeightKg' in snap.top)) snap.top.targetWeightKg = state.targetWeightKg === undefined ? null : state.targetWeightKg;
    if (a.type === 'muscle_mode' && !('muscleMode' in snap.top)) snap.top.muscleMode = state.muscleMode || 'simple';
    if (a.type === 'method') {
      snap.methods = snap.methods || {};
      if (!(a.args.questId in snap.methods)) { const q = (state.quests || []).find(x => x.id === a.args.questId); snap.methods[a.args.questId] = q && q.coachMethod ? q.coachMethod : null; }
    }
    if (a.type === 'log_session') {
      // séance enregistrée par le coach : on retire ses entrées et on remet la charge / les séries d'avant
      snap.entries = [...(snap.entries || []), ...a.args.items.map(it => it.entryId)];
      snap.questFields = snap.questFields || {};
      (state.quests || []).forEach(q => {
        if (!(q.id in snap.questFields)) snap.questFields[q.id] = { currentValue: q.currentValue, currentAssistanceKg: q.currentAssistanceKg, setDetails: q.setDetails };
      });
    }
    if (a.type === 'adjust' && !(a.args.questId in snap.overrides)) {
      const q = (state.quests || []).find(x => x.id === a.args.questId);
      snap.overrides[a.args.questId] = q && q.coachOverride ? q.coachOverride : null;
    }
  });
  return snap;
}

/** Annule : remet les anciennes valeurs et retire les exercices ajoutés par le coach (s'ils n'ont encore aucune séance). */
export function applyUndo(state, snap) {
  if (!snap) return state;
  const coach = { ...((state && state.coach) || {}) };
  Object.entries(snap.coach || {}).forEach(([k, v]) => { if (v === null) delete coach[k]; else coach[k] = v; });
  const next = { ...state, coach };
  Object.entries(snap.top || {}).forEach(([k, v]) => { if (v === null) delete next[k]; else next[k] = v; });
  const before = new Set(snap.questIds || []);
  const gone = new Set(snap.entries || []);
  next.quests = (state.quests || [])
    .map(q => {
      if (!gone.size || !(q.history || []).some(h => gone.has(h.id))) return q;
      const back = (snap.questFields || {})[q.id];
      return { ...q, ...(back || {}), history: q.history.filter(h => !gone.has(h.id)) };
    })
    .filter(q => before.has(q.id) || coachRealEntries(q).length > 0)
    .map(q => {
      if (snap.methods && q.id in snap.methods) {
        const m = snap.methods[q.id];
        if (m) q = { ...q, coachMethod: m };
        else { const { coachMethod, ...rest } = q; q = rest; }
      }
      if (!(q.id in (snap.overrides || {}))) return q;
      const o = snap.overrides[q.id];
      if (o) return { ...q, coachOverride: o };
      const { coachOverride, ...rest } = q;
      return rest;
    });
  return next;
}

/** Applique une liste d'actions déjà vérifiées par normalizeActions (les jours y sont déjà au format de l'appli). */
export function applyActions(state, actions, today) {
  return (actions || []).reduce((s, a) => {
    if (a.type === 'session') {
      // 4.64.5 : un exercice ajouté (add_exercise) dans la même réponse que la séance y entre aussi
      const added = (actions || []).filter(b => b.type === 'add_exercise' && b.args && b.args.catalogId).map(b => b.args.catalogId)
        .filter(cid => !a.args.exercises.some(e => e.catalogId === cid || ((strengthQuest(s, e.questId) || {}).catalogId === cid)));
      const all = [...a.args.exercises, ...added.map(cid => ({ questId: `q_coach_${cid}`, catalogId: cid }))];
      const ids = all.map(e => (e.catalogId ? sessionEntry(e, s) : e)).filter(e => e && (e.catalogId || strengthQuest(s, e.questId)));
      if (!ids.length) return s;
      const repeats = (a.args.repeats || []).filter(r => strengthQuest(s, r.questId));
      return applyAction(s, { ...a, args: { ...a.args, exercises: ids, repeats } }, today);
    }
    return applyAction(s, a, today);
  }, state);
}
