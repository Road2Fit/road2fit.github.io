import { liveId, manualOnly } from '../data/moveLibrary';
import { isTimedCatalog } from '../lib/quests';
import { coachSessionRecap } from '../coach/advice';
import { coachKind, coachRealEntries } from '../coach/settings';
import { computeExerciseTarget } from '../coach/targets';
import { profileOpts } from '../coach/profiles';
import { doable } from '../coach/equipment';
import { painFor } from '../coach/pains';
import { EXERCISE_CATALOG } from '../data/catalog';
import { fineGroupOf } from '../data/muscles';
import { makeQuestFromCatalog } from '../lib/questFactory';
import { calculateStrengthCalories, warmupCalories } from '../lib/calories';
import { warmupSets } from '../coach/warmup';
import { formatDayFr, getTodayISODate, toLocalISODate } from '../lib/dates';
import { isTimedQuest } from '../lib/quests';
import { applyStrengthSession } from '../lib/sessionRecord';
import { guidedOrder } from '../lib/entryOrder';
import { METHODS } from '../coach/methods';
import { MAX_TIMES } from '../coach/pace';
import { measureSession } from '../coach/sessionTiming';
import { LIVE_TYPES, applyLive } from '../coach/liveSession';
import { applyActions } from '../ai/actions';
import { canUnilateral, defaultZones, guessZones, isUnilateral, withZones, zonesOf } from '../lib/unilateral';
import { endSessionStatus, pushSessionStatus } from '../lib/sessionNotify';
import { perfOf } from '../data/perfMeasure';
import { assistsOf, loadsOf, weightedMean } from '../lib/setLoads';
import { playGameSound } from '../lib/sound';
import { useEffect, useRef, useState } from 'react';
import { computeXp, xpNote } from '../lib/xp';

