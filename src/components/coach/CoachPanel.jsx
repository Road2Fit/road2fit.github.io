import { smallScreenHeight } from '../../lib/smallScreen';
import { pressHero } from '../../lib/heroPress';
import { hasSides } from '../../lib/unilateral';
import { Art } from '../Art';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { coachBalance, coachDayAdvice, coachEta, coachMissed, coachMissedSession, coachNutrition, coachOverview, coachPlateau, coachStrengthTrend, coachTrainingWeeks, coachWeekActivity, coachWeightPace } from '../../coach/advice';
import { sessionFocus } from '../../coach/focus';
import { coachDayInfo, coachPlanWeek, coachSlotFor } from '../../coach/planning';
import { coachRateSession } from '../../coach/rating';
import { applyChanges, selfReview, teach } from '../../coach/review';
import { addLessons, switchLessons } from '../../coach/lessons';
import { useSessionReview } from '../../hooks/useSessionReview';
import { planDuo } from '../../coach/duo';
import { coachBuildCustomSession, coachBuildPlanned, keepSession, reviewAllowed } from '../../coach/sessions';
import { dayStylesOf, exStylesOf, setExStyle } from '../../coach/contraction';
import { COACH_ARENAS, coachDow, coachRealEntries, coachRound, coachStep, getCoachSettings } from '../../coach/settings';
import { profileOpts } from '../../coach/profiles';
import { computeExerciseTarget } from '../../coach/targets';

import { addDaysISO, formatDayFr, getTodayISODate, getWeekStart } from '../../lib/dates';
import { evaluateQuestProgress } from '../../lib/progress';
import { CoachAdvice } from './CoachAdvice';
import { CoachBalance } from './CoachBalance';
import { CoachCycle } from './CoachCycle';
import { CoachProfile } from './CoachProfile';
import { CoachHeader } from './CoachHeader';
import { DuoNotice } from '../DuoCards';
import { CoachNextSession } from './CoachNextSession';
import { CoachProgram } from './CoachProgram';
import { CoachChat } from './CoachChat';
import { CoachGoal } from './CoachGoal';
import { customFromSets } from '../../coach/methods';
import { CoachExperience } from './CoachExperience';
import { CoachPlace, EquipNotice } from './CoachPlace';
import { homeDaysOf, isHomeDay } from '../../coach/equipment';
import { CoachPains } from './CoachPains';
import { CoachPlyo } from './CoachPlyo';
import { CoachReminders, useSessionReminder } from './CoachReminders';
import { CoachPast } from './CoachPast';
import { programSession, programCoachOff } from '../../coach/program';
import { CoachLongTerm } from './CoachLongTerm';
import { CoachObjectives } from './CoachObjectives';
import { CoachSettings } from './CoachSettings';
import { CoachSources } from './CoachSources';
import { ArmInvite, CoachVolley } from './CoachVolley';
import { CoachWeek } from './CoachWeek';
import { CoachWeightHealth } from './CoachWeightHealth';
import { CoachBody } from './CoachBody';
import { sportInfo } from '../../data/sports';
import { arenaOf, fineGroupOf, secondGroupOf } from '../../data/muscles';
import { HeroBody, HeroNames } from './HeroBody';
import { muscleNames } from '../../coach/muscleNames';
import { applyCardioSession, cardioPlanWeek, heartBalance } from '../../coach/cardio';
import { CardioInvite, CoachCardio, CoachHeart } from './CoachCardio';
import { CardioSession, CardioSummary, savedCardioRun } from './CardioSession';
import { EXERCISE_CATALOG } from '../../data/catalog';
import { calculateCardioCalories } from '../../lib/calories';
import { computeXp } from '../../lib/xp';
import { playGameSound } from '../../lib/sound';
import { perfOf } from '../../data/perfMeasure';

// muscles allumés dans le grand rond pour une séance de cardio : le cœur, plus les jambes (et le dos au rameur)
/** Muscles d'une séance pour le personnage (4.80) : principaux, puis ceux qui aident. */
export const bodyOf = (exercises, state) => {
  const qs = (exercises || []).map(e => (e.questId ? (state.quests || []).find(x => x.id === (e.baseId || e.questId)) : e)).filter(Boolean);
  const main = [...new Set([...qs.map(fineGroupOf), ...((exercises || []).some(e => hasSides(e.zones)) ? ['Obliques'] : [])])];
  return { main, second: [...new Set(qs.map(secondGroupOf))].filter(m => m && !main.includes(m)) };
};
const cardioWorked = s => ['Cœur', 'Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Mollets', 'Jambes', ...(s.kind === 'rower' ? ['Dos'] : [])];

const COACH_PAGES = [['seance', 'Séance', 'dumbbell'], ['semaine', 'Semaine', 'calendar'], ['objectifs', 'Objectifs', 'target'], ['equilibre', 'Équilibre', 'scale'], ['reglages', 'Réglages', 'gear']];

