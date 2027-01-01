// Séance à deux (4.51, règles revues avec Gabin en 4.98) : mêmes exercices, même ordre, mêmes séries, même repos ; chacun
// SES répétitions et SES charges. Fonctions pures, testées dans duo.test.js.
//  1. L'invitant envoie sa « part » (buildDuoPart) : exercices qu'il peut faire (identifiants du catalogue), exercices à
//     éviter (douleurs signalées : seulement la liste, pas la zone), ses répétitions, exercices de ses objectifs, durée.
//  2. L'invité, s'il accepte, calcule le plan commun (mergeDuoPlan) avec SES données, qui ne quittent pas son téléphone.
//  3. Chaque appli construit la séance de ce jour (duoSession) : charges tirées de son propre historique.
// SQL : docs/supabase-seance-a-deux.sql.
import { liveId, noVolume } from '../data/moveLibrary';
import { EXERCISE_CATALOG } from '../data/catalog';
import { COACH_FINE_ORDER, arenaTier, coarseOf, fineGroupOf, pushPullSide } from '../data/muscles';
import { COACH_TYPES, coachIsCompound, coachKind, coachRound, coachStep, getCoachSettings } from './settings';
import { coachableQuests, doable, doableAtHome, equipmentOf, placeOf } from './equipment';
import { painFor } from './pains';
import { repSchemeOf } from './repScheme';
import { PROFILES, activeProfile, pctForReps, profileFor, profileOpts } from './profiles';
import { getExperience } from './experience';
import { computeExerciseTarget } from './targets';
import { restFor } from './rest';
import { sessionMinutes } from './methods';
import { focusQuestIds, muscleGoalArenas, packQuestIds, powerGoal, sportGoal } from './goals';
import { isTimedQuest } from '../lib/quests';

