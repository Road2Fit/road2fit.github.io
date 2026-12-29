import { useMemo, useState } from 'react';
import { BodyPic, ExoPic, PosePic } from '../ExoPic';
import { goalProgress } from '../../coach/goal';
import { goalJumps } from '../../coach/goalSetup';
import { coachFmt } from '../../coach/labels';
import { exerciseTrend, goalPlan, weeksAhead } from '../../coach/longTerm';
import { allGoals } from '../../coach/goals';
import { coachRealEntries, getCoachSettings } from '../../coach/settings';
import { addDaysISO, getTodayISODate } from '../../lib/dates';
import { CoachChat } from './CoachChat';
import { card } from './ui';

// 4.61 (Gabin : « le coach doit voir au long terme ») : « Mon plan » : objectifs projetés (rythme, date estimée, étapes),
// les 8 prochaines semaines, et la progression de chaque exercice sur 12 semaines.
const STATUS = {
  reached: ['Atteint', 'bg-emerald-600/30 text-emerald-200 border-emerald-500/50'],
  on_track: ['Dans les temps', 'bg-emerald-600/30 text-emerald-200 border-emerald-500/50'],
  up: ['Progresse', 'bg-emerald-600/20 text-emerald-200 border-emerald-500/40'],
  behind: ['En retard', 'bg-amber-600/25 text-amber-200 border-amber-500/50'],
  stall: ['Stagne', 'bg-amber-600/25 text-amber-200 border-amber-500/50'],
  down: ['Recule', 'bg-rose-600/25 text-rose-200 border-rose-500/50'],
  unknown: ['Pas assez de séances', 'bg-slate-800 text-slate-300 border-slate-700'],
};
const chip = s => { const [l, c] = STATUS[s] || STATUS.unknown; return <span className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-black ${c}`} data-testid={`status-${s}`}>{l}</span>; };
const fmtV = (v, unit) => (v === null || v === undefined ? '—' : `${coachFmt(v)}${unit === 'reps' ? ' reps' : unit === 's' ? ' s' : unit ? ` ${unit}` : ''}`);
const sign = v => `${v > 0 ? '+' : ''}${coachFmt(v)}`;
const SHORT = { hypertrophie: 'Muscle', puissance: 'Force', endurance: 'Endurance' };
const shortDate = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Petites barres : une par semaine (vide = pas de séance). */
function Spark({ values }) {
  const v = values.filter(x => x !== null);
  if (!v.length) return null;
  const lo = Math.min(...v) * 0.97, hi = Math.max(...v);
  return (
    <svg viewBox={`0 0 ${values.length * 8} 24`} className="w-16 h-5 shrink-0" aria-hidden="true">
      {values.map((x, i) => (x === null ? <rect key={i} x={i * 8 + 2} y={22} width={4} height={2} rx={1} fill="#334155" /> : <rect key={i} x={i * 8 + 1} y={24 - Math.max(3, ((x - lo) / Math.max(1e-6, hi - lo)) * 22)} width={6} height={Math.max(3, ((x - lo) / Math.max(1e-6, hi - lo)) * 22)} rx={1.5} fill="currentColor" />))}
    </svg>
  );
}

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** Date estimée, dite simplement : « mi-février », « début mars 2027 » (l'estimation n'est pas au jour près). */
export const aboutDate = (iso, today) => {
  const d = Number(iso.slice(8, 10));
  return `${d <= 10 ? 'début ' : d <= 20 ? 'mi-' : 'fin '}${MONTHS[Number(iso.slice(5, 7)) - 1]}${iso.slice(0, 4) !== today.slice(0, 4) && Number(iso.slice(5, 7)) >= Number(today.slice(5, 7)) ? ` ${iso.slice(0, 4)}` : ''}`;
};
const dayMonth = iso => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const pctOf = (p, state, today) => { const g = goalProgress(state, p.goal, today); return p.status === 'reached' ? 100 : (g && g.pct) || 0; };

/**
 * 4.87.1 : un objectif sans chiffre (sport, explosivité, mobilité, santé) se suit par son programme :
 * combien de ses exercices ont été travaillés ces 4 semaines (« À mesurer » n'avait pas de sens).
 */
export function programDone(state, goal, today) {
  const ids = new Set([...(goal.questIds || []), ...((goal.gesture && goal.gesture.ids) || []), ...(goal.gesture ? [] : goalJumps(goal).ids)]);
  const list = (state.quests || []).filter(q => ids.has(q.id) || ids.has(q.catalogId));
  const since = addDaysISO(today, -28);
  return list.length ? { done: list.filter(q => coachRealEntries(q).some(e => e.date > since && e.date <= today)).length, total: list.length } : null;
}
const NO_NUMBER = ['sport', 'power', 'mobility', 'health', 'general'];
const SPORT_PIC = { volley: 'ply_approach_jump', escalade: 'fp_dead_hang' };
const SPORT_POSE = { cyclisme: 'hero', natation: 'hero', combat: 'hero', danse: 'victory' };

/** Image de l'objectif : le geste de l'exercice, le muscle visé, sinon mon personnage. */
function PlanPic({ p, state }) {
  const g = p.goal;
  const q = g.questId ? (state.quests || []).find(x => x.id === g.questId) : null;
  if (q) return <ExoPic catalogId={q.catalogId} name={q.name} play bare className="w-full h-full" fallback={<PosePic posture="hero" className="w-full h-full" />} />;
  if (g.kind === 'muscle' && g.arena) return <BodyPic main={[g.arena]} side={g.arena === 'Dos' ? 'back' : 'front'} className="h-full" />;
  if (g.kind === 'sport' && SPORT_PIC[g.sport]) return <ExoPic catalogId={SPORT_PIC[g.sport]} play bare className="w-full h-full" fallback={<PosePic posture="run" className="w-full h-full" />} />;
  if (g.kind === 'sport' && SPORT_POSE[g.sport]) return <PosePic posture={SPORT_POSE[g.sport]} className="w-full h-full" />;
  return <PosePic posture={{ weight: 'base', sport: 'run', power: 'bolt', health: 'victory' }[g.kind] || 'hero'} className="w-full h-full" />;
}

function PlanPoster({ p, state, today }) {
  const known = p.current !== null && p.current !== undefined;
  const free = NO_NUMBER.includes(p.goal.kind);
  const prog = free ? programDone(state, p.goal, today) : null;
  const unit = p.unit === 'reps' ? 'reps' : p.unit || '';
  return (
    <div className="plan-poster" data-testid="lt-goal">
      <div className="plan-top">
        <div className="plan-pic"><PlanPic p={p} state={state} /></div>
        <div className="plan-num">
          {known ? <p className={`disp c-neon leading-[0.85] ${coachFmt(p.current).length > 3 ? 'text-7xl' : 'text-8xl'}`}>{p.estimated && <span className="text-5xl">≈</span>}{coachFmt(p.current)}</p> : prog ? <><p className="disp c-neon text-8xl leading-[0.85]">{prog.done}</p><p className="disp text-2xl leading-tight text-white">sur {prog.total} exercices</p><p className="text-sm font-bold text-slate-300">faits ces 4 semaines</p></> : free ? null : <p className="disp text-3xl leading-none text-slate-300">À mesurer</p>}
          {p.target > 0 && <p className="disp text-2xl leading-tight text-white">{p.goal.kind === 'weight' ? 'vers' : 'sur'} {coachFmt(p.target)} {unit}</p>}
        </div>
      </div>
      <div className="px-4 pt-3 pb-4 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <p className="disp text-2xl leading-tight text-white min-w-0">{p.label}</p>
          {!free && chip(p.status)}
        </div>
        {prog && <div className="flex"><span className="goal-track qp-track"><span className="goal-fill" style={{ width: `${Math.round((prog.done / prog.total) * 100)}%` }} /></span></div>}
        {known && p.target > 0 && <div className="flex"><span className="goal-track qp-track"><span className="goal-fill" style={{ width: `${pctOf(p, state, today)}%` }} /></span></div>}
        {(p.eta || p.deadline) && p.status !== 'reached' && (
          <p className="flex flex-wrap justify-between gap-x-3 text-sm font-bold text-slate-300">
            {p.eta && <span data-testid="lt-eta">À ce rythme : <b className="c-key">{aboutDate(p.eta, today)}</b></span>}
            {p.deadline && <span>Prévu pour le {dayMonth(p.deadline)}</span>}
          </p>
        )}
        {p.milestones && p.milestones.length > 1 && (
          <div className="plan-steps" data-testid="lt-steps">
            {p.milestones.map(m => <span key={m.date}><b className="disp">{fmtV(m.value, p.unit)}</b><small>{dayMonth(m.date)}</small></span>)}
          </div>
        )}
        {(p.estimated || (p.rate !== null && p.rate !== undefined)) && (
          <p className="text-xs text-slate-400">{p.rate !== null && p.rate !== undefined ? <>Rythme : {sign(p.rate)}{p.unit === 'reps' ? ' rep' : ` ${p.unit}`} par semaine{p.deadline && p.required ? `, il en faudrait ${sign(p.goal.kind === 'weight' && p.target < p.current ? -p.required : p.required)}` : ''}.</> : null}{p.estimated ? ' Valeur estimée, pas encore de série sans aide.' : ''}</p>
        )}
      </div>
    </div>
  );
}

export function CoachLongTerm({ gameState, setGameState, overview }) {
  const today = getTodayISODate();
  const coach = getCoachSettings(gameState);
  const goals = allGoals(coach);
  const plans = useMemo(() => goals.map(g => goalPlan(gameState, g, today)).filter(Boolean), [gameState.quests, gameState.coach, gameState.weightHistory, today]);
  const [sel, setSel] = useState(0);
  const top = plans[sel] || plans[0] || null;
  const weeks = useMemo(() => weeksAhead(gameState, today, 8), [gameState.coach, gameState.weightHistory, today]);
  const trends = useMemo(() => (gameState.quests || []).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode').map(q => exerciseTrend(q, gameState, today)).filter(t => t && t.sessions12 > 0)
    .sort((a, b) => ({ down: 0, stall: 1, unknown: 3, up: 2 }[a.status] - { down: 0, stall: 1, unknown: 3, up: 2 }[b.status])), [gameState.quests, gameState.weightHistory, today]);

  return (
    <section className={card} data-testid="coach-longterm" aria-label="Mon plan sur plusieurs semaines">
      {/* 4.87 « La grande affiche » (choix de Gabin) : un objectif en grand, les autres dessous (les toucher les met en grand) */}
      {plans.length === 0 && <p className="text-sm text-slate-300">Donne un objectif au coach (Réglages → Mon objectif) pour voir où tu en es et quand tu y arriveras.</p>}
      {top && <PlanPoster p={top} state={gameState} today={today} />}
      {plans.length > 1 && (
        <div className="space-y-2">
          {plans.map((p, i) => { const prog = NO_NUMBER.includes(p.goal.kind) ? programDone(gameState, p.goal, today) : null; return p === top ? null : (
            <button key={i} type="button" onClick={() => setSel(i)} className="plan-mini" data-testid="lt-mini" aria-label={`Voir en grand : ${p.label}`}>
              <span className="plan-mini-pic"><PlanPic p={p} state={gameState} /></span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-bold text-white leading-tight line-clamp-2">{p.label}</span>
                {p.target > 0 && p.current !== null && p.current !== undefined && <span className="mt-1.5 flex items-center gap-2"><span className="goal-track qp-track"><span className="goal-fill" style={{ width: `${pctOf(p, gameState, today)}%` }} /></span></span>}
                {prog && <span className="mt-1.5 flex items-center"><span className="goal-track qp-track"><span className="goal-fill" style={{ width: `${Math.round((prog.done / prog.total) * 100)}%` }} /></span></span>}
              </span>
              {prog && <span className="disp c-neon text-2xl leading-none whitespace-nowrap" aria-label={`${prog.done} exercices sur ${prog.total} faits ces 4 semaines`}>{prog.done}<span className="text-base text-slate-400"> / {prog.total}</span></span>}
              {p.current !== null && p.current !== undefined && <span className="disp c-neon text-2xl leading-none whitespace-nowrap">{coachFmt(p.current)}{p.target ? <span className="text-base text-slate-400"> / {coachFmt(p.target)}</span> : null}</span>}
            </button>
          ); })}
        </div>
      )}

      {/* les 8 prochaines semaines */}
      <div className="space-y-1.5">
        <p className="text-xs font-black text-slate-300">Les 8 prochaines semaines</p>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1" data-testid="lt-weeks">
          {weeks.map(w => (
            <div key={w.weekStart} className={`shrink-0 w-[4.2rem] rounded-lg border px-1 py-1 text-center ${w.deload ? 'border-sky-500/60 bg-sky-900/30' : 'border-slate-800 bg-slate-950'}`}>
              <p className="text-[10px] font-bold text-slate-400">{shortDate(w.weekStart)}</p>
              <p className="text-[11px] font-black text-white leading-tight">{w.deload ? 'Allégée' : SHORT[w.profile] || 'Auto'}</p>
              {w.cycle && <p className="text-[10px] text-slate-500">cycle {w.cycle}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* progression par exercice sur 12 semaines */}
      {trends.length > 0 && (
        <details className="group">
          <summary className="text-sm font-bold text-slate-300 py-2">Ta progression sur 12 semaines</summary>
          <div className="divide-y divide-slate-800" data-testid="lt-trends">
            {trends.map(t => (
              <div key={t.questId} className="flex items-center gap-2 py-1.5" data-testid="lt-trend">
                <span className="flex-1 min-w-0 text-xs font-bold text-white truncate">{t.name}</span>
                <span className={t.status === 'up' ? 'text-emerald-400' : t.status === 'down' ? 'text-rose-400' : 'text-amber-300'}><Spark values={t.weekly} /></span>
                {t.change12 !== null && <span className="text-right text-[11px] font-bold text-slate-300">{`${t.change12 > 0 ? '+' : ''}${coachFmt(t.change12)} %`}</span>}
                {chip(t.status)}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">Une barre par semaine : ta meilleure série (charge × reps), ou ta meilleure tenue.</p>
        </details>
      )}

      {setGameState && (
        <CoachChat compact gameState={gameState} setGameState={setGameState} overview={overview}
          label="Demander un plan au coach" ask="Regarde ma progression des dernières semaines et propose-moi un plan pour les 8 prochaines semaines pour atteindre mes objectifs (semaines allégées, profils, exercices qui stagnent)." />
      )}
    </section>
  );
}