export function CoachPanel({
  gameState, setGameState, onStartGuided, onOpenLevelUp, onAddExercise, onQuickCardio, onGoTab,
  guidedActive, onResumeGuided, onClaimWeekly, duo = null, setGameStateAuto = null, isLoaded = null,
}) {
  // page du Coach ; une autre partie de l'appli peut en demander une (événement rondoufit-coach-page, ex. « Équilibre » depuis le profil)
  const [page, setPage] = useState(() => { const p = typeof window !== 'undefined' && window.__r2fCoachPage; if (p) window.__r2fCoachPage = null; return p || 'seance'; });
  useEffect(() => {
    const h = e => { if (e.detail) { window.__r2fCoachPage = null; setPage(e.detail); } };
    window.addEventListener('rondoufit-coach-page', h);
    return () => window.removeEventListener('rondoufit-coach-page', h);
  }, []);
  const today = getTodayISODate();
  const coach = getCoachSettings(gameState);
  const hasGoal = !!(coach.mainGoal && coach.mainGoal.kind);
  const [showSources, setShowSources] = useState(false);
  // grand rond : toucher le bouton noir fait réagir tout le rond, puis la séance s'ouvre (le temps de voir l'animation)
  // le grand rond occupe le haut de l'écran : sa zone grandit jusqu'à ce que seul le titre « Prochaine séance » dépasse en bas
  // ⚠️ Hauteur d'écran FIGÉE au doigt (`svh` = barre d'adresse affichée, lib/smallScreen.js) : sur téléphone la barre d'adresse se cache au premier défilement,
  // la hauteur change et la zone se recalculait → les menus s'écartaient du rond avant que la page défile.
  // ⚠️ Position du titre mesurée par rapport au HAUT DU CORPS de la page, pas avec window.scrollY : quand une fenêtre est
  // ouverte, lib/scrollLock.js fige le corps (position fixe, décalé vers le haut) et scrollY vaut 0 → l'ancienne mesure
  // croyait le titre tout en haut et gonflait la zone (rond isolé au milieu d'un grand vide, surtout vu sur PC).
  // Sur ordinateur (pas d'écran tactile), la hauteur suit la fenêtre (pas de barre d'adresse qui bouge).
  useLayoutEffect(() => {
    const touch = (() => { try { return window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
    // Page Séance sans défiler : la MISE EN PAGE place le rond (styles.css : .seance-page en colonne, la zone du rond prend
    // la place qui reste, le rond = min(largeur, hauteur de sa zone) grâce aux unités de conteneur). Ici on ne fait que donner
    // à la page sa hauteur minimale = écran − ce qui est au-dessus − ce qui est en dessous (barres fixes, marges), mesurés
    // en positions de mise en page (offsetTop / offsetHeight) : les animations d'arrivée (transform) ne faussent rien,
    // donc rien ne bouge après coup.
    const fit = () => {
      const page = document.querySelector('.seance-page');
      const vh = touch ? smallScreenHeight() : window.innerHeight;
      const nav = document.querySelector('nav[aria-label="Navigation"]');
      const navH0 = nav && getComputedStyle(nav).position === 'fixed' ? nav.offsetHeight : 0;
      document.documentElement.style.setProperty('--bnav-h', `${Math.round(navH0)}px`);
      if (!page) return;
      const bar = document.querySelector('.coach-tabs');
      const fixedH = navH0 + (bar && getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight : 0);
      let top = 0;
      for (let e = page; e && e !== document.body; e = e.offsetParent) top += e.offsetTop;
      // sous la page : marges basses des parents et éléments qui suivent (dans le flux)
      let below = 0;
      for (let e = page; e && e.parentElement && e !== document.body; e = e.parentElement) {
        const pcs = getComputedStyle(e.parentElement);
        below += parseFloat(pcs.paddingBottom) || 0;
        for (let n = e.nextElementSibling; n; n = n.nextElementSibling) {
          const ncs = getComputedStyle(n);
          if (ncs.position === 'fixed' || ncs.position === 'absolute' || ncs.display === 'none') continue;
          below += n.offsetHeight + (parseFloat(ncs.marginTop) || 0) + (parseFloat(ncs.marginBottom) || 0);
        }
      }
      // la page descend jusqu'aux barres fixes du bas (« Parle à ton coach » collé à la barre des onglets du Coach) ;
      // la marge basse prévue en dessous (plus grande que les barres) est compensée par une marge négative : pas de défilement
      // grand écran : le micro et le « + » sont à côté de la page, pas dessous → le rond profite aussi de la marge du bas
      let reserve = fixedH ? fixedH + 4 : window.innerWidth >= 1240 ? 24 : Math.max(below, 8);
      // téléphone (4.14.3, demande de Gabin) : « Parle à ton coach » centré entre le micro et le « + », et le même écart
      // au-dessus du premier encadré (sous l'en-tête) que sous « Parle à ton coach » (au-dessus des onglets) : symétrique
      // autour du grand rond. Le micro et le « + » sont fixes : leurs positions à l'écran servent de repère.
      let padTop = 0;
      const chat = page.querySelector('[data-testid="coach-chat-open"]');
      const plus = document.querySelector('button[aria-label="Ajouter"]');
      const mic = document.querySelector('[data-testid="fab-voice"]');
      const header = document.querySelector('header');
      if (fixedH && chat && plus && mic) {
        const mid = (mic.getBoundingClientRect().bottom + plus.getBoundingClientRect().top) / 2;
        const chatBottom = mid + chat.offsetHeight / 2;
        const gap = Math.max(4, Math.round(window.innerHeight - fixedH - chatBottom)); // écart sous « Parle à ton coach »
        reserve = fixedH + gap;
        if (header) {
          let hb = header.offsetHeight;
          for (let e = header; e && e !== document.body; e = e.offsetParent) hb += e.offsetTop;
          padTop = Math.max(0, gap - (top - hb)); // compléter l'écart en haut jusqu'au même écart
        }
      }
      page.style.paddingTop = padTop ? `${padTop}px` : '';
      const h = Math.round(vh - top - reserve);
      const extra = Math.round(below - reserve);
      page.style.minHeight = h > 0 ? `${h}px` : '';
      page.style.marginBottom = h > 0 && extra > 0 ? `-${extra}px` : '';
    };
    fit();
    const height = () => (touch ? smallScreenHeight() : window.innerHeight);
    let w = window.innerWidth, h = height();
    const onResize = () => { if (window.innerWidth !== w || height() !== h) { w = window.innerWidth; h = height(); fit(); } };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });
  const heroGo = (e, fn) => pressHero(e.currentTarget.closest('.hero-round'), fn); // le rond s'enfonce, rebondit, puis l'écran s'ouvre
  const [matchInput, setMatchInput] = useState('');
  const [serie, setSerie] = useState({ dow: 0, from: today, to: addDaysISO(today, 364) });
  const [addSel, setAddSel] = useState('');
  const [extraVolleyInput, setExtraVolleyInput] = useState('');
  const [shortMode, setShortMode] = useState(false);
  const [swapFor, setSwapFor] = useState(null);

  const ov = useMemo(() => coachOverview(gameState, today, { minutes: shortMode ? 40 : undefined }), [gameState.quests, gameState.coach, gameState.userWeightKg, today, shortMode]);
  const advice = useMemo(() => coachDayAdvice(gameState, today), [gameState.coach, today]);
  const missedSession = useMemo(() => coachMissedSession(gameState, today), [gameState.quests, gameState.coach, today]);
  const missedMsgs = useMemo(() => coachMissed(gameState, today), [gameState.quests, gameState.coach, today]);
  const strengthTrend = useMemo(() => coachStrengthTrend(gameState, today), [gameState.quests, today]);
  const nutrition = useMemo(() => coachNutrition(gameState, today), [gameState.quests, gameState.coach, gameState.weightHistory, gameState.targetWeightKg, gameState.userWeightKg, today]);
  const balance = useMemo(() => coachBalance(gameState, today), [gameState.quests, today]);
  const pace = useMemo(() => coachWeightPace(gameState, today), [gameState.weightHistory, gameState.targetWeightKg, gameState.userWeightKg, today]);
  const activity = useMemo(() => coachWeekActivity(gameState, getWeekStart(today)), [gameState.quests, today]);
  const trainingWeeks = useMemo(() => coachTrainingWeeks(gameState, today), [gameState.quests, today]);
  const questRows = useMemo(
    () =>
      (gameState.quests || [])
        .filter(q => q.type === 'strength' && q.goalMode !== 'free_mode')
        .map(q => ({
          q,
          arena: arenaOf(q),
          target: computeExerciseTarget(q, { ...profileOpts(gameState, today), today }),
          progress: evaluateQuestProgress(q).percent,
          plateau: coachPlateau(q),
          eta: coachEta(q, today)
        }))
        .sort((a, b) => COACH_ARENAS.indexOf(a.arena) - COACH_ARENAS.indexOf(b.arena)),
    [gameState.quests, today]
  );

  useSessionReminder(gameState); // rappel le jour de la séance : dates tenues à jour pour le service worker
  const updateCoach = patch =>
    setGameState(prev => ({ ...prev, coach: { ...getCoachSettings(prev), ...patch } }));
  const toggleMatch = iso => {
    const set = new Set(coach.matchDates || []);
    if (set.has(iso)) set.delete(iso); else set.add(iso);
    updateCoach({ matchDates: Array.from(set).sort() });
  };
  const toggleVolleyDay = dow => {
    const set = new Set(coach.volleyDays || []);
    if (set.has(dow)) set.delete(dow); else set.add(dow);
    updateCoach({ volleyDays: Array.from(set).sort() });
  };

  const weekStart0 = getWeekStart(today);
  const upcomingGym = [];
  for (let i = 0; i < 21 && upcomingGym.length < 12; i++) {
    const d = addDaysISO(today, i);
    if (coachSlotFor(coach, d)) upcomingGym.push(d);
  }
  const toggleGymSkip = d => {
    const set = new Set(coach.gymSkips || []);
    if (set.has(d)) set.delete(d); else set.add(d);
    updateCoach({ gymSkips: Array.from(set).sort() });
  };
  const upcomingVolley = [];
  for (let i = 0; i < 28 && upcomingVolley.length < 12; i++) {
    const d = addDaysISO(today, i);
    if ((coach.volleyDays || []).includes(coachDow(d))) upcomingVolley.push(d);
  }
  const toggleVolleySkip = d => {
    const set = new Set(coach.volleySkips || []);
    if (set.has(d)) set.delete(d); else set.add(d);
    updateCoach({ volleySkips: Array.from(set).sort() });
  };
  const matchList = (coach.matchDates || []).filter(d => d >= today).slice().sort();
  const addMatches = list => {
    const set = new Set(coach.matchDates || []);
    list.forEach(d => set.add(d));
    updateCoach({ matchDates: Array.from(set).sort() });
  };
  const addSeries = () => {
    const out = [];
    let d = serie.from;
    let guard = 0;
    while (d && serie.to && d <= serie.to && guard++ < 800) {
      if (coachDow(d) === Number(serie.dow)) out.push(d);
      d = addDaysISO(d, 1);
    }
    addMatches(out);
  };

  const first = ov.first;
  // CARDIO : séances de la semaine placées autour de la muscu (coach/cardio.js) ; le cœur suivi comme un muscle
  const cardioWeeks = useMemo(() => ov.weeks.map(w => cardioPlanWeek(gameState, w.weekStart, today, w.days.filter(d => d.gym).map(d => d.iso))), [ov, gameState.coach, gameState.quests, today]);
  const cardioToday = cardioWeeks[0].sessions.find(x => x.iso === today) || null;
  const cardioNext = cardioWeeks.flatMap(w => w.sessions).find(x => x.iso >= today) || null;
  const heart = useMemo(() => heartBalance(gameState, today), [gameState.quests, gameState.coach, today]);
  const [sheet, setSheet] = useState(null);
  // téléphone : la barre des pages du Coach est fixée en bas. Elle est rendue directement dans <body> : l'animation
  // d'arrivée de l'onglet (transform) faisait sinon flotter la barre au milieu de l'écran le temps de l'animation.
  const phoneQ = () => { try { return window.matchMedia('(max-width: 767px)').matches; } catch (e) { return false; } };
  const [isPhone, setIsPhone] = useState(phoneQ);
  useEffect(() => {
    let mq = null;
    try { mq = window.matchMedia('(max-width: 767px)'); } catch (e) { return undefined; }
    const on = () => setIsPhone(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', on); else if (mq.removeListener) mq.removeListener(on); };
  }, []);
  const [sheetTop, setSheetTop] = useState(0); // bas de l'encadré « Séance » : la fenêtre commence dessous // fenêtre ouverte sur la page Séance : 'next' | 'goal' | 'program'
  const nextPadRef = useRef(null);
  const nextBoxRef = useRef(null);
  // fenêtre de la séance : commence sous l'encadré « Séance » (le retoucher la referme), mais remonte si besoin pour que
  // tout tienne dans l'écran : on ne défile que si la séance est vraiment plus haute que l'écran (détails ouverts…)
  useLayoutEffect(() => {
    const pad = nextPadRef.current;
    const box = nextBoxRef.current;
    if (!pad || !box || sheet !== 'next') return undefined;
    const place = () => {
      const want = sheetTop ? sheetTop + 52 : 56;
      const fit = window.innerHeight - box.offsetHeight - 8; // pb-2
      pad.style.paddingTop = `${Math.round(Math.max(56, Math.min(want, fit)))}px`;
    };
    place();
    let ro = null;
    try { ro = new ResizeObserver(place); ro.observe(box); } catch (e) { /* vieux navigateur */ }
    window.addEventListener('resize', place);
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', place); };
  }, [sheet, sheetTop]);
  const [cardioPeek, setCardioPeek] = useState(null); // résumé d'une séance de cardio avant de la lancer
  const [cardioRun, setCardioRun] = useState(() => { const r = savedCardioRun(); return r && r.session ? { session: r.session } : null; });
  const [cardioMsg, setCardioMsg] = useState('');
  const saveCardio = (session, res) => {
    const r = applyCardioSession(gameState, session, { ...res, date: today, catalog: EXERCISE_CATALOG, calc: calculateCardioCalories });
    const kcal = r.entry ? r.entry.calories : 0;
    setGameState(prev => {
      const r2 = applyCardioSession(prev, session, { ...res, date: today, catalog: EXERCISE_CATALOG, calc: calculateCardioCalories });
      return { ...r2.state, ...computeXp(prev, 85 + Math.round(kcal * 0.15), today, 'session').patch };
    });
    playGameSound('xp', gameState.soundEnabled !== false);
    setCardioRun(null);
    setCardioMsg(`Cardio enregistré : ${kcal} kcal, ajoutées aux calories du jour.`);
  };
  const plannedMap = {};
  ov.plannedAll.forEach(p => { plannedMap[p.iso] = p; });
  const w0 = ov.weeks[0];
  const plan = coach.plan && Array.isArray(coach.plan.questIds) && coach.plan.date >= today ? coach.plan : null;
  const tiredToday = !!(coach.readiness && coach.readiness.date === today && coach.readiness.level === 'low');
  const planWeek = useMemo(() => (plan ? coachPlanWeek(gameState, getWeekStart(plan.date), today) : null), [gameState.quests, gameState.coach]);
  const customSession = useMemo(
    () => (plan ? coachBuildCustomSession(gameState, plan.questIds, plan.date, { dayStyle: dayStylesOf(coach, plan.date), exStyles: exStylesOf(coach, plan.date), deload: planWeek.deload, matchWeek: planWeek.matchInWeek, sets: plan.sets, repeats: plan.repeats, base: plan.base, duo: planDuo(coach, plan), targets: plan.targets, tired: tiredToday && plan.date === today }) : null),
    [gameState.quests, gameState.coach]
  );
  const shownSession = plan ? customSession : ov.session;
  const shownDate = plan ? plan.date : first ? first.iso : today;
  const rating = useMemo(
    () => (shownSession && (plan || ov.hasExercises) ? coachRateSession(gameState, shownSession) : null),
    [gameState.quests, gameState.coach, shownSession && shownSession.date, shownSession && shownSession.exercises.map(e => `${e.questId}:${e.sets}:${e.targetReps[0]}:${e.load}`).join(',')]
  );
  // « Non, je continue sans l'appli » : la suite du programme n'est montrée qu'en aperçu
  const coachOff = !plan && programCoachOff(gameState, ov.program);
  const sessionToStart = coachOff ? null : (() => {
    if (plan) {
      if (!plan.questIds.length) return null;
      return coachBuildCustomSession(gameState, plan.questIds, today, { dayStyle: dayStylesOf(coach, plan.date), exStyles: exStylesOf(coach, plan.date), deload: w0.deload, matchWeek: w0.matchInWeek, sets: plan.sets, repeats: plan.repeats, base: plan.base, duo: planDuo(coach, plan), targets: plan.targets, tired: tiredToday });
    }
    if (!first || !ov.hasExercises) return null;
    if (first.iso === today) return ov.session;
    if (ov.program) return programSession(gameState, { ...ov.program, date: today }); // séance du programme faite en avance
    // séance faite en avance : si elle était prévue exceptionnellement à la maison, aujourd'hui aussi
    const early = isHomeDay(coach, first.iso) ? { ...gameState, coach: { ...coach, homeDays: [...homeDaysOf(coach), today] } } : gameState;
    return coachBuildPlanned(early, first, coachDayInfo(today, coach), { deload: w0.deload, matchWeek: w0.matchInWeek, tired: tiredToday, minutes: shortMode ? 40 : undefined });
  })();
  // 5.7 : relecture critique. Séance du coach : corrigée avant d'être montrée. Séance modifiée par la personne : corrections
  // seulement PROPOSÉES (règle 5.5.1 : rien ne change tout seul).
  const reviewCtx = shownSession ? { iso: shownSession.date || shownDate, light: !!shownSession.light, deload: !!shownSession.light, matchWeek: !!(planWeek && planWeek.matchInWeek), exStyles: exStylesOf(coach, shownDate), allowed: reviewAllowed(gameState, shownDate, coachDayInfo(shownDate, coach), shownSession) } : {};
  // (séance de 40 min ou de fatigue : choix du moment, pas de demande ; la relecture de la séance normale est gardée)
  const ai = useSessionReview({ gameState, setGameState, setGameStateAuto, isLoaded, ctx: reviewCtx, session: shownSession, plan, today, open: sheet === 'next', busy: guidedActive || coachOff || !!ov.program || shortMode || tiredToday });
  const reviewUi = useMemo(() => {
    if (!shownSession || !shownSession.exercises.length || coachOff || shownSession.duo || shownSession.maxTest || (ov.program && !plan)) return null;
    const exStyles = exStylesOf(coach, shownDate);
    const own = selfReview(gameState, shownSession, { exStyles });
    if (!plan) {
      const r = shownSession.review || { own: [], ai: [] };
      const off = !!(ai.saved && ai.saved.off);
      return { proposal: false, off, changes: [...r.own, ...r.ai], toggle: !!(ai.saved && ai.saved.changes.length), after: shownSession.exercises, done: ai.saved || r.own.length ? { n: r.own.length + r.ai.length } : null,
        review: ai.saved || { points: own.points.filter(p => p.level !== 'warn'), ideas: own.ideas } };
    }
    const res = applyChanges(gameState, shownSession, ai.manual ? ai.manual.changes : own.changes, reviewCtx);
    return { proposal: true, changes: res.applied, after: res.session.exercises, result: res.session, done: null, review: ai.manual || { points: own.points.filter(p => p.level !== 'warn'), ideas: own.ideas } };
  }, [gameState.quests, gameState.coach, ai.manual, shownSession]);
  const applyReview = () => setGameState(prev => {
    const cs = getCoachSettings(prev);
    if (!cs.plan || !reviewUi || !reviewUi.result) return prev;
    // 5.8 : corrections du coach IA acceptées par la personne : l'appli les retient pour la suite
    const rules = ai.manual && !ai.manual.blocked ? teach(prev, shownSession, reviewUi.changes, { iso: shownDate, today, own: true, matchWeek: reviewCtx.matchWeek }) : [];
    return { ...prev, coach: addLessons({ ...cs, plan: { ...cs.plan, questIds: reviewUi.result.exercises.filter(e => !e.repeat).map(e => e.questId), ...keepSession(prev, reviewUi.result) } }, rules, today) };
  });
  const toggleReview = () => setGameState(prev => {
    const cs = getCoachSettings(prev);
    const k = shownSession.review.key;
    const r = (cs.reviews || {})[k];
    return r ? { ...prev, coach: switchLessons({ ...cs, reviews: { ...cs.reviews, [k]: { ...r, off: !r.off } } }, k, !r.off) } : prev;
  });
  const muscuToday = !coachOff && !!(shownSession && shownSession.exercises.length > 0 && sessionToStart && sessionToStart.exercises.length > 0 && shownDate === today);
  // Édition du plan personnalisé (mises à jour fonctionnelles pour éviter les écrasements)
  const patchPlan = fn =>
    setGameState(prev => {
      const cs = getCoachSettings(prev);
      const pl = cs.plan || { date: today, questIds: [] };
      return { ...prev, coach: { ...cs, plan: fn(pl) } };
    });
  const startCustom = () => {
    const ids = ov.session ? ov.session.exercises.map(e => e.questId) : [];
    // 4.60.6 (Gabin : « personnaliser la séance a changé mes sauts ») : elle part EXACTEMENT de la séance proposée
    updateCoach({ plan: { date: first ? first.iso : today, questIds: ids, ...keepSession(gameState, ov.session) }, planBackup: null });
  };
  const planAdd = ids => patchPlan(pl => ({ ...pl, questIds: [...pl.questIds, ...ids.filter(i => i && !pl.questIds.includes(i))] }));
  // 4.59 : « id#k » = k-ième passage d'un exercice (plan.repeats) : seul ce passage part ; retirer l'exercice retire aussi ses passages
  const planRemove = id => patchPlan(pl => {
    const [base, k] = String(id).split('#');
    const reps = Array.isArray(pl.repeats) ? pl.repeats : [];
    if (k) { let n = 1; return { ...pl, repeats: reps.filter(r => r.questId !== base || ++n !== Number(k)) }; }
    return { ...pl, questIds: pl.questIds.filter(x => x !== id), repeats: reps.filter(r => r.questId !== id) };
  });
  // 5.6 : nouvel ordre (exercices attrapés par leur poignée) ; un exercice absent de la liste montrée reste à la fin
  const planOrder = ids => patchPlan(pl => ({ ...pl, questIds: [...ids.filter(i => pl.questIds.includes(i)), ...pl.questIds.filter(i => !ids.includes(i))] }));
  const doSwap = (oldId, newId) => {
    if (!newId || !shownSession) return;
    const ids = shownSession.exercises.map(e => e.questId);
    // séance pas encore personnalisée : tout le reste est gardé tel quel (4.98.1 : l'échange recalculait les autres exercices)
    const kept = plan ? {} : keepSession(gameState, shownSession);
    const sets = { ...((plan ? plan.sets : kept.sets) || {}) };
    shownSession.exercises.forEach(e => { if (sets[e.questId] === undefined) sets[e.questId] = e.sets; });
    const old = shownSession.exercises.find(e => e.questId === oldId);
    sets[newId] = old ? old.sets : 3;
    delete sets[oldId];
    updateCoach({ plan: { ...(plan || kept), date: shownDate, questIds: ids.map(i => (i === oldId ? newId : i)), sets } });
    setSwapFor(null);
  };
  // 4.53.2 : test de max : charge de base (kg) ou aide / lest (poids du corps) choisis à la main, gardés jusqu'au test
  const adjustMaxTest = (e, dir) => setGameState(prev => ({
    ...prev,
    quests: prev.quests.map(q => {
      if (q.id !== e.questId) return q;
      if (dir === 'reset') { const { maxTestLoad, maxTestAssist, ...rest } = q; return rest; }
      // 4.57 : 1, 3 ou 5 RM (null = le coach choisit) ; la charge réglée à la main valait pour l'ancien type : oubliée
      if (dir && typeof dir === 'object' && 'reps' in dir) { const { maxTestLoad, maxTestReps, ...rest } = q; return dir.reps ? { ...rest, maxTestReps: dir.reps } : rest; }
      if (e.kind === 'load') { const step = coachStep(q, e.load || 20); return { ...q, maxTestLoad: Math.max(step, Math.round(((Number(e.load) || 0) + dir * step) * 100) / 100) }; }
      if (dir && typeof dir === 'object' && Number.isFinite(dir.assist)) return { ...q, maxTestAssist: Math.round(dir.assist * 100) / 100 };
      return q;
    }),
  }));
  // 4.56 : façon de travailler d'UN exercice pour cette séance (test de max sur un seul exercice…) ; null = comme la séance
  const pickExStyle = (questId, style) => setGameState(prev => {
    const cs = getCoachSettings(prev);
    return { ...prev, coach: { ...cs, exStyles: setExStyle(cs, shownDate, questId, style, today) } };
  });
  // « Tu décides » : on va à l'encontre du coach pour un exercice (plus lourd / plus léger, moins / plus d'aide, ±1 rép)
  const duoEdit = (st, id) => {
    const kept = keepSession(st, shownSession);
    // l'exercice touché suit le nouveau réglage, même identique à un ancien
    return { date: shownDate, questIds: shownSession.exercises.map(x => x.questId), ...kept, base: { ...kept.base, [id]: { ...kept.base[id], choice: '' } } };
  };
  const adjustTarget = (e, action) =>
    setGameState(prev => ({
      ...prev,
      // séance à deux : changer MES séries en fait ma version, à envoyer à l'autre (4.99 ; avant, le bouton ne faisait rien)
      ...(!plan && shownSession && shownSession.duo && (action === 'moreSets' || action === 'lessSets')
        ? { coach: { ...getCoachSettings(prev), plan: duoEdit(prev, e.questId), planBackup: null } } : {}),
      quests: prev.quests.map(q => {
        if (q.id !== e.questId) return q;
        if (action === 'reset') {
          // on garde le réglage annulé pour pouvoir y revenir (« Revenir à mon réglage »)
          const { coachOverride, ...rest } = q;
          return coachOverride ? { ...rest, coachOverridePrev: coachOverride } : rest;
        }
        if (action === 'restore') {
          const { coachOverridePrev, ...rest } = q;
          return coachOverridePrev ? { ...rest, coachOverride: coachOverridePrev } : rest;
        }
        const n = coachRealEntries(q).length;
        const cur = q.coachOverride && q.coachOverride.entries === n ? q.coachOverride : {};
        const dir = action === 'harder' || action === 'moreSets' || action === 'moreReps' ? 1 : -1;
        const next = { ...cur, entries: n };
        // reps imposées (coach IA, 4.59) ; séance personnalisée partie de la séance proposée (4.60.6) : on part de ce qui est affiché
        const fixed = Array.isArray(cur.reps) && cur.reps.length ? cur.reps : e.fromBase ? (Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps) : null;
        // 4.60.6 (Gabin : « repos-pause aux tractions : le moins augmentait ») : séries / reps PRINCIPALES, sans les mini-séries
        const bSets = Number(e.baseSets) || Number(e.sets) || 3;
        const bReps = Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps;
        if (action === 'even') {
          // 4.60.3 : « Égaliser » : la moyenne des reps prévues à chaque série
          const avg = Math.max(1, Math.round(bReps.reduce((t, r) => t + r, 0) / bReps.length));
          const { repsDelta, sets, ...keep } = next;
          return (({ coachOverridePrev, ...b }) => ({ ...b, coachOverride: { ...keep, reps: bReps.map(() => avg) } }))(q);
        }
        if (action === 'perfUp' || action === 'perfDown') {
          // 4.60.3 : hauteur de la caisse (box jump) / de chute (drop jump) pour la prochaine séance
          const pf = perfOf(q);
          if (!pf || pf.kind !== 'setting') return q;
          const curCm = Number(e.perf && e.perf.cm) || Number(pf.start) || 40;
          next.perf = Math.max(pf.min, Math.min(pf.max, curCm + (action === 'perfUp' ? pf.step : -pf.step)));
        } else if (action === 'moreSets' || action === 'lessSets') {
          const n = Math.max(1, Math.min(10, bSets + dir));
          if (fixed) next.reps = Array.from({ length: n }, (_, i) => (fixed[i] !== undefined ? fixed[i] : fixed[fixed.length - 1]));
          else next.sets = n;
        } else if (action === 'moreReps' || action === 'lessReps') {
          if (Math.min(...bReps) + dir < 1) return q;
          if (fixed) next.reps = fixed.map(r => Math.max(1, r + dir * (e.timed ? 5 : 1)));
          else next.repsDelta = (cur.repsDelta || 0) + dir * (e.timed ? 5 : 1);
        } else if (e.kind === 'load') {
          const st = coachStep(q, e.load);
          next.load = Math.max(0, coachRound(e.load + dir * st, st));
        } else if (e.kind === 'assisted') {
          next.assist = Math.max(0, e.assist - dir * 2.5);
        } else {
          next.repsDelta = (cur.repsDelta || 0) + dir;
        }
        const { coachOverridePrev, ...base } = q; // nouveau réglage : l'ancien n'est plus proposé
        return { ...base, coachOverride: next };
      }),
    }));
  // changer le jour d'une séance perso : son thème et sa façon de travailler (test de max…) suivent (4.51.3)
  const planDate = d => {
    if (!d || d < today) return;
    setGameState(prev => {
      const cs = getCoachSettings(prev);
      const pl = cs.plan || { date: today, questIds: [] };
      const from = pl.date;
      if (from === d) return prev;
      const move = obj => { const o = { ...(obj || {}) }; if (o[from] !== undefined) { o[d] = o[from]; delete o[from]; } return o; };
      return { ...prev, coach: { ...cs, plan: { ...pl, date: d, duo: undefined }, dayStyles: move(cs.dayStyles), exStyles: move(cs.exStyles), dayTypes: move(cs.dayTypes) } };
    });
  };
  const strengthQuests = (gameState.quests || []).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode');
  const availQuests = plan ? strengthQuests.filter(q => !plan.questIds.includes(q.id)) : [];
  const planDayInfo = plan ? coachDayInfo(plan.date, coach) : null;
  const todayInfo = coachDayInfo(today, coach);

  const lowRows = balance.rows.filter(r => r.status === 'low');
  const protein = Math.round((Number(pace.current) || Number(gameState.userWeightKg) || 80));
  const dayShort = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

  const coachTabs = (
    <nav aria-label="Pages du Coach" className="coach-tabs flex justify-between md:justify-start gap-1.5" role="tablist" data-swipe-tabs="coach">
      {COACH_PAGES.map(([id, label, art]) => (
        <button key={id} type="button" role="tab" aria-selected={page === id} data-testid={`coach-page-${id}`} onClick={() => { setPage(id); try { window.scrollTo({ top: 0 }); } catch (e) { /* rien */ } }}
          title={label} className={`tab-dot h-11 rounded-full border-2 flex items-center justify-center gap-1.5 whitespace-nowrap ${page === id ? 'px-4 tab-dot-on' : 'flex-1 max-w-[4.5rem] bg-slate-900 border-slate-800 text-slate-300'}`}><Art name={art} size={21} bare /><span className={page === id ? 'disp text-lg leading-none' : 'sr-only'}>{label}</span></button>
      ))}
    </nav>
  );
  return (
    <div className="space-y-3" data-testid="coach-panel" data-swipe="coach">
      {/* PAGES DU COACH : un bouton = une page, rien d'autre à l'écran */}
      {isPhone && typeof document !== 'undefined' ? createPortal(coachTabs, document.body) : coachTabs}
      {page === 'seance' && (
      <div className="seance-page page-fade" key="seance">
      {/* QUESTIONS À RÉPONDRE UNE FOIS : petites notifications en haut ; une fois répondues, elles disparaissent
          (on retrouve le réglage dans la page Réglages). 4.47 (retour de Gabin : la page redevenait défilante) : UNE seule
          question à la fois (classe one-question : seul le premier enfant présent s'affiche), la suivante vient après. */}
      {/* 4.91.2 : invitations et séance ratée dans la même file, donc UN seul message à la fois (la page dépassait de l'écran) */}
      <div className="one-question" data-testid="coach-questions">
      {/* séance à deux (4.51) : invitations reçues à accepter ou refuser */}
      <DuoNotice duo={duo} />
      {/* séance prévue ces derniers jours et pas faite : une ligne, la faire maintenant en un geste */}
      {missedSession && sessionToStart && !guidedActive && (
        <section data-testid="missed-session" className="notice" data-tone="todo">
          <span className="notice-t">Séance de {formatDayFr(missedSession.iso)} pas faite</span>
          <button type="button" data-testid="missed-session-start" onClick={() => onStartGuided(sessionToStart)} className="notice-btn">La faire</button>
          <button type="button" onClick={() => updateCoach({ missedDismissed: [...(coach.missedDismissed || []), missedSession.iso].slice(-10) })} aria-label="Ignorer" className="notice-x">✕</button>
        </section>
      )}
      <EquipNotice gameState={gameState} setGameState={setGameState} />
      <CardioInvite gameState={gameState} setGameState={setGameState} />
      {!hasGoal && (
        <section data-testid="notif-goal" className="notice">
          <span className="notice-t">Quel est ton objectif ?</span>
          <button type="button" onClick={() => setSheet('goal')} data-testid="goal-open" className="notice-btn">Choisir</button>
        </section>
      )}
      <ArmInvite gameState={gameState} setGameState={setGameState} />
      {!coach.program && !coach.noCoach && (
        <section data-testid="notif-program" className="notice">
          <span className="notice-t">Tu as déjà un coach ?</span>
          <button type="button" onClick={() => setSheet('program')} data-testid="program-open" className="notice-btn">Oui</button>
          <button type="button" onClick={() => updateCoach({ noCoach: true })} data-testid="notif-program-no" className="notice-btn notice-no">Non</button>
        </section>
      )}
      {coach.program && coach.program.askTakeOver && (
        <section data-testid="notif-takeover" className="notice" data-tone="todo">
          <span className="notice-t">Après ton programme, l’appli prend le relais ?</span>
          <button type="button" onClick={() => setSheet('program')} data-testid="program-open" className="notice-btn">Répondre</button>
        </section>
      )}
      </div>
      {/* EN HAUT : deux petits encadrés côte à côte. Prochaine séance → fenêtre pour la voir et la modifier ;
          cardio → résumé de la séance (Lancer / Déjà faite). */}
      {(() => {
        const fc = shownSession ? sessionFocus(shownSession.exercises) : null;
        const ttl = !shownSession || !shownSession.exercises.length ? 'À préparer' : shownSession.maxTest ? 'Test de max' : shownSession.duo ? `Séance à deux${shownSession.duo.with ? ` avec ${shownSession.duo.with}` : ''}` : shownSession.program && !plan ? shownSession.templateId : fc ? fc.label : plan ? 'Séance perso' : shownSession.typeLabel || `Séance ${shownSession.templateId}`;
        // l'encadré Cardio reste en haut tant que la séance n'est pas faite, même quand c'est elle qui est dans le grand rond
        const showCardio = !!cardioNext;
        const tile = 'tap-free min-w-0 rounded-2xl border border-slate-800 bg-slate-900/70 p-2.5 flex items-center gap-2 text-left';
        const dayTxt = iso => { if (iso === today) return 'auj.'; const d = new Date(`${iso}T00:00:00`); return `${['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'][d.getDay()]} ${d.getDate()}`; };
        return (
          <div className={showCardio ? 'grid grid-cols-2 gap-2' : ''}>
            <button type="button" onClick={ev => { setSheetTop(ev.currentTarget.getBoundingClientRect().bottom); setSheet('next'); }} data-testid="next-session-open" aria-label="Voir et modifier la prochaine séance" className={`${tile} w-full`}>
              <span className="w-9 h-9 rounded-xl bg-slate-950 flex items-center justify-center shrink-0"><Art name="dumbbell" size={22} bare /></span>
              <span className="flex-1 min-w-0 block">
                <span className="block text-xs font-bold text-slate-400 truncate">{coachOff ? 'Aperçu' : 'Séance'}{shownSession ? ` · ${dayTxt(shownDate)}` : ''}{plan ? ' · perso' : ''}</span>
                <span className="block text-sm font-black text-white leading-tight truncate">{ttl}</span>
                {shownSession && shownSession.exercises.length > 0 && <span className="block text-xs text-slate-400 truncate">{shownSession.exercises.length} exos · {shownSession.estMin} min</span>}
              </span>
              <span className="text-pink-300 font-black shrink-0" aria-hidden="true">›</span>
            </button>
            {showCardio && (
              <section className="min-w-0" data-testid="cardio-next">
                <button type="button" onClick={() => setCardioPeek(cardioNext)} data-testid="cardio-next-open" aria-label="Voir le détail du cardio" className={`${tile} w-full h-full`}>
                  <span className="w-9 h-9 rounded-xl bg-slate-950 flex items-center justify-center shrink-0"><Art name="heart" size={22} bare /></span>
                  <span className="flex-1 min-w-0 block">
                    <span className="block text-xs font-bold text-slate-400 truncate">Cardio · {cardioNext.iso === today ? (muscuToday ? 'après ta muscu' : 'auj.') : dayTxt(cardioNext.iso)}</span>
                    <span className="block text-sm font-black text-white leading-tight truncate">{cardioNext.title.split(' · ')[0]}</span>
                    <span className="block text-xs text-slate-400 truncate">{cardioNext.minutes} min{cardioNext.distanceText ? ` · ${cardioNext.distanceText}` : ''}</span>
                  </span>
                  <span className="text-pink-300 font-black shrink-0" aria-hidden="true">›</span>
                </button>
              </section>
            )}
          </div>
        );
      })()}
      {/* GRANDE CARTE DE LA SÉANCE : tout en haut, la prochaine séance et le bouton pour la lancer */}
      {guidedActive && (
        <div className="hero-zone"><section data-hero data-testid="session-hero" className="hero-round bg-pink-600 text-white shadow-xl">
          <p className="text-xs font-black uppercase tracking-widest opacity-80">Séance en cours</p>
          <h2 className="text-4xl font-black leading-none">Reprends où<br />tu en étais</h2>
          <button type="button" onClick={e => heroGo(e, onResumeGuided)} data-testid="resume-guided" className="hero-cta mt-2 px-7 py-3 rounded-full bg-slate-950 text-pink-400 text-xl font-black inline-flex items-center justify-center gap-2">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l12-7.5Z" fill="currentColor" /></svg>Reprendre
          </button>
        </section></div>
      )}
      {cardioPeek && <CardioSummary session={cardioPeek} onClose={() => setCardioPeek(null)} onStart={() => { setCardioRun({ session: cardioPeek }); setCardioPeek(null); }} onDone={() => { setCardioRun({ session: cardioPeek, atEnd: true }); setCardioPeek(null); }} onRemoveCustom={() => { const id = cardioPeek.customId; updateCoach({ cardioCustom: (coach.cardioCustom || []).filter(x => x.id !== id) }); setCardioPeek(null); }} />}
      {cardioRun && <CardioSession session={cardioRun.session} startAtEnd={!!cardioRun.atEnd} gameState={gameState} onClose={() => setCardioRun(null)} onSave={res => saveCardio(cardioRun.session, res)} />}
      {cardioMsg && <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm font-bold text-emerald-200" data-testid="cardio-saved" onClick={() => setCardioMsg('')}><Art name="heart" />{cardioMsg}</p>}
      {!guidedActive && cardioToday && !muscuToday && (
        <div className="hero-zone"><section data-hero data-testid="cardio-hero" className="hero-round bg-pink-600 text-white shadow-xl">
          <p className="sr-only">Cardio du jour, {cardioToday.minutes} min{cardioToday.distanceText ? ` · ${cardioToday.distanceText}` : ''}</p>
          <h2 className="text-3xl font-black leading-none" style={{ '--n': cardioToday.title.split(' · ')[0].length }}>{cardioToday.title.split(' · ')[0]}</h2>
          <HeroBody main={cardioWorked(cardioToday)} own={!!gameState.bodyHero} look={gameState.avatar} />
          <button type="button" onClick={e => heroGo(e, () => setCardioRun({ session: cardioToday }))} data-testid="cardio-start"
            className="hero-cta mt-1 px-7 py-3 rounded-full bg-slate-950 text-pink-400 text-xl font-black inline-flex items-center justify-center gap-2">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l12-7.5Z" fill="currentColor" /></svg>Lancer
          </button>
        </section><HeroNames list={cardioToday.kind === 'rower' ? ['Cœur', 'Jambes', 'Dos'] : ['Cœur', 'Jambes']} /></div>
      )}
      {!guidedActive && !coachOff && !(cardioToday && !muscuToday) && shownSession && shownSession.exercises.length > 0 && sessionToStart && sessionToStart.exercises.length > 0 && (() => {
        const isToday = shownDate === today;
        const fc = sessionFocus(shownSession.exercises);
        const body = bodyOf(shownSession.exercises, gameState);
        const title = shownSession.maxTest ? 'Test de max' : shownSession.duo ? `Séance à deux${shownSession.duo.with ? ` avec ${shownSession.duo.with}` : ''}` : shownSession.program && !plan ? shownSession.templateId : fc ? fc.label : plan ? 'Séance perso' : shownSession.type ? shownSession.typeLabel : `Séance ${shownSession.templateId}`;
        return (
          <div className="hero-zone"><section data-hero data-testid="session-hero" className="hero-round bg-pink-600 text-white shadow-xl">
            <p className="sr-only">{isToday ? 'Séance du jour' : `Prochaine séance, ${formatDayFr(shownDate)}`}, {shownSession.estMin} min</p>
            <h2 className="text-4xl font-black leading-none" style={{ '--n': title.length }}>{title}</h2>
            {/* 4.93 (G22C) : le vrai personnage, muscles du jour allumés ; leurs noms sous le rond */}
            <HeroBody {...body} own={!!gameState.bodyHero} look={gameState.avatar} />
            <button type="button" onClick={e => heroGo(e, () => onStartGuided(sessionToStart))} data-testid={isToday ? 'start-today' : 'start-early'}
              className="hero-cta mt-1 px-7 py-3 rounded-full bg-slate-950 text-pink-400 text-xl font-black inline-flex items-center justify-center gap-2">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l12-7.5Z" fill="currentColor" /></svg>
              {isToday ? 'Lancer' : 'Lancer en avance'}
            </button>
          </section><HeroNames list={muscleNames(body.main)} /></div>
        );
      })()}
      {/* sous le rond : « Parle à ton coach » */}
      <div className="pr-16 md:pr-0"><CoachChat slim gameState={gameState} setGameState={setGameState} overview={ov} duo={duo} /></div>
      <span data-testid="seance-end" className="block h-px -mt-3" aria-hidden="true" />
      <div className={sheet === 'goal' ? 'fixed inset-0 !mt-0 z-[65] bg-slate-950/85 backdrop-blur-sm overflow-y-auto' : 'hidden'} onClick={() => setSheet(null)} data-testid="sheet-goal">
        <div className="min-h-full flex items-end justify-center px-2 pt-14 pb-2">
          <div className="relative w-full max-w-2xl" onClick={e => e.stopPropagation()} role="dialog" aria-label="Mon objectif">
            <button type="button" onClick={() => setSheet(null)} aria-label="Fermer" className="absolute -top-11 right-1 w-9 h-9 rounded-lg bg-slate-800 text-slate-300 font-black">✕</button>
            {!hasGoal && <CoachGoal gameState={gameState} setGameState={setGameState} />}
          </div>
        </div>
      </div>
      <div className={sheet === 'program' ? 'fixed inset-0 !mt-0 z-[65] bg-slate-950/85 backdrop-blur-sm overflow-y-auto' : 'hidden'} onClick={() => setSheet(null)} data-testid="sheet-program">
        <div className="min-h-full flex items-end justify-center px-2 pt-14 pb-2">
          <div className="relative w-full max-w-2xl" onClick={e => e.stopPropagation()} role="dialog" aria-label="Programme de mon coach">
            <button type="button" onClick={() => setSheet(null)} aria-label="Fermer" className="absolute -top-11 right-1 w-9 h-9 rounded-lg bg-slate-800 text-slate-300 font-black">✕</button>
            {((!coach.program && !coach.noCoach) || (coach.program && coach.program.askTakeOver)) && <CoachProgram gameState={gameState} setGameState={setGameState} />}
          </div>
        </div>
      </div>
      <div className={sheet === 'next' ? 'fixed inset-0 !mt-0 z-[65] bg-slate-950/85 backdrop-blur-sm overflow-y-auto' : 'hidden'} onClick={() => setSheet(null)} data-testid="sheet-next">
        {/* collée en bas (comme le cardio) et commençant sous l'encadré « Séance » : retoucher l'encadré la referme */}
        <div ref={nextPadRef} className="min-h-full flex items-end justify-center px-2 pt-14 pb-2">
          <div ref={nextBoxRef} className="relative w-full max-w-2xl" onClick={e => e.stopPropagation()} role="dialog" aria-label="Prochaine séance">
            <button type="button" onClick={() => setSheet(null)} aria-label="Fermer" className="absolute -top-11 right-1 w-9 h-9 rounded-lg bg-slate-800 text-slate-300 font-black">✕</button>
      <CoachNextSession
        duo={duo}
        setGameState={setGameState}
        preview={coachOff}
        onTakeOver={() => updateCoach({ program: { ...coach.program, takeOver: true, askTakeOver: false } })}
        addSel={addSel}
        adjustTarget={adjustTarget}
        adjustMaxTest={adjustMaxTest}
        pickExStyle={pickExStyle}
        setCustom={(e, rows) => {
          const custom = customFromSets(rows, { kind: e.kind, load: e.load, assist: e.assist });
          setGameState(prev => ({ ...prev, quests: prev.quests.map(q => (q.id === e.questId ? { ...q, coachMethod: 'custom', coachCustom: custom } : q)) }));
        }}
        setMethod={(questId, id) => setGameState(prev => ({ ...prev, quests: prev.quests.map(q => (q.id === questId ? { ...q, coachMethod: id === 'auto' ? undefined : id } : q)) }))}
        availQuests={availQuests}
        coach={coach}
        doSwap={doSwap}
        first={first}
        gameState={gameState}
        onAddExercise={onAddExercise}
        onGoTab={x => { setSheet(null); onGoTab(x); }}
        onOpenLevelUp={x => { setSheet(null); onOpenLevelUp(x); }}
        onStartGuided={x => { setSheet(null); onStartGuided(x); }}
        ov={ov}
        plan={plan}
        planAdd={planAdd}
        planDate={planDate}
        planDayInfo={planDayInfo}
        planOrder={planOrder}
        reviewUi={reviewUi}
        ai={ai}
        applyReview={applyReview}
        toggleReview={toggleReview}
        planRemove={planRemove}
        rating={rating}
        sessionToStart={sessionToStart}
        setAddSel={setAddSel}
        setShortMode={setShortMode}
        setSwapFor={setSwapFor}
        shortMode={shortMode}
        shownDate={shownDate}
        shownSession={shownSession}
        startCustom={startCustom}
        strengthQuests={strengthQuests}
        swapFor={swapFor}
        tiredToday={tiredToday}
        today={today}
        todayInfo={todayInfo}
        updateCoach={updateCoach}
      />
          </div>
        </div>
      </div>

      </div>
      )}

      {page === 'equilibre' && <div className="page-in space-y-4" key="equilibre"><CoachHeart heart={heart} gameState={gameState} setGameState={setGameState} /><CoachBalance balance={balance} heart={heart} gameState={gameState} lowRows={lowRows} onAddExercise={onAddExercise} /></div>}

      {page === 'semaine' && (
      <div className="space-y-4 page-in" key="semaine">
      {/* EN-TÊTE */}
      <CoachHeader
        coach={coach}
        guidedActive={guidedActive}
        onResumeGuided={onResumeGuided}
        trainingWeeks={trainingWeeks}
        updateCoach={updateCoach}
        w0={w0}
        weekStart0={weekStart0}
      />

      {(advice.length > 0 || missedMsgs.length > 0) && (
        <CoachAdvice advice={advice} missedMsgs={missedMsgs} />
      )}

      {/* les objectifs de la semaine sont devenus des trophées renouvelables (onglet Trophées, WeeklyTrophies) */}

      {/* SEMAINE */}
      <CoachWeek
        coach={coach}
        updateCoach={updateCoach}
        gameState={gameState}
        setGameState={setGameState}
        sport={sportInfo(coach.sport)}
        dayShort={dayShort}
        first={first}
        ov={ov}
        plan={plan}
        plannedMap={plannedMap}
        cardioWeeks={cardioWeeks}
        shownSession={shownSession}
        shownDate={shownDate}
        bodyOf={bodyOf}
        today={today}
      />

      </div>
      )}

      {page === 'objectifs' && <div className="page-in space-y-4" key="objectifs"><CoachLongTerm gameState={gameState} setGameState={setGameState} overview={ov} /><CoachObjectives gameState={gameState} onAddExercise={onAddExercise} questRows={questRows} /></div>}

      {page === 'reglages' && (
      <div className="space-y-4 page-in" data-testid="coach-settings-page" key="reglages">
        <CoachBody gameState={gameState} setGameState={setGameState} />
        <CoachGoal gameState={gameState} setGameState={setGameState} />
        <CoachProgram gameState={gameState} setGameState={setGameState} inSettings={!!coach.noCoach && !coach.program} />
        <CoachPlace gameState={gameState} setGameState={setGameState} />
        <CoachPains gameState={gameState} setGameState={setGameState} />
        <CoachReminders gameState={gameState} setGameState={setGameState} />
        <CoachCardio gameState={gameState} setGameState={setGameState} />
        <CoachPlyo gameState={gameState} setGameState={setGameState} />
        <CoachExperience gameState={gameState} setGameState={setGameState} onOpenMaxima={onGoTab ? () => onGoTab('quests') : null} />
        <CoachPast gameState={gameState} setGameState={setGameState} />
        {/* FORME DES SÉRIES : variée (pyramides, dégressives, supersets…) ou classique */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs" data-testid="method-style">
          <h3 className="text-sm font-black text-white"><Art name="sparkle" />Forme des séries</h3>
          <div className="flex flex-wrap gap-2">
            {[['evidence', 'Selon les études'], ['variety', 'Variée'], ['classic', 'Classique']].map(([id, lab]) => {
              const cur = ['variety', 'classic'].includes(coach.methodStyle) ? coach.methodStyle : 'evidence';
              return <button key={id} type="button" data-testid={`method-style-${id}`} onClick={() => updateCoach({ methodStyle: id })} aria-pressed={cur === id} className={`px-3 py-1.5 rounded-lg font-black border ${cur === id ? 'bg-pink-600 border-pink-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>{lab}</button>;
            })}
          </div>
        </div>

        {/* RELECTURE PAR LE COACH IA (5.7) */}
        {gameState.aiConsent && (
          <label className="flex items-start gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs" data-testid="ai-review-setting">
            <input type="checkbox" checked={coach.aiReview === true} onChange={e => updateCoach({ aiReview: e.target.checked })} className="mt-0.5 w-5 h-5 shrink-0" />
            <span><span className="block text-sm font-black text-white">Le coach IA relit tes séances</span><span className="text-slate-400">Surtout au début : ensuite l’appli applique seule ce qu’elle a appris. Il revient quand tes objectifs changent, ou toutes les 6 semaines.</span></span>
          </label>
        )}

        {/* PROFIL DE TRAVAIL */}
        <CoachProfile coach={coach} state={gameState} today={today} updateCoach={updateCoach} w0={w0} />

        <CoachCycle updateCoach={updateCoach} w0={w0} weekStart0={weekStart0} />

        {/* CALENDRIER & RÉGLAGES */}
        <CoachSettings
          addMatches={addMatches}
          addSeries={addSeries}
          coach={coach}
          dayShort={dayShort}
          extraVolleyInput={extraVolleyInput}
          matchInput={matchInput}
          matchList={matchList}
          serie={serie}
          setExtraVolleyInput={setExtraVolleyInput}
          setMatchInput={setMatchInput}
          setSerie={setSerie}
          today={today}
          toggleGymSkip={toggleGymSkip}
          toggleMatch={toggleMatch}
          toggleVolleyDay={toggleVolleyDay}
          toggleVolleySkip={toggleVolleySkip}
          upcomingGym={upcomingGym}
          upcomingVolley={upcomingVolley}
          updateCoach={updateCoach}
        />

        {/* POIDS & SANTÉ */}
        <CoachWeightHealth
          activity={activity}
          coach={coach}
          gameState={gameState}
          nutrition={nutrition}
          onQuickCardio={onQuickCardio}
          pace={pace}
          protein={protein}
          setGameState={setGameState}
          strengthTrend={strengthTrend}
          updateCoach={updateCoach}
        />

        {/* VOLLEY */}
        {(coach.volleyDays || []).length > 0 && (
          <CoachVolley gameState={gameState} setGameState={setGameState} onAddExercise={onAddExercise} sport={sportInfo(coach.sport)} />
        )}

        {/* SOURCES */}
        <CoachSources setShowSources={setShowSources} showSources={showSources} />
      </div>
      )}
    </div>
  );
}
