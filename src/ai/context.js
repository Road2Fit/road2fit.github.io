// Ce que le coach intelligent reçoit : un résumé texte compact des données utiles (jamais de photo, d'e-mail, de note de pesée ni de prénom).
import { paceText } from '../coach/pace';
import { proContextLine } from '../coach/proBalance';
import { MOVE_LIBRARY, searchLibrary } from '../data/moveLibrary';
import { sportLoadLine } from '../coach/sportLoad';
import { coachBalance, coachOverview } from '../coach/advice';
import { dayTypeOf, themeLabel } from '../coach/dayTheme';
import { dayStylesOf, exStylesOf, isPlyo, plyoPerWeek, stylesLabel } from '../coach/contraction';
import { sportPerf } from '../data/sportPerf';
import { armOn } from '../coach/goalSetup';
import { slangText } from '../data/slang';
import { assistText } from '../lib/assist';
import { experienceLine } from '../coach/experience';
import { maxTestLine } from '../coach/maxTest';
import { settingsLine } from './settingsActions';
import { coachDayInfo } from '../coach/planning';
import { longTermText } from '../coach/longTerm';
import { coachBuildCustomSession } from '../coach/sessions';
import { planDuo } from '../coach/duo';
import { machineText } from '../data/machines';
import { equipmentLine, throwBlocked, throwsOff } from '../coach/equipment';
import { painsLine } from '../coach/pains';
import { cardioLine } from '../coach/cardio';
import { analyzeProgram } from '../coach/program';
import { activeProfile } from '../coach/profiles';
import { COACH_DAY_NAMES, coachRealEntries, coachSetsOf, getCoachSettings } from '../coach/settings';
import { arenaOf } from '../data/muscles';
import { EXERCISE_CATALOG } from '../data/catalog';
import { addDaysISO } from '../lib/dates';
import { isTimedCatalog, isTimedQuest } from '../lib/quests';

// jours de l'appli (0 = dimanche … 6 = samedi) ↔ jours pour le coach (1 = lundi … 7 = dimanche)
export const toAiDay = d => (Number(d) === 0 ? 7 : Number(d));
export const fromAiDay = d => (Number(d) === 7 ? 0 : Number(d));
const dayName = d => COACH_DAY_NAMES[Number(d)] || '';

let catalogCache = '';
let catalogCacheN = 0;
/** Catalogue compact (identique pour tout le monde : mis en cache côté serveur). */
export function catalogText() {
  if (!catalogCache || catalogCacheN !== EXERCISE_CATALOG.length) { // le catalogue commun peut grandir pendant la séance
    catalogCacheN = EXERCISE_CATALOG.length;
    catalogCache = EXERCISE_CATALOG.filter(c => !c.lib).map(c => `${c.id} | ${c.name} | ${c.type === 'cardio' ? 'cardio' : 'muscu'} | ${c.unit}${isTimedCatalog(c) ? ' (durée)' : ''}`).join('\n')
      + `\n\nEn plus de cette liste, l’application a une bibliothèque de ${MOVE_LIBRARY.length} autres mouvements animés (élastiques, sangles TRX, kettlebells, variantes, mobilité, étirements…). Ceux qui correspondent aux mots de la personne sont donnés dans le contexte (« Bibliothèque ») : leurs identifiants s’utilisent exactement comme un catalogId. Avant de dire qu’un exercice n’existe pas ou d’en créer un, regarde cette liste.`
      + `\n\nArgot de salle (à comprendre dans tout ce que dit ou écrit la personne : terme = sens) :\n${slangText()}`;
  }
  return catalogCache;
}

const catLine = c => `${c.id} | ${c.name} | ${c.equip} | ${c.unit}${isTimedCatalog(c) ? ' (durée)' : ''}`;
/** Mouvements de la bibliothèque (4.69) proches de ce que dit la personne : ajoutés au contexte, jamais les 470 d'un coup. */
export function libraryText(text) {
  const list = searchLibrary(text);
  return list.length ? `\n\nBibliothèque : mouvements en plus du catalogue, proches de ce que dit la personne (identifiant | nom | matériel | unité) :\n${list.map(catLine).join('\n')}` : '';
}