export function useGuidedSession({
  gameState, openLevelUpModal, setGameState, setSelectedDate, setSelectedJournalDay, triggerToast, isLoaded = null,
}) {
  // ---- Coach : séance guidée ----
  const GUIDED_KEY = 'rondoufit_guided_v1';

  const [guided, setGuided] = useState(() => {
    try { const s = localStorage.getItem(GUIDED_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  });

  const [guidedOpen, setGuidedOpen] = useState(false);

  useEffect(() => {
    try {
      if (guided) localStorage.setItem(GUIDED_KEY, JSON.stringify(guided));
      else localStorage.removeItem(GUIDED_KEY);
    } catch (e) {}
  }, [guided]);

  // séance précédente de l'exercice (affichée discrètement sous chaque série : « La dernière fois : … »)
  const prevOf = questId => {
    const q = (gameState.quests || []).find(x => x.id === questId);
    const es = q ? coachRealEntries(q) : [];
    const last = es[es.length - 1];
    if (!last || !Array.isArray(last.setDetails) || !last.setDetails.length) return null;
    const reps = last.setDetails;
    return { date: last.date, reps, ...(Array.isArray(last.setZones) ? { zones: last.setZones } : {}), loads: Array.isArray(last.setLoads) ? last.setLoads : reps.map(() => Number(last.value) || 0), assists: Array.isArray(last.setAssists) ? last.setAssists : reps.map(() => Number(last.assistanceKg) || 0) };
  };

// meilleures performances de l'exercice (pour fêter un record pendant la séance) : 1RM estimé (Epley), répétitions au poids du corps, secondes tenues
  const bestOf = questId => {
    const q = (gameState.quests || []).find(x => x.id === questId);
    const es = q ? coachRealEntries(q) : [];
    if (!es.length) return null;
    let e1rm = 0; let reps = 0; let sec = 0;
    es.forEach(h => (h.setDetails || []).forEach((r, i) => {
      const n = Number(r) || 0;
      const l = Array.isArray(h.setLoads) ? Number(h.setLoads[i]) || 0 : Number(h.value) || 0;
      const as = Array.isArray(h.setAssists) ? Number(h.setAssists[i]) || 0 : Number(h.assistanceKg) || 0;
      if (q.unit === 'kg') e1rm = Math.max(e1rm, l * (1 + n / 30));
      else if (isTimedQuest(q)) sec = Math.max(sec, n);
      else if (as === 0) reps = Math.max(reps, n);
    }));
    return { e1rm, reps, sec };
  };

  const startGuided = session => {
    if (!session || !session.exercises.length) return;
    const data = {};
    session.exercises.forEach(e => { data[e.questId] = dataFor(e); });
    setGuided({
      startedAt: Date.now(),
      templateId: session.templateId,
      items: session.exercises,
      data,
      idx: 0,
      phase: 'run',
      rpe: 7,
      warmup: session.warmup || '',
      programKey: session.program ? session.program.key : null,
      home: !!session.home, // séance exceptionnellement à la maison : remplaçants faisables chez soi
    });
    setGuidedOpen(true);
  };

  // forme de séries (pyramide, dégressive…) : charge, aide et type de chaque série viennent du détail e.plan
  const dataFor = e => {
      const plan = Array.isArray(e.plan) && e.plan.length ? e.plan : null;
      return {
        reps: plan ? plan.map(p => p.reps) : e.targetReps.slice(),
        loads: plan ? plan.map(p => p.load || 0) : e.targetReps.map(() => e.load || 0),     // charge de chaque série (modifiable entre deux séries)
        assists: plan ? plan.map(p => p.assist || 0) : e.targetReps.map(() => e.assist || 0), // aide de chaque série
        kinds: plan ? plan.map(p => p.kind) : null,
        // sauts mesurés (4.52) : hauteur de la caisse / de chute réglée, ou saut mesuré, pour chaque série (cm)
        perfs: e.perf ? (plan || e.targetReps).map((p, i) => (plan && Number(plan[i].perf) > 0 ? Number(plan[i].perf) : e.perf.cm || null)) : null,
        done: (plan || e.targetReps).map(() => false),
        load: e.load || 0,
        assist: e.assist || 0,
        prev: prevOf(e.baseId || e.questId), // 4.59 : 2e passage d'un exercice (« id#2 ») : l'exercice lui-même
        best: bestOf(e.baseId || e.questId),
      };
  };

  // ---- « Machine prise » : changer l'exercice en cours pour un équivalent (même muscle, même façon de mesurer), annulable ----
  const swapChoices = questId => {
    if (!guided) return [];
    const it = guided.items.find(x => x.questId === questId);
    const q = (gameState.quests || []).find(x => x.id === questId);
    if (!it || !q) return [];
    const muscle = fineGroupOf(q);
    const inSession = new Set(guided.items.map(x => x.questId));
    const where = guided.home ? { ...(gameState.coach || {}), place: 'home' } : gameState.coach;
    const mine = (gameState.quests || []).filter(x => x.type === 'strength' && doable(x, where) && x.goalMode !== 'free_mode' && !inSession.has(x.id) && fineGroupOf(x) === muscle && coachKind(x) === coachKind(q) && !!x.timed === !!q.timed && manualOnly(x.catalogId) === manualOnly(q.catalogId))
      .map(x => ({ questId: x.id, name: x.name }));
    const known = new Set((gameState.quests || []).map(x => x.catalogId));
    const fromCatalog = EXERCISE_CATALOG.filter(c => c.type === 'strength' && manualOnly(c.id) === manualOnly(q.catalogId) && isTimedCatalog(c) === !!q.timed && doable(c, where) && !known.has(c.id) && c.unit === q.unit && fineGroupOf({ catalogId: c.id, name: c.name, category: c.category, type: 'strength' }) === muscle)
      .slice(0, Math.max(0, 8 - mine.length))
      .map(c => ({ catalogId: c.id, name: c.name, isNew: true }));
    // zone douloureuse signalée : les exercices qui la sollicitent passent en dernier
    const calm = x => (painFor({ catalogId: x.catalogId || ((gameState.quests || []).find(y => y.id === x.questId) || {}).catalogId, name: x.name }, gameState.coach) ? 1 : 0);
    return [...mine, ...fromCatalog].sort((a, b) => calm(a) - calm(b)).slice(0, 5);
  };
  const swapExercise = (questId, choice) => {
    if (!guided || !choice) return;
    const idx = guided.items.findIndex(x => x.questId === questId);
    if (idx < 0) return;
    const today = getTodayISODate();
    let quest = choice.questId ? (gameState.quests || []).find(x => x.id === choice.questId) : null;
    let added = null;
    if (!quest && choice.catalogId) {
      const c = EXERCISE_CATALOG.find(x => x.id === choice.catalogId);
      if (!c) return;
      quest = makeQuestFromCatalog(c, gameState, today, 'ajouté pendant la séance (machine prise)').quest;
      added = quest.id;
      setGameState(prev => ({ ...prev, quests: [...prev.quests, quest] }));
    }
    if (!quest) return;
    const e = computeExerciseTarget(quest, { ...profileOpts(gameState, today), today });
    const old = guided.items[idx];
    setGuided(prev => {
      const items = prev.items.slice();
      items[idx] = e;
      return { ...prev, items, data: { ...prev.data, [e.questId]: dataFor(e) }, rest: null, swap: { at: idx, item: old, data: prev.data[old.questId], newId: e.questId, added } };
    });
  };
  // 4.63 : le coach pendant la séance : ajouter un exercice (à la fin), appliquer ses propositions
  const addLiveExercise = x => {
    if (!guided || !x) return;
    const today = getTodayISODate();
    let quest = x.questId ? (gameState.quests || []).find(q => q.id === x.questId) : null;
    if (!quest && x.catalogId) {
      const c = EXERCISE_CATALOG.find(z => z.id === x.catalogId);
      if (!c) return;
      quest = makeQuestFromCatalog(c, gameState, today, 'ajouté par le coach pendant la séance').quest;
      setGameState(prev => ({ ...prev, quests: [...prev.quests, quest] }));
    }
    if (!quest || guided.items.some(it => it.questId === quest.id)) return;
    const e = computeExerciseTarget(quest, { ...profileOpts(gameState, today), today });
    if (x.sets || x.reps) {
      const n = x.sets || e.sets;
      e.targetReps = Array.from({ length: n }, (_, i) => x.reps || e.targetReps[Math.min(i, e.targetReps.length - 1)]);
      e.sets = n;
      e.plan = null;
    }
    setGuided(prev => {
      const items = [...prev.items, e];
      const atEnd = prev.phase === 'summary';
      return { ...prev, items, data: { ...prev.data, [e.questId]: dataFor(e) }, ...(atEnd ? { phase: 'run', idx: items.length - 1 } : {}) };
    });
  };
  const applyLiveActions = actions => {
    const today = getTodayISODate();
    const other = (actions || []).filter(a => !LIVE_TYPES.includes(a.type));
    if (other.length) setGameState(prev => applyActions(prev, other, today));
    (actions || []).forEach(a => {
      if (a.type === 'live_swap') swapExercise(a.args.questId, a.args.toQuestId ? { questId: a.args.toQuestId } : { catalogId: a.args.catalogId });
      else if (a.type === 'live_add') addLiveExercise(a.args);
      else if (LIVE_TYPES.includes(a.type)) setGuided(prev => applyLive(prev, a));
    });
  };
  // 4.72 : planche au centre seulement ou aussi sur chaque bras : choisi pendant la séance ou dans le résumé, gardé ensuite
  const setPlankSides = (questId, on) => {
    const today = getTodayISODate();
    const q = (gameState.quests || []).find(x => x.id === questId);
    if (!q || !guided) return;
    const zones = on ? zonesOf({ ...q, zones: q.zones }) || defaultZones(q) : null;
    setGameState(prev => withZones(prev, questId, zones));
    setGuided(prev => {
      const items = prev.items.slice();
      const i = items.findIndex(x => x.questId === questId);
      const dd = i >= 0 ? prev.data[questId] : null;
      if (!dd) return prev;
      const doneCount = dd.done.filter(Boolean).length;
      if (doneCount) {
        // des séries sont déjà faites : on ne change que ce qui est noté, jamais les durées
        const guess = guessZones(doneCount);
        let k = 0;
        items[i] = { ...items[i], zones: on ? dd.done.map(x => (x ? guess[k++] : 'center')) : null };
        return { ...prev, items };
      }
      const e = computeExerciseTarget({ ...q, zones }, { ...profileOpts(gameState, today), today });
      items[i] = { ...items[i], zones: e.zones || null, sets: e.sets, targetReps: e.targetReps, reason: e.reason, manualSets: e.manualSets, plan: null, method: 'straight' };
      return { ...prev, items, data: { ...prev.data, [questId]: { ...dataFor(items[i]), ...(dd.rpe ? { rpe: dd.rpe } : {}) } } };
    });
  };
  const undoSwap = () => {
    if (!guided || !guided.swap) return;
    const sw = guided.swap;
    setGuided(prev => {
      const items = prev.items.slice();
      items[sw.at] = sw.item;
      const data = { ...prev.data, [sw.item.questId]: sw.data };
      delete data[sw.newId];
      return { ...prev, items, data, swap: null, idx: sw.at };
    });
    // exercice créé pour l'occasion et jamais fait : on le retire
    if (sw.added) setGameState(prev => ({ ...prev, quests: prev.quests.filter(q => q.id !== sw.added || coachRealEntries(q).length > 0) }));
  };

  // `opts.date` / `opts.auto` : séance d'un jour passé jamais terminée, enregistrée toute seule à sa date (4.34)
  const handleFinishGuided = (g, opts = {}) => {
    try { window.dispatchEvent(new CustomEvent('rondoufit-rest-stop')); } catch (e) { /* rien */ } // séance finie : plus de repos
    const today = opts.date || getTodayISODate();
    let xpEarned = 0;
    let bossQuest = null;
    let doneEx = 0;
    const newUnlocked = new Set(gameState.unlockedAchievements || []);
    const records = {}; // test de max (4.50) : essai à 1 rep réussi le plus lourd → « Mon max réel »
    // un passage d'un exercice dans la séance (4.59 : un exercice peut revenir, travaillé autrement : « id#2 »…)
    const blockOf = (q, it) => {
      const dd = g.data[it.questId];
      if (!dd) return null;
      const setDetails = dd.reps.map(r => Math.max(0, Number(r) || 0)).filter((r, i) => dd.done[i]);
      if (!setDetails.length) return null;
      const isKg = q.unit === 'kg';
      // charge / aide de chaque série réalisée
      const doneLoads = loadsOf(dd).filter((_, i) => dd.done[i]).map(x => Math.max(0, Number(x) || 0));
      const doneAssists = assistsOf(dd).filter((_, i) => dd.done[i]).map(x => Number(x) || 0); // négatif = lest (4.51 : était ramené à 0)
      // ressenti de cet exercice (1 à 10) ; sinon le ressenti global de la séance
      const exerciseRpe = Math.min(10, Math.max(1, Number(dd.rpe) || g.rpe || 7));
      const avgLoad = isKg && setDetails.reduce((a, r) => a + r, 0) > 0 ? weightedMean(setDetails, doneLoads) : Math.max(...doneLoads, 0);
      const avgAssist = !isKg && it.kind === 'assisted' && setDetails.reduce((a, r) => a + r, 0) > 0 ? weightedMean(setDetails, doneAssists) : (it.kind === 'assisted' ? Math.min(...doneAssists) : 0);
      // échauffement fait (séries cochées) : ajouté aux calories de l'exercice
      const idx = g.items.indexOf(it);
      const warmDone = warmupSets(it, g.items.slice(0, Math.max(0, idx)), dd.load, dd.assist).filter((_, k) => dd.wdone && dd.wdone[k]);
      const warmKcal = warmupCalories({ unit: q.unit, timed: isTimedQuest(q), userWeightKg: gameState.userWeightKg }, warmDone);
      // 4.58 : un côté puis l'autre : chaque côté a ses répétitions (calories des deux côtés ; le détail est gardé)
      const uni = canUnilateral(it) && (dd.uni !== undefined ? !!dd.uni : isUnilateral(it));
      const sideReps = uni ? dd.reps.map((r, i) => (dd.sides && dd.sides[i] ? dd.sides[i] : [Number(r) || 0, Number(r) || 0])).filter((_, i) => dd.done[i]) : null;
      const calories = warmKcal + calculateStrengthCalories({
        unit: q.unit,
        timed: isTimedQuest(q),
        weightKg: isKg ? avgLoad : 0,
        assistanceKg: avgAssist,
        setDetails: sideReps ? sideReps.map(s => s[0] + s[1]) : setDetails,
        rpe: exerciseRpe,
        userWeightKg: gameState.userWeightKg
      });
      return { it, dd, setDetails, isKg, doneLoads, doneAssists, exerciseRpe, sideReps, calories };
    };
    const order = guidedOrder(g);
    // 4.78 : exercice retiré de la liste pendant la séance (doublon, autre appareil) → ses séries vont à l'exercice gardé
    const owner = x => {
      const id = x.baseId || x.questId;
      if (gameState.quests.some(q => q.id === id)) return id;
      const kept = x.catalogId && gameState.quests.find(q => q.catalogId === liveId(x.catalogId));
      return kept ? kept.id : id;
    };
    const updatedQuests = gameState.quests.map(q => {
      const blocks = g.items.filter(x => owner(x) === q.id).map(x => blockOf(q, x)).filter(Boolean);
      if (!blocks.length) return q;
      doneEx++;
      // le premier passage fait est l'entrée de l'exercice (progression, max) ; les autres s'y ajoutent (extraBlocks)
      const [{ it, dd, setDetails, isKg, doneLoads, doneAssists, exerciseRpe, sideReps }, ...more] = blocks;
      const calories = blocks.reduce((t, b) => t + b.calories, 0);
      const extra = more.map(b => ({
        label: (METHODS[b.it.method] || METHODS.straight).label, method: b.it.method || 'straight', setDetails: b.setDetails,
        ...(b.isKg ? { loads: b.doneLoads } : b.it.kind === 'assisted' ? { assists: b.doneAssists } : {}),
        ...(Array.isArray(b.dd.kinds) ? { kinds: b.dd.reps.map((_, i) => b.dd.kinds[i] || 'work').filter((_, i) => b.dd.done[i]) } : {}),
        ...(b.sideReps ? { sideReps: b.sideReps } : {}),
        ...(b.it.method === 'iso_hold' && Array.isArray(b.it.plan) && b.it.plan[0] && b.it.plan[0].hold ? { holdSec: b.it.plan[0].hold } : {}),
      }));
      if (it.method === 'max_test' && (it.maxMode === '1rm' || it.maxMode === 'lest')) {
        // essai à 1 rep réussi le plus lourd (charge, ou lest pour un exercice au poids du corps)
        // 4.58.1 : un essai fait à plusieurs reps n'est pas un 1RM (la séance l'estime avec ses vraies reps)
        const lds = isKg ? loadsOf(dd) : assistsOf(dd).map(a => -(Number(a) || 0));
        const top = dd.reps.reduce((m, r, i) => (dd.done[i] && Number(r) === 1 && (!dd.kinds || dd.kinds[i] === 'max') ? Math.max(m, Number(lds[i]) || 0) : m), 0);
        if (top > 0) records[q.id] = isKg ? { kg: top } : { extraKg: top };
      }
      // saut mesuré : la plus haute (ou la plus longue) valeur des séries réussies
      const perfDone = Array.isArray(dd.perfs) ? Math.max(0, ...dd.perfs.filter((v, i) => dd.done[i] && Number(dd.reps[i]) >= 1).map(v => Number(v) || 0)) : 0;
      const r = applyStrengthSession(q, {
        date: today,
        setDetails,
        loads: isKg ? doneLoads : null,
        assists: !isKg && it.kind === 'assisted' && !perfOf(q) ? doneAssists : null,
        rpe: exerciseRpe,
        rpeSet: !!(Number(dd.rpe) || Number(g.rpe)),
        calories,
        guidedLabel: g.templateId || '',
        method: it.method && it.method !== 'straight' ? it.method : null,
        kinds: Array.isArray(dd.kinds) ? dd.reps.map((_, i) => dd.kinds[i] || 'work').filter((_, i) => dd.done[i]) : null,
        perf: perfDone || null,
        sides: sideReps,
        zones: Array.isArray(it.zones) ? dd.reps.map((_, i) => it.zones[i] || null).filter((_, i) => dd.done[i]) : null,
        extra,
        at: order[q.id] || order[it.baseId || it.questId],
      });
      xpEarned += r.xp;
      r.unlocked.forEach(u => newUnlocked.add(u));
      if (r.bossDefeated && !bossQuest) bossQuest = r.quest;
      // choix fait pendant la séance (« Une main puis l'autre ») : gardé pour les séances suivantes
      const uniSet = blocks.find(b => b.dd.uni !== undefined && !b.it.baseId);
      return uniSet ? { ...r.quest, unilateral: !!uniSet.dd.uni } : r.quest;
    });
    if (doneEx === 0 && Object.values(g.data || {}).some(d => d && Array.isArray(d.done) && d.done.some(Boolean))) {
      triggerToast('Séance pas encore enregistrée', 'Ses exercices ne sont plus dans ta liste : elle est gardée ici, rien n’est effacé.', 0, '⚠️');
      return;
    }
    if (doneEx === 0) {
      setGuided(null); setGuidedOpen(false);
      triggerToast('Séance vide', 'Aucune série validée : rien n’a été enregistré.', 0, 'ℹ️');
      return;
    }
    let timing = null;
    try { timing = measureSession(g, today); } catch (e) { /* mesure impossible : séance enregistrée quand même */ }
    newUnlocked.add('first_blood');
    const award = computeXp(gameState, xpEarned, today, 'session');
    setGameState(prev => ({
      ...prev,
      ...computeXp(prev, xpEarned, today, 'session').patch,
      unlockedAchievements: Array.from(new Set([...(prev.unlockedAchievements || []), ...newUnlocked])),
      quests: updatedQuests,
      ...(timing ? { sessionTimes: [...(prev.sessionTimes || []).filter(x => x.id !== timing.id), timing].slice(-MAX_TIMES) } : {}),
      ...(Object.keys(records).length ? { maxRecords: Object.entries(records).reduce((m, [id, rec]) => { const k = rec.kg !== undefined ? 'kg' : 'extraKg'; return m[id] && Number(m[id][k]) >= rec[k] ? m : { ...m, [id]: { ...rec, date: today } }; }, { ...(prev.maxRecords || {}) }) } : {}),
    }));
    setSelectedDate(today);
    setSelectedJournalDay(today);
    setGameState(prev => { const cs = prev.coach; return cs && cs.plan && cs.plan.date <= today ? { ...prev, coach: { ...cs, plan: null } } : prev; });
    // séance du programme de ton coach : marquée comme faite, la suivante prend sa place
    if (g.programKey) setGameState(prev => { const cs = prev.coach || {}; return cs.program ? { ...prev, coach: { ...cs, program: { ...cs.program, log: { ...(cs.program.log || {}), [g.programKey]: today } } } } : prev; });
    setGuided(null);
    setGuidedOpen(false);
    if (opts.auto) {
      triggerToast(`Séance du ${formatDayFr(today)} enregistrée`, `Tu ne l’avais pas terminée : les ${doneEx} exercice(s) faits sont enregistrés.` + xpNote(award), award.gained, '🎵');
      return;
    }
    playGameSound(bossQuest ? 'boss' : 'xp', gameState.soundEnabled);
    triggerToast('Séance guidée terminée !', `${doneEx} exercice(s) enregistré(s)` + xpNote(award), award.gained, bossQuest ? '👑' : '🎵');
    try { setRecap({ ...coachSessionRecap(gameState.quests, updatedQuests, g, today, award.gained, gameState), timing }); } catch (err) {}
    if (bossQuest) openLevelUpModal(bossQuest);
  };

  // 4.51.2 : notification de suivi de séance (lib/sessionNotify.js) : état envoyé au service worker à chaque changement,
  // toutes les 15 s et au retour sur l'appli (pour la retirer) ; séance finie ou abandonnée → retirée
  const guidedRef = useRef(guided);
  guidedRef.current = guided;
  const live = !!(guided && guided.startedAt && guided.phase !== 'summary');
  useEffect(() => {
    if (live) pushSessionStatus(guided);
  }, [guided, live]);
  useEffect(() => {
    if (!live) { endSessionStatus(); return undefined; }
    const tick = () => { if (guidedRef.current) pushSessionStatus(guidedRef.current); };
    const timer = setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [live]);

  const [recap, setRecap] = useState(null);

  // 4.34 (bug vu chez un ami : séance faite mais invisible pour ses amis et absente de son compte) : une séance guidée
  // n'est enregistrée qu'avec « Enregistrer la séance » ; sinon elle reste seulement sur le téléphone. Si elle date d'un
  // jour passé et qu'au moins une série est faite, on l'enregistre toute seule à sa date (après lecture de la sauvegarde en ligne).
  const finishRef = useRef(handleFinishGuided);
  finishRef.current = handleFinishGuided;
  useEffect(() => {
    if (!guided || !guided.startedAt || !(gameState.quests || []).length) return undefined;
    const day = toLocalISODate(new Date(guided.startedAt));
    if (!(day < getTodayISODate())) return undefined;
    const anyDone = Object.values(guided.data || {}).some(dd => dd && Array.isArray(dd.done) && dd.done.some(Boolean));
    let t = null;
    const run = () => {
      if (isLoaded && isLoaded.current === false) { t = setTimeout(run, 1500); return; }
      if (anyDone) finishRef.current(guided, { date: day, auto: true });
      else { setGuided(null); setGuidedOpen(false); } // commencée un autre jour sans aucune série : on la retire
    };
    t = setTimeout(run, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guided && guided.startedAt, (gameState.quests || []).length > 0]);

  return { guided, setGuided, guidedOpen, setGuidedOpen, startGuided, handleFinishGuided, recap, setRecap, swapChoices, swapExercise, undoSwap, applyLiveActions, setPlankSides };
}