export const DUO_THEMES = [
  { id: 'auto', label: 'Au choix du coach' },
  { id: 'full', label: 'Corps entier' },
  { id: 'upper', label: 'Haut du corps' },
  { id: 'lower', label: 'Bas du corps' },
  { id: 'push', label: 'Pousser' },
  { id: 'pull', label: 'Tirer' },
];
const TYPE_OF = { auto: 'FB', full: 'FB', upper: 'UPPER', lower: 'LEGS', push: 'PUSH', pull: 'PULL' };
export const duoThemeLabel = id => (DUO_THEMES.find(t => t.id === id) || DUO_THEMES[0]).label;
// Pas de maximum d'exercices (Gabin, 4.98) : c'est la durée voulue qui décide. 30 = garde-fou contre un plan reçu trafiqué.
const SAFE_EX = 30;
/** Durées proposées dans l'invitation ; 0 = la moyenne des durées habituelles des deux. */
export const DUO_MINUTES = [0, 30, 45, 60, 75, 90, 120];
// valeur écrite par l'autre compte : un objet ferait planter Number()
const num = v => (typeof v === 'number' || typeof v === 'string' ? Number(v) : NaN);
export const cleanMinutes = v => { const n = Math.round(num(v)); return n >= 20 && n <= 150 ? n : 0; };
const byCat = Object.fromEntries(EXERCISE_CATALOG.map(c => [c.id, c]));
const catOf = id => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(byCat, id) ? byCat[id] : null);
const isProfile = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(PROFILES, id);
const clamp = (v, a, b, d) => { const n = Math.round(num(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };

/**
 * Plan reçu du serveur (écrit par l'autre compte : on ne lui fait pas confiance) : seulement des exercices connus du
 * catalogue (musculation), sans doublon ; séries 1-10, reps 1-30, repos 30-600 s. null si rien ne reste.
 */
export function cleanDuoPlan(plan) {
  if (!plan || typeof plan !== 'object' || !Array.isArray(plan.ex)) return null;
  const seen = new Set();
  const ex = [];
  for (const x of plan.ex) {
    if (!x || typeof x !== 'object' || ex.length >= SAFE_EX) continue;
    const c = catOf(liveId(x.c)); // plan envoyé par une version plus ancienne : doublon retiré → exercice gardé
    if (!c || !canShare(c) || seen.has(c.id)) continue;
    seen.add(c.id);
    ex.push({ c: c.id, sets: clamp(x.sets, 1, 10, 3), reps: clamp(x.reps, 1, 30, 8), rest: clamp(x.rest, 30, 600, 120), ...(x.g ? { g: 1 } : {}) });
  }
  if (!ex.length) return null;
  const theme = DUO_THEMES.some(t => t.id === plan.theme) ? plan.theme : 'auto';
  // v 2 (4.98) : chacun ses répétitions ; un plan accepté avant garde les répétitions communes
  return plan.v === 2 ? { v: 2, theme, min: cleanMinutes(plan.min), ex } : { v: 1, theme, ex };
}

const schemeId = c => (repSchemeOf({ catalogId: c.id, name: c.name }) || {}).id || '';
const armGroup = c => fineGroupOf({ catalogId: c.id, name: c.name, category: c.category });
const timed = c => isTimedQuest({ ...c, catalogId: c.id });
// Saut que tout le monde peut faire à sa hauteur (Gabin, 4.98). Sauts en contrebas, sur une jambe et lancers : à deux seulement.
const easyJump = c => schemeId(c) === 'plyo' && coarseOf(armGroup(c)) === 'Jambes' && !/drop|depth|single|bound|side_hop|two_to_one/.test(c.id);
/** Demande une technique (haltérophilie, figures, sauts difficiles) : proposé seulement si les DEUX l'ont dans leur liste. */
const needsBoth = c => ['olympic', 'skill'].includes(schemeId(c)) || (/^cal_/.test(c.id) && timed(c)) || (schemeId(c) === 'plyo' && !easyJump(c));
// Exercice qui convient : musculation classique, sauts, ou exercice technique (needsBoth)
const fits = c => !!c && c.type === 'strength' && (schemeId(c) === 'plyo' || needsBoth(c) || (!noVolume(c.id) && !schemeId(c) && !timed(c)));
// Choisi à la main par l'un des deux (4.99) : tout exercice de musculation du catalogue, planche et mobilité comprises
const canShare = c => !!c && c.type === 'strength';

/** Mes exercices possibles pour une séance à deux (exercices de ma liste), sans les exercices douloureux. */
function duoQuests(state) {
  const coach = getCoachSettings(state);
  const seen = new Set();
  // les sauts ne sont jamais dans coachableQuests (le coach les place à part)
  return [...coachableQuests(state), ...(state.quests || []).filter(q => /^ply_/.test(String(q.catalogId || '')) && doable(q, coach))]
    .filter(q => q.type === 'strength' && !q.paused && q.goalMode !== 'free_mode' && q.catalogId && fits(catOf(q.catalogId)))
    .filter(q => !painFor({ catalogId: q.catalogId, name: q.name }, coach))
    .filter(q => !seen.has(q.catalogId) && seen.add(q.catalogId));
}
export const duoPool = state => duoQuests(state).map(q => q.catalogId);

/** Mon objectif du jour pour un exercice : EXACTEMENT le calcul habituel (4.98.1, Gabin : 3 × 3 à 70 kg au lieu de ses 9 reps à 60). */
function ownTarget(state, q, iso) {
  return computeExerciseTarget(q, { ...profileOpts(state, iso), learned: {}, today: iso });
}
const lowReps = t => Math.max(1, Math.min(...(t.targetReps && t.targetReps.length ? t.targetReps : [8])));
const ownReps = (state, quests, iso) => Object.fromEntries(quests.map(q => [q.catalogId, lowReps(ownTarget(state, q, iso))]));

/** Exercices de mes objectifs (identifiants du catalogue), groupes à développer, et si un saut sert mon objectif. */
function duoGoals(state, quests) {
  const coach = getCoachSettings(state);
  const cat = ids => ids.map(id => (quests.find(q => q.id === id) || {}).catalogId).filter(Boolean);
  return { ex: [...new Set([...cat(focusQuestIds(coach)), ...cat(packQuestIds(coach))])].slice(0, 20), arenas: muscleGoalArenas(coach).slice(0, 6), jump: !!(powerGoal(coach) || sportGoal(coach)) };
}

/** Part envoyée par l'invitant : rien d'autre que ce qui sert à choisir les exercices et les répétitions. */
export function buildDuoPart(state, today, minutes = 0) {
  const coach = getCoachSettings(state);
  const exp = getExperience(state);
  const prof = activeProfile(state, today).id;
  const quests = duoQuests(state).slice(0, 80);
  return {
    v: 2,
    ex: quests.map(q => q.catalogId),
    reps: ownReps(state, quests, today),
    goals: duoGoals(state, quests),
    min: cleanMinutes(minutes),
    usual: cleanMinutes(coach.sessionMinutes),
    no: EXERCISE_CATALOG.filter(c => fits(c) && painFor({ catalogId: c.id, name: c.name }, coach)).map(c => c.id).slice(0, 700),
    profile: isProfile(prof) ? prof : 'auto',
    level: exp ? exp.level : '',
    place: placeOf(coach),
    eq: equipmentOf(coach),
  };
}

// Répétitions visées par quelqu'un pour un exercice qu'il n'a pas encore : milieu de la fourchette de son profil
const profileReps = (id, compound) => { const p = profileFor(isProfile(id) ? id : 'hypertrophie', compound); return Math.round((p.lo + p.hi) / 2); };
const MIN_REST = 90; // le temps que l'autre fasse sa série et de changer la charge
/** Repos commun : celui du plus exigeant des deux (4.98), au moins 1 min 30, au plus 5 min. */
export const duoRest = (c, r1, r2) => Math.min(300, Math.max(MIN_REST, ...[r1, r2].map(reps => restFor({ id: c.id, name: c.name, reps, timed: timed(c), compound: coachIsCompound(c.name), arena: armGroup(c) }).sec)));

/** Durée de la séance : choisie dans l'invitation, sinon moyenne des durées habituelles, sinon 60 min. */
export function duoMinutes(chosen, usual1, usual2) {
  if (cleanMinutes(chosen)) return cleanMinutes(chosen);
  const known = [usual1, usual2].map(cleanMinutes).filter(Boolean);
  return known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length / 5) * 5 : 60;
}

// Groupes d'un thème, toujours en muscles précis : le plan ne dépend pas du mode d'affichage de celui qui accepte
const LEG = ['Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Mollets', 'Hanches'];
const THEME_ARENAS = {
  FB: COACH_FINE_ORDER,
  LEGS: [...LEG, 'Abdominaux', 'Obliques'],
  UPPER: COACH_FINE_ORDER.filter(a => !LEG.includes(a)),
  PUSH: ['Pectoraux', 'Épaules', 'Triceps', 'Abdominaux'],
  PULL: ['Dos', 'Épaules', 'Biceps', 'Avant-bras', 'Lombaires', 'Obliques'],
};

/**
 * Plan commun, calculé chez l'invité à partir de ses données et de la part de l'invitant (règles : CLAUDE.md, « Séance à deux »).
 * Ordre de priorité : objectifs des deux à tour de rôle, puis les groupes du thème (exercices que les deux font d'abord) ;
 * c'est la durée voulue qui décide du nombre d'exercices : 2 au plus par muscle d'abord, puis des séries en plus, puis d'autres.
 * @returns {{ v, theme, min, ex: [{ c, sets, reps, rest, g? }] }} ou null si rien de commun n'est possible
 */
export function mergeDuoPlan(state, part, theme, today) {
  if (!part || !Array.isArray(part.ex)) return null;
  const coach = getCoachSettings(state);
  const type = TYPE_OF[theme] || 'FB';
  const side = COACH_TYPES[type].side;
  const arenas = THEME_ARENAS[type];
  const quests = duoQuests(state);
  const mineIds = quests.map(q => q.catalogId);
  const mine = new Set(mineIds);
  const theirs = new Set(part.ex.map(id => liveId(id)).filter(id => fits(catOf(id))));
  const no = new Set(Array.isArray(part.no) ? part.no : []);
  const friendCoach = { place: part.place === 'home' ? 'home' : 'gym', equipment: Array.isArray(part.eq) ? part.eq : [] };
  const iCan = c => doable(c, coach) && !painFor({ catalogId: c.id, name: c.name }, coach);
  // invitation d'une ancienne version : sa liste de douleurs ne connaît pas les sauts → aucun saut
  const theyCan = c => (part.v === 2 || schemeId(c) !== 'plyo') && !no.has(c.id) && (friendCoach.place !== 'home' || doableAtHome(c, friendCoach));
  const arenaOfId = id => armGroup(catOf(id));
  const okTheme = id => arenas.includes(arenaOfId(id)) && (!side || (pushPullSide(arenaOfId(id), catOf(id).name) || side) === side);
  const big = id => (coachIsCompound(catOf(id).name) ? 1 : 0);
  const jump = id => schemeId(catOf(id)) === 'plyo';
  const ok = id => okTheme(id) && (!needsBoth(catOf(id)) || (mine.has(id) && theirs.has(id)));
  const both = mineIds.filter(id => theirs.has(id) && theyCan(catOf(id)) && ok(id));
  const onlyMine = mineIds.filter(id => !theirs.has(id) && theyCan(catOf(id)) && ok(id));
  const onlyTheirs = [...theirs].filter(id => !mine.has(id) && iCan(catOf(id)) && ok(id));
  const possible = new Set([...both, ...onlyMine, ...onlyTheirs]);

  // ---- 1. file des exercices, du plus important au moins important
  const queue = [];
  const goalIds = new Set();
  let turn = 0;
  const pickIn = arena => {
    const inA = list => list.filter(id => !queue.includes(id) && !jump(id) && arenaOfId(id) === arena).sort((x, y) => big(y) - big(x));
    const common = inA(both);
    if (common.length) return common[0];
    const order = turn % 2 ? [inA(onlyMine), inA(onlyTheirs)] : [inA(onlyTheirs), inA(onlyMine)];
    const hit = order[0][0] || order[1][0];
    if (hit) turn += 1;
    return hit || null;
  };
  const add = (id, goal) => { if (id && !queue.includes(id)) queue.push(id); if (id && goal) goalIds.add(id); };
  // 4.98 (Gabin : « un combo des deux objectifs, remplis dans la même séance ») : 3 exercices au plus chacun, à tour de rôle
  const his = part.goals && typeof part.goals === 'object' ? part.goals : {};
  const own = duoGoals(state, quests);
  const wanted = g => {
    const ids = (Array.isArray(g.ex) ? g.ex : []).map(id => liveId(id)).filter(id => possible.has(id) && !jump(id));
    // groupe « à développer » en mode simple (« Jambes ») : ses muscles précis
    const groups = (Array.isArray(g.arenas) ? g.arenas : []).flatMap(a => arenas.filter(x => x === a || (coarseOf(x) === a && arenaTier(x) === 1)));
    return [...ids.map(id => () => id), ...groups.map(a => () => pickIn(a))].slice(0, 3);
  };
  const w = [wanted(his), wanted(own)];
  for (let i = 0; i < 3; i++) w.forEach(list => { if (list[i]) add(list[i](), true); });
  // un saut au plus, fait en premier ; prioritaire s'il sert un objectif (sport, explosivité)
  const jumpId = [...both, ...(his.jump ? onlyTheirs : []), ...onlyMine, ...onlyTheirs].find(jump) || null;
  if (jumpId && (his.jump || own.jump)) add(jumpId, true);
  const byTier = n => arenas.filter(a => arenaTier(a) === n);
  const covered = a => queue.some(id => !jump(id) && arenaOfId(id) === a);
  [...byTier(1), ...byTier(2)].forEach(a => { if (!covered(a)) add(pickIn(a)); });
  add(jumpId);
  byTier(3).forEach(a => { if (!covered(a)) add(pickIn(a)); });
  [...byTier(1), ...byTier(2)].forEach(a => add(pickIn(a)));
  if (!queue.length) return null;
  const first = queue.length;
  for (let n = -1; n !== queue.length;) { n = queue.length; arenas.forEach(a => add(pickIn(a))); } // s'il reste vraiment du temps

  // ---- 2. répétitions de chacun, repos commun
  const p1 = part.profile;
  const p2 = activeProfile(state, today).id;
  const r1 = part.reps && typeof part.reps === 'object' ? part.reps : {};
  const r2 = ownReps(state, quests.filter(q => queue.includes(q.catalogId)), today);
  const line = id => {
    const c = catOf(id);
    const free = schemeId(c) || timed(c) ? c.defaultGoalReps || 5 : 0; // saut, figure : la forme du catalogue
    const a = clamp(Object.prototype.hasOwnProperty.call(r1, id) ? r1[id] : 0, 0, 120, 0) || free || profileReps(p1, !!big(id));
    const b = r2[id] || free || profileReps(p2, !!big(id));
    return { id, a, b, sets: 3, rest: duoRest(c, a, b) };
  };

  // ---- 3. durée voulue
  const min = duoMinutes(part.min, part.usual, coach.sessionMinutes);
  const est = list => ['a', 'b'].reduce((s, k) => s + sessionMinutes(list.map(x => ({ catalogId: x.id, name: catOf(x.id).name, timed: timed(catOf(x.id)), sets: x.sets, targetReps: Array(x.sets).fill(x[k]), restSec: x.rest }))), 0) / 2;
  let ex = [];
  const fill = ids => {
    for (const id of ids) {
      if (est(ex) >= min - 3 || ex.length >= SAFE_EX) break;
      const next = [...ex, line(id)];
      if (ex.length < 2 || est(next) <= min + 3) ex = next;
    }
  };
  fill(queue.slice(0, first));
  const maxSets = x => (jump(x.id) || schemeId(catOf(x.id)) ? 3 : goalIds.has(x.id) ? 5 : 4);
  for (let guard = 0; guard < 60 && est(ex) < min - 3; guard++) {
    const can = ex.filter(x => x.sets < maxSets(x) && est(ex.map(y => (y === x ? { ...y, sets: y.sets + 1 } : y))) <= min + 3)
      .sort((x, y) => x.sets - y.sets || Number(goalIds.has(y.id)) - Number(goalIds.has(x.id)) || big(y.id) - big(x.id))[0];
    if (!can) break;
    can.sets += 1;
  }
  fill(queue.slice(first));

  // ---- 4. ordre : saut, exercices des objectifs (on est frais), puis muscle par muscle
  const rank = x => (jump(x.id) ? 0 : goalIds.has(x.id) ? 1 : 2);
  ex.sort((x, y) => rank(x) - rank(y) || (rank(x) === 1 ? big(y.id) - big(x.id) : 0) || arenas.indexOf(arenaOfId(x.id)) - arenas.indexOf(arenaOfId(y.id)) || big(y.id) - big(x.id));
  return { v: 2, theme: theme || 'auto', min, ex: ex.map(x => ({ c: x.id, sets: x.sets, reps: clamp((x.a + x.b) / 2, 1, 30, 8), rest: x.rest, ...(goalIds.has(x.id) ? { g: 1 } : {}) })) };
}

/** Exercices du plan qui me manquent (à ajouter à mes exercices quand la séance à deux est acceptée). */
export const duoMissing = (state, plan) => [...new Set(((plan && Array.isArray(plan.ex) && plan.ex) || []).filter(x => x && typeof x === 'object').map(x => x.c))].filter(id => canShare(catOf(id)) && !(state.quests || []).some(q => q.catalogId === id && q.type === 'strength')).slice(0, SAFE_EX);

/**
 * Ma séance du jour à partir du plan commun : mêmes exercices, séries et repos ; MES répétitions et MES charges (l'objectif
 * habituel). Plan d'avant 4.98 (v 1) : répétitions communes, charge ramenée à ce nombre (tableau % du max ↔ répétitions).
 */
export function duoSession(state, duo, iso) {
  const quests = state.quests || [];
  const exercises = [];
  const plan = cleanDuoPlan(duo.plan) || { ex: [] };
  const mineGoals = plan.v === 2 ? duoGoals(state, quests) : null;
  for (const it of plan.ex) {
    const q = quests.find(x => x.catalogId === it.c && x.type === 'strength');
    if (!q) continue;
    if (plan.v === 2) {
      const t = ownTarget(state, q, iso);
      const list = t.targetReps && t.targetReps.length ? t.targetReps : [Number(it.reps) || 8];
      const targetReps = Array.from({ length: it.sets }, (_, i) => list[Math.min(i, list.length - 1)]);
      const saut = /^ply_/.test(it.c);
      const forMe = mineGoals.ex.includes(it.c) || mineGoals.arenas.some(a => a === armGroup(catOf(it.c)) || a === coarseOf(armGroup(catOf(it.c)))) || (saut && mineGoals.jump);
      const goal = !it.g ? '' : forMe ? ' Choisi pour ton objectif.' : ` Choisi pour l’objectif de ${duo.with || 'ton ami'}.`;
      exercises.push({
        ...t, sets: it.sets, targetReps, restSec: it.rest, method: 'straight', plan: null, zones: undefined, manualSets: true, duo: true, change: 'duo',
        reason: `Séance à deux${duo.with ? ` avec ${duo.with}` : ''} : mêmes séries et même repos, tes répétitions${saut ? ' (chaque saut au maximum, à ta hauteur)' : ' et ta charge viennent de tes propres séances'}.${goal}`,
      });
      continue;
    }
    const t = computeExerciseTarget(q, { ...profileOpts(state, iso), learned: {}, today: iso });
    const R = Math.max(1, Math.min(30, Number(it.reps) || 8));
    const N = Math.max(1, Math.min(6, Number(it.sets) || 3));
    const R0 = Number((t.targetReps || [])[0]) || R;
    let load = t.load;
    if (coachKind(q) === 'load' && t.load > 0 && R0 !== R) {
      load = Math.max(0, coachRound(t.load * (pctForReps(R) / pctForReps(R0)), coachStep(q, t.load)));
    }
    exercises.push({
      ...t, load, sets: N, targetReps: Array(N).fill(R), restSec: Number(it.rest) || restFor({ id: q.catalogId, name: q.name, reps: R, compound: t.compound, arena: t.arena }).sec,
      method: 'straight', plan: null, zones: undefined, manualSets: true, duo: true, change: 'duo',
      reason: `Séance à deux${duo.with ? ` avec ${duo.with}` : ''} : mêmes séries et répétitions pour vous deux (${N} × ${R}), ta charge vient de tes propres séances.`,
    });
  }
  return { exercises, estMin: sessionMinutes(exercises) };
}

// comparés une fois nettoyés : la sauvegarde en ligne range les clés dans un autre ordre (jsonb)
const samePlan = (a, b) => JSON.stringify(cleanDuoPlan(a)) === JSON.stringify(cleanDuoPlan(b));

/**
 * Met mes réglages à jour d'après la liste du serveur : séance à deux acceptée → coach.duos[date] (+ ce jour ajouté
 * comme séance en plus s'il n'était pas prévu, + exercices du plan qui me manquent) ; annulée ou refusée → retirée.
 * @param makeQuest (catalogItem) => nouvel exercice (makeQuestFromCatalog), passé par l'appelant
 * @returns le nouvel état, ou `state` tel quel si rien ne change
 */
export function syncDuos(state, rows, today, makeQuest) {
  const coach = state.coach || {};
  const duos = { ...(coach.duos || {}) };
  let extra = [...(coach.gymExtra || [])];
  let quests = state.quests || [];
  let changed = false;
  const live = new Map();
  for (const r of rows || []) {
    const plan = r && r.status === 'accepted' && typeof r.date === 'string' && r.date >= today ? cleanDuoPlan(r.plan) : null;
    if (plan && !live.has(r.date)) live.set(r.date, { ...r, plan });
  }
  // retirées : annulées, refusées, ou passées
  for (const [date, d] of Object.entries(duos)) {
    const r = live.get(date);
    if (r && r.id === d.id) continue;
    if (date < today) continue; // séance passée : gardée telle quelle // séance passée : gardée telle quelle (historique)
    delete duos[date];
    if (d.extra) extra = extra.filter(x => x !== date);
    changed = true;
  }
  for (const [date, r] of live) {
    const cur = duos[date];
    const want = { id: r.id, with: String(r.other_name || '').slice(0, 40), plan: r.plan };
    if (cur && cur.id === r.id && samePlan(cur.plan, r.plan) && cur.with === want.with) continue;
    const added = !extra.includes(date);
    if (added) extra = [...extra, date].sort();
    duos[date] = { ...want, extra: cur && cur.id === r.id ? !!cur.extra : added };
    const miss = duoMissing({ ...state, quests }, r.plan);
    if (miss.length && makeQuest) quests = [...quests, ...miss.map(id => makeQuest(catOf(id))).filter(Boolean)];
    changed = true;
  }
  if (!changed) return state;
  // plan commun changé (modification acceptée, nouvelle invitation) : ma version modifiée laisse la place, gardée pour y revenir
  const mine = planDuo(coach, coach.plan);
  const oldPlan = mine && coach.duos && coach.duos[coach.plan.date];
  const newPlan = mine && duos[coach.plan.date];
  const replaced = !!(oldPlan && newPlan && (oldPlan.id !== newPlan.id || !samePlan(oldPlan.plan, newPlan.plan)));
  return { ...state, quests, coach: { ...coach, duos, gymExtra: extra, ...(replaced ? { plan: null, planBackup: coach.plan } : {}) } };
}

/** Séance à deux à laquelle appartient une séance personnalisée ({ id, with, theme, v }), ou null. */
export function planDuo(coach, plan) {
  if (!plan || plan.dictated) return null;
  const d = coach && coach.duos && coach.duos[plan.date];
  if (!d || !d.plan) return null;
  if (plan.duo && plan.duo.id === d.id) return plan.duo;
  return { id: d.id || '', v: d.plan.v === 2 ? 2 : 1, with: d.with || '', theme: d.plan.theme || 'auto' };
}

/**
 * Ma séance modifiée → plan à proposer à l'autre (4.99) : exercices, ordre, séries et repos ; ni charges ni répétitions.
 * @returns {{ plan, alone: [noms qui ne peuvent pas être partagés] }} ou null
 */
export function duoPlanFrom(state, session, current) {
  const old = cleanDuoPlan(current);
  if (!old || !session) return null;
  const alone = [];
  const seen = new Set();
  const ex = [];
  for (const e of session.exercises || []) {
    const c = catOf(liveId(e.catalogId));
    if (e.repeat || !canShare(c) || seen.has(c.id) || ex.length >= SAFE_EX) { alone.push(e.name); continue; }
    seen.add(c.id);
    const was = old.ex.find(x => x.c === c.id);
    const sets = e.method === 'max_test' ? (was ? was.sets : 3) : Number(e.baseSets) || e.sets;
    ex.push({ c: c.id, sets: clamp(sets, 1, 10, 3), reps: was ? was.reps : clamp(c.defaultGoalReps, 1, 30, 10), rest: was ? was.rest : clamp(e.restSec, MIN_REST, 300, 120), ...(was && was.g ? { g: 1 } : {}) });
  }
  if (!ex.length) return null;
  return { plan: { v: 2, theme: old.theme, min: cleanMinutes(Math.round((Number(session.estMin) || 0) / 5) * 5), ex }, alone };
}

/** Différences entre deux plans, pour les deux écrans : [{ t: 'add'|'del'|'sets'|'order', c, name, sets, was }]. */
export function duoDiff(from, to) {
  const a = cleanDuoPlan(from);
  const b = cleanDuoPlan(to);
  if (!a || !b) return [];
  const nameOf = id => catOf(id).name;
  const out = [];
  b.ex.forEach(x => {
    const was = a.ex.find(y => y.c === x.c);
    if (!was) out.push({ t: 'add', c: x.c, name: nameOf(x.c), sets: x.sets });
    else if (was.sets !== x.sets) out.push({ t: 'sets', c: x.c, name: nameOf(x.c), sets: x.sets, was: was.sets });
  });
  a.ex.filter(x => !b.ex.some(y => y.c === x.c)).forEach(x => out.push({ t: 'del', c: x.c, name: nameOf(x.c) }));
  const common = (p, q) => p.ex.map(x => x.c).filter(c => q.ex.some(y => y.c === c)).join();
  if (common(a, b) !== common(b, a)) out.push({ t: 'order' });
  return out;
}
/** Exercices proposés qui touchent une de MES douleurs signalées (noms) : prévenir, jamais bloquer. */
export const duoPainful = (state, plan) => ((cleanDuoPlan(plan) || { ex: [] }).ex).map(x => catOf(x.c)).filter(c => painFor({ catalogId: c.id, name: c.name }, getCoachSettings(state))).map(c => c.name);
/** Même séance, mêmes séries, même ordre ? */
export const sameDuo = (p, q) => { const k = x => ((cleanDuoPlan(x) || { ex: [] }).ex).map(e => `${e.c}:${e.sets}`).join(); return k(p) === k(q); };