const n1 = v => Math.round((Number(v) || 0) * 10) / 10;

function entryText(q, e) {
  const timed = isTimedQuest(q);
  const reps = coachSetsOf(e, Number(q.goalSets) || 3, Number(q.goalReps) || 8);
  const unit = timed ? ' s' : '';
  if (q.type === 'cardio') return `${e.date} : ${n1(e.distanceKm || (q.unit === 'km' ? e.value : 0)) ? `${n1(e.distanceKm || e.value)} km, ` : ''}${n1(e.durationMin || (q.unit === 'min' ? e.value : 0))} min${Number(e.elevationM) > 0 && Number(e.distanceKm) > 0 ? `, pente ${n1(e.elevationM / (e.distanceKm * 10))} %` : ''}`;
  const load = q.unit === 'kg' ? (Array.isArray(e.setLoads) ? `${e.setLoads.join('/')} kg ` : `${n1(e.value)} kg `) : Number(e.assistanceKg) ? `${assistText(e.assistanceKg)} ` : '';
  return `${e.date} : ${load}${reps.join('-')}${unit}${e.rpe ? ` (ressenti ${e.rpe}/10)` : ''}`;
}

/** Liste des exercices de la personne (identifiant, nom, muscle, mesure, valeur actuelle, objectif, dernières séances). */
export function exercisesText(state, { history = 3 } = {}) {
  const qs = (state.quests || []).filter(q => q.goalMode !== 'free_mode');
  if (!qs.length) return 'Aucun exercice enregistré pour l’instant.';
  return qs.map(q => {
    const timed = isTimedQuest(q);
    const mesure = q.type === 'cardio' ? `cardio (${q.unit})` : q.unit === 'kg' ? `charge actuelle ${n1(q.currentValue)} kg` : timed ? 'durée en secondes' : Number(q.currentAssistanceKg) > 0 ? `poids du corps, aide actuelle ${n1(q.currentAssistanceKg)} kg` : Number(q.currentAssistanceKg) < 0 ? `poids du corps lesté, lest actuel ${n1(-q.currentAssistanceKg)} kg` : 'poids du corps (lest possible)';
    const goal = q.type === 'cardio' ? '' : `, objectif ${q.goalSets || 3}x${q.goalReps || 8}${timed ? ' s' : ''}${q.unit === 'kg' && q.goalValue ? ` (cible ${n1(q.goalValue)} kg)` : ''}`;
    const last = history ? coachRealEntries(q).slice(-history).map(e => entryText(q, e)).join(' ; ') : '';
    return `- ${q.id} | ${q.name} | ${q.type === 'cardio' ? 'cardio' : arenaOf(q)} | ${mesure}${goal}${machineText(q) ? ` | réglages machine : ${machineText(q)}` : ''}${last ? ` | dernières séances : ${last}` : ''}`;
  }).join('\n');
}

