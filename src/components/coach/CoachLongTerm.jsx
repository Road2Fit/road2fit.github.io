import { useMemo } from 'react';
import { Art } from '../Art';
import { coachDateFR, coachFmt } from '../../coach/labels';
import { exerciseTrend, goalPlan, weeksAhead } from '../../coach/longTerm';
import { allGoals } from '../../coach/goals';
import { getCoachSettings } from '../../coach/settings';
import { getTodayISODate } from '../../lib/dates';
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

export function CoachLongTerm({ gameState, setGameState, overview }) {
  const today = getTodayISODate();
  const coach = getCoachSettings(gameState);
  const goals = allGoals(coach);
  const plans = useMemo(() => goals.map(g => goalPlan(gameState, g, today)).filter(Boolean), [gameState.quests, gameState.coach, gameState.weightHistory, today]);
  const weeks = useMemo(() => weeksAhead(gameState, today, 8), [gameState.coach, gameState.weightHistory, today]);
  const trends = useMemo(() => (gameState.quests || []).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode').map(q => exerciseTrend(q, gameState, today)).filter(t => t && t.sessions12 > 0)
    .sort((a, b) => ({ down: 0, stall: 1, unknown: 3, up: 2 }[a.status] - { down: 0, stall: 1, unknown: 3, up: 2 }[b.status])), [gameState.quests, gameState.weightHistory, today]);

  return (
    <section className={card} data-testid="coach-longterm">
      <h3 className="font-black text-white"><Art name="calendar" />Mon plan sur plusieurs semaines</h3>

      {/* objectifs projetés */}
      {plans.length === 0 && <p className="text-xs text-slate-400">Donne un objectif au coach (Réglages → Mon objectif) pour voir où tu en es et quand tu y arriveras.</p>}
      <div className="space-y-2">
        {plans.map((p, i) => (
          <div key={i} className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5" data-testid="lt-goal">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-black text-white min-w-0">{p.label}</p>
              {chip(p.status)}
            </div>
            <p className="text-xs text-slate-300">
              {p.current !== null && p.current !== undefined ? <>Aujourd’hui <b>{p.estimated ? '≈ ' : ''}{fmtV(p.current, p.unit)}</b>{p.estimated ? ' (estimé, pas encore de série sans aide)' : ''}{p.target ? <> · visé <b>{fmtV(p.target, p.unit)}</b></> : null}</> : 'Pas encore de mesure.'}
              {p.rate !== null && p.rate !== undefined ? <> · rythme <b>{sign(p.rate)}{p.unit === 'reps' ? ' rep' : ` ${p.unit}`}/sem</b></> : null}
            </p>
            {p.eta && <p className="text-xs text-slate-300" data-testid="lt-eta">À ce rythme : <b>{coachDateFR(p.eta)}</b></p>}
            {p.deadline && p.required !== null && p.status !== 'reached' && <p className="text-xs text-slate-400">Pour le {coachDateFR(p.deadline)} : il faudrait {sign(p.required)}{p.unit === 'reps' ? ' rep' : ` ${p.unit}`}/sem.</p>}
            {p.milestones && p.milestones.length > 0 && (
              <div className="flex flex-wrap gap-1.5" data-testid="lt-steps">
                {p.milestones.map(m => <span key={m.date} className="px-2 py-0.5 rounded-lg bg-slate-800 text-[11px] font-bold text-slate-200">{shortDate(m.date)} : {fmtV(m.value, p.unit)}</span>)}
              </div>
            )}
          </div>
        ))}
      </div>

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
        <div className="space-y-1.5">
          <p className="text-xs font-black text-slate-300">Ta progression sur 12 semaines</p>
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
        </div>
      )}

      {setGameState && (
        <CoachChat compact gameState={gameState} setGameState={setGameState} overview={overview}
          label="Demander un plan au coach" ask="Regarde ma progression des dernières semaines et propose-moi un plan pour les 8 prochaines semaines pour atteindre mes objectifs (semaines allégées, profils, exercices qui stagnent)." />
      )}
    </section>
  );
}