const lastWeight = state => {
  const w = (state.weightHistory || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
  return w ? Number(w.weightKg) : Number(state.userWeightKg) || null;
};

/** Contexte court pour la dictée : exercices et charges actuelles. */
export function dictationContext(state, today) {
  return `Date : ${today}. Poids de corps : ${lastWeight(state) || 'inconnu'} kg.\nExercices de l'utilisateur (identifiant | nom | muscle | mesure) :\n${exercisesText(state, { history: 1 })}`;
}

/** Dates des prochaines séances de muscu prévues par l'appli (séance personnalisée du coach comprise), au plus `n`. */
export function upcomingSessions(state, today, overview, n = 4) {
  const c = getCoachSettings(state);
  const ov = overview || coachOverview(state, today);
  const list = ((ov && ov.plannedAll) || []).map(p => p.iso).filter(d => d >= today);
  if (ov && ov.program && ov.first) list[0] = ov.first.iso; // séance du programme de son coach
  if (c.plan && Array.isArray(c.plan.questIds) && c.plan.questIds.length && c.plan.date >= today) list[0] = c.plan.date; // séance personnalisée : remplace la prochaine
  return [...new Set(list.filter(Boolean))].sort().slice(0, n);
}

/** Contexte complet pour la discussion avec le coach. */
export function coachContext(state, today, { overview } = {}) {
  const c = getCoachSettings(state);
  const lines = [];
  const dow = new Date(`${today}T00:00:00`).getDay();
  lines.push(`Aujourd'hui : ${dayName(dow)} ${today}.`);
  // calendrier explicite : « jeudi » = le prochain jeudi, sans erreur de date
  lines.push(`Calendrier des 14 prochains jours : ${Array.from({ length: 14 }, (_, i) => { const d = addDaysISO(today, i); return `${dayName(new Date(`${d}T00:00:00`).getDay())} ${d}${i === 0 ? ' (aujourd’hui)' : ''}`; }).join(', ')}.`);
  const weekStart = addDaysISO(today, -((dow + 6) % 7));
  const doneWeek = new Set();
  (state.quests || []).filter(q => q.type === 'strength').forEach(q => coachRealEntries(q).forEach(e => { if (e.date >= weekStart && e.date <= today) doneWeek.add(e.date); }));
  lines.push(`Séances de muscu déjà faites cette semaine (du lundi ${weekStart} à aujourd'hui) : ${doneWeek.size ? [...doneWeek].sort().join(', ') : 'aucune'}.`);
  try {
    const up = upcomingSessions(state, today, overview);
    const ovr = overview || coachOverview(state, today);
    const typeOf = u => { const p = ((ovr && ovr.plannedAll) || []).find(x => x.iso === u); const t = dayTypeOf(c, u) || (p && p.type); const sts = dayStylesOf(c, u); const st = sts.length ? sts : null; const pl = ((ovr && ovr.weeks) || []).some(w => (w.plyoDays || []).includes(u)); const ex = exStylesOf(c, u); const exTxt = Object.keys(ex).map(id => `${(((state && state.quests) || []).find(q => q.id === id) || {}).name || id} (${id}) = ${ex[id]}`).join(', '); const extra = [st ? `façon de travailler « ${stylesLabel(st)} » (styles ${JSON.stringify(st)}) choisie` : '', !st && pl ? 'avec des sauts (pliométrie) en début de séance' : '', exTxt ? `façon choisie exercice par exercice (exercises) : ${exTxt}` : ''].filter(Boolean).join(', '); return t || extra ? ` (${[t ? `${themeLabel(t) || t}${dayTypeOf(c, u) ? ', thème choisi par la personne' : ''}` : '', extra].filter(Boolean).join(' ; ')})` : ''; };
    lines.push(`Séances prévues par l'appli avec les réglages actuels : ${up.length ? up.map(u => `${dayName(new Date(`${u}T00:00:00`).getDay())} ${u}${typeOf(u)}`).join(', ') : 'aucune'}.`);
  } catch { /* rien */ }
  const p = c.profile || {};
  lines.push(`Profil : ${p.sex === 'f' ? 'femme' : 'homme'}${p.age ? `, ${p.age} ans` : ''}${p.heightCm ? `, ${p.heightCm} cm` : ''}${lastWeight(state) ? `, ${lastWeight(state)} kg` : ''}${state.targetWeightKg ? `, poids visé ${state.targetWeightKg} kg` : ''}.`);
  const gym = Object.keys(c.gymSlots || {}).map(Number).sort((a, b) => toAiDay(a) - toAiDay(b));
  lines.push(experienceLine(state));
  lines.push(maxTestLine(state, today));
  lines.push(settingsLine(state));
  { const pq = (state.quests || []).filter(q => q.type === 'strength' && isPlyo(q)).map(q => q.name); lines.push(`Pliométrie : ${plyoPerWeek(c)} séance(s) avec des sauts par semaine${pq.length ? `, exercices de sauts suivis : ${pq.join(', ')}` : ', aucun exercice de sauts suivi'}.`); const pf = sportPerf(c.sport); lines.push(`Programme de performance du sport de la personne (action plyo) : vise ${pf.focus} ; ${pf.perWeek} séance(s) de sauts conseillée(s) par semaine${pf.style ? ` ; séances « ${pf.style} » de temps en temps` : ''} ; études : ${pf.sources.map(x => x.ref.split(' (')[0]).join(', ')}.`); }
  { const arm = sportPerf(c.sport).arm; if (arm) {
    const have = id => (state.quests || []).find(q => q.catalogId === id);
    lines.push(`Exercices PRIORITAIRES du ${arm.label} (${c.sport} : ${arm.what}), les plus utiles d’abord : ${arm.ids.filter(id => !throwBlocked(id, c)).map(id => { const q = have(id); const m = EXERCISE_CATALOG.find(x => x.id === id); return m ? `${m.name} (${q ? `suivi, questId ${q.id}` : `pas encore suivi, catalogId ${id}`})` : ''; }).filter(Boolean).join(' ; ')}. ${armOn(state, c.sport) ? `Priorité DÉJÀ en place : l’appli met ${throwsOff(c) ? 'le pull-over poulie bras tendus, léger et rapide (LANCERS PAS POSSIBLES dans sa salle : n’en propose aucun, sauf si la personne en demande un)' : '1 lancer'} et 2 de ces exercices dans chaque séance haut du corps ou corps entier.` : 'Priorité pas encore en place : main_goal {"kind":"sport"} l’installe.'}`);
  } }
  lines.push(equipmentLine(state));
  if (painsLine(state)) lines.push(painsLine(state));
  lines.push(cardioLine(state, today));
  const rythme = { trio: 'rythme corps entier + jambes + haut du corps (split "trio")', ppl: 'rythme push / pull / legs (split "ppl")', upperlower: 'rythme haut / bas (split "upperlower")' }[c.splitMode] || 'rythme automatique (split "auto" : corps entier jusqu’à 3 séances, au-delà haut / bas ou push / pull / legs)';
  lines.push(`Réglages : ${c.splitMode === 'trio' ? 3 : c.sessionsPerWeek} séances de muscu par semaine, ${rythme}, durée ${Number(c.sessionMinutes) ? `${c.sessionMinutes} min` : 'libre'}, jours de salle : ${gym.length ? gym.map(d => `${dayName(d)} (${toAiDay(d)})`).join(', ') : 'non précisés'}.`);
  if (paceText() && !c.paceOff) lines.push(`Durées estimées réglées sur son rythme réel (${paceText()}).`);
  lines.push(`Sport régulier : ${c.sport || 'aucun'}${(c.volleyDays || []).length ? `, jours : ${c.volleyDays.map(d => `${dayName(d)} (${toAiDay(d)})`).join(', ')}` : ''}. Compétitions (ou matchs) à venir : ${(c.matchDates || []).filter(d => d >= today).slice(0, 6).join(', ') || 'aucune'}.`);
  // 4.52.1 (retour de Gabin : volley annulé le 26/11 mais toujours annoncé par le coach) : le VRAI planning de sport des
  // 14 prochains jours, annulations (volleySkips) et ajouts (volleyExtra) compris, pas seulement les jours habituels
  if (c.sport || (c.volleyDays || []).length || (c.volleyExtra || []).length || (c.matchDates || []).length) {
    const days = Array.from({ length: 14 }, (_, i) => addDaysISO(today, i));
    const label = d => `${dayName(new Date(`${d}T00:00:00`).getDay())} ${d}`;
    const sportOn = days.filter(d => { const i = coachDayInfo(d, c); return i.isVolley || i.isMatch; }).map(d => `${label(d)}${coachDayInfo(d, c).isMatch ? ' (compétition)' : ''}${(c.volleyExtra || []).includes(d) ? ' (ajouté par la personne)' : ''}`);
    const cancelled = days.filter(d => (c.volleySkips || []).includes(d)).map(label);
    lines.push(`Sport VRAIMENT prévu les 14 prochains jours (annulations et ajouts de la personne compris ; c'est cette liste qui fait foi, pas les jours habituels) : ${sportOn.length ? sportOn.join(', ') : 'aucun'}.${cancelled.length ? ` Sport ANNULÉ par la personne : ${cancelled.join(', ')} (pas de sport ces jours-là).` : ''}`);
  }
  const act = activeProfile(state, today);
  const prof = act.id;
  lines.push(`Objectif de travail : ${c.workProfile || 'auto'}${prof && prof !== c.workProfile ? ` (en ce moment : ${prof}${act.fromWeight ? `, choisi automatiquement car la personne veut ${act.fromWeight === 'lose' ? 'perdre' : 'prendre'} du poids` : ''})` : ''}. Suivi des muscles : ${state.muscleMode === 'pro' ? 'pro (14 muscles + leurs portions)' : state.muscleMode === 'optimized' ? '14 muscles' : '5 grands groupes'}.`);
  if (c.readiness && c.readiness.date === today) lines.push(`Forme déclarée aujourd'hui : ${c.readiness.level}.`);
  const skips = (c.gymSkips || []).filter(d => d >= today);
  if (skips.length) lines.push(`Séances de salle annulées : ${skips.join(', ')}.`);
  const extra = (c.gymExtra || []).filter(d => d >= today);
  if (extra.length) lines.push(`Séances en plus (exceptionnelles) : ${extra.join(', ')}.`);
  lines.push(`Journée double possible : une séance de muscu peut se faire un jour de sport (ex. salle puis ${c.sport || 'sport'} le même jour). Pour ça, extra_session à cette date (séance exceptionnelle, le reste de la semaine ne bouge pas) ; l’appli retire alors les jambes ce jour-là. Ne touche pas aux jours de sport pour ça.`);
  if (state.muscleMode === 'pro') lines.push(proContextLine(state, today));
  const g = c.mainGoal && c.mainGoal.kind ? c.mainGoal : null;
  const gTxt = x => `${x.text} (type ${x.kind}${x.questId ? `, questId ${x.questId}` : ''}${x.arena ? `, groupe ${x.arena}` : ''}${x.target ? `, cible ${x.target}` : ''}${x.load ? `, à ${x.load} kg` : ''}${x.sport ? `, sport ${x.sport}` : ''}${x.gesture ? `, geste trouvé par ta recherche, exercices PRIORITAIRES déjà en place dans les séances où ils ont leur place : ${(x.gesture.ids || []).join(', ')}` : ''}${Array.isArray(x.questIds) && x.questIds.length ? `, exercices du programme ${x.questIds.join(', ')}` : ''}${x.deadline ? `, pour le ${x.deadline}` : ''})`;
  const ex = Array.isArray(c.goals) ? c.goals.filter(x => x && x.kind) : [];
  lines.push(`Objectifs en plus (4 au plus ; main_goal avec "extra":true) : ${ex.length ? ex.map(gTxt).join(' ; ') : 'aucun'}. L'appli les assemble : exercice visé = dans chaque séance où il a sa place, en premier, avec la forme de séries de l'objectif ; groupe visé = une série de plus ; poids = cardio et profil adaptés.`);
  lines.push(`Objectif principal : ${g ? gTxt(g) : 'aucun'}. Forme des séries : ${c.methodStyle === 'classic' ? 'classique (séries fixes)' : c.methodStyle === 'variety' ? 'variée à sa demande (le coach alterne les formes)' : 'selon les études (séries classiques, dégressives et supersets seulement si la séance est courte, repos-pause pour un objectif de répétitions)'}.`);
  const mem = Array.isArray(c.memory) ? c.memory : [];
  lines.push(`Ce que tu as retenu de la personne : ${mem.length ? mem.map(m => `[${m.id}] ${m.text}`).join(' ; ') : 'rien pour l’instant'}.`);

  // 5.7 : conclusions tirées des relectures de séance : la discussion et la relecture disent la même chose
  if ((c.insights || []).length) lines.push(`Tes conclusions d’entraînement, tirées de tes relectures de ses séances : ${c.insights.map(i => `(${i.at}) ${i.text}`).join(' ; ')}.`);

  try {
    const ov = overview || coachOverview(state, today);
    // 4.59 : séance personnalisée (coach.plan) : c'est elle que la personne voit et fera, pas la séance prévue d'origine
    const pl = c.plan && Array.isArray(c.plan.questIds) && c.plan.questIds.length && c.plan.date >= today ? c.plan : null;
    let custom = null;
    if (pl) { try { custom = coachBuildCustomSession(state, pl.questIds, pl.date, { sets: pl.sets, repeats: pl.repeats, base: pl.base, duo: planDuo(state.coach, pl), targets: pl.targets }); } catch (e) { custom = null; } }
    if ((ov && ov.session && ov.hasExercises) || (custom && custom.exercises.length)) {
      const s = custom && custom.exercises.length ? custom : ov.session;
      lines.push(custom && custom.exercises.length ? `Prochaine séance (PERSONNALISÉE, coach.plan, c'est celle-ci que la personne fera) : ${s.date}${s.estMin ? `, environ ${s.estMin} min` : ''}.` : `Prochaine séance prévue par l'appli${ov.program ? ' (programme de son coach)' : ''} : ${s.date || (ov.first && ov.first.iso) || ''}${s.estMin ? `, environ ${s.estMin} min` : ''}.`);
      s.exercises.forEach(e => {
        const tgt = `${e.sets}x${(e.targetReps || []).join('-')}${e.timed ? ' s' : ''}${e.zones ? ` (zones : ${e.zones.join(', ')})` : ''}${e.kind === 'load' ? ` à ${e.load} kg` : e.kind === 'assisted' ? ` (${assistText(e.assist)})` : ''}`;
        const form = e.plan ? ` — forme : ${e.method} (${e.plan.map(p => `${p.reps}${e.kind === 'load' ? '×' + p.load : ''}`).join(', ')})` : '';
        const sup = e.superset ? ` — superset ${e.superset.id}` : '';
        lines.push(`  · ${e.questId} | ${e.name} : ${tgt}${form}${sup}${e.reason ? ` — pourquoi : ${String(e.reason).slice(0, 220)}` : ''}${e.methodWhy ? ` ${e.methodWhy}` : ''}`);
      });
      if (Array.isArray(s.notes) && s.notes.length) lines.push(`  Remarques de l'appli : ${s.notes.slice(0, 4).join(' ; ')}`);
    } else {
      lines.push('Prochaine séance : aucune (pas encore d’exercice de musculation).');
    }
  } catch { /* le résumé reste utile sans la séance */ }

  if (c.program && Array.isArray(c.program.weeks) && c.program.weeks.length) {
    try {
      const a = analyzeProgram(c.program, state);
      lines.push(`Programme de son coach extérieur${c.program.paused ? ' (en pause)' : ''} : ${a.summary.join(' ')}`);
      if (c.program.takeOver === false) lines.push('Après ce programme, la personne a choisi de continuer sans l’appli (pas de suite proposée, aperçu seulement) : ne lui impose pas de séances ; si elle veut de l’aide pour la suite, dis-lui qu’elle peut l’activer dans la carte du programme.');
    } catch { /* rien */ }
  }

  try {
    const b = coachBalance(state, today);
    const low = b.rows.filter(r => r.status === 'low' || r.status === 'mid').map(r => `${r.arena} (${r.avg} séries/sem.)`);
    if (low.length) lines.push(`Muscles peu travaillés ces 4 dernières semaines (musculation + sport) : ${low.join(', ')}.`);
    const sp = sportLoadLine(state, today);
    if (sp) lines.push(sp + ' Le coach retire déjà une série aux groupes que musculation + sport amènent à leur cible ; tiens-en compte (ex. moins de jambes en plus pour un joueur de volley).');
  } catch { /* rien */ }

  const since = addDaysISO(today, -13);
  const days = new Set();
  (state.quests || []).forEach(q => coachRealEntries(q).forEach(e => { if (e.date >= since) days.add(e.date); }));
  lines.push(`Jours d'entraînement sur les 14 derniers jours : ${days.size}.`);
  lines.push(`Exercices (identifiant | nom | muscle | mesure | objectif | dernières séances) :\n${exercisesText(state)}`);
  // 4.61 : vue LONG TERME (12 semaines, projections des objectifs, 8 semaines à venir)
  try { lines.push(longTermText(state, today)); } catch (e) { /* rien */ }
  return lines.join('\n');
}
