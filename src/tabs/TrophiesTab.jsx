import { useMemo, useState } from 'react';
import { WeeklyTrophies } from '../components/WeeklyTrophies';
import { ACHIEVEMENTS_LIST } from '../data/gamification';
import { ACH_PROGRESS } from '../lib/stats';

const W = 336;
const STEP = 104;
const SEEN = 3; // trophées déjà gagnés laissés au début de la route (les autres : « Voir mes … »)
const UNIT = { sessions: ['exercice noté', 'exercices notés'], kcal: ['kcal', 'kcal'], arenaCount: ['groupe', 'groupes'], maxPerDay: ['exercice', 'exercices'], bestRun: ['jour', 'jours'], lost: ['kg', 'kg'], runKm: ['km', 'km'] };
const fmt = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR');

/** « La route des trophées » (4.80) : une étape par trophée, allumée jusqu'au prochain (en framboise). */
export function TrophiesTab({ achStats, gameState, onClaimWeekly }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(null);
  const unlocked = gameState.unlockedAchievements || [];
  const progress = ach => { const pr = ACH_PROGRESS[ach.id]; return pr ? { max: pr.max, cur: Math.min(pr.max, Number(achStats[pr.key]) || 0), unit: UNIT[pr.key] } : null; };
  const { won, next } = useMemo(() => {
    const score = a => { const p = progress(a); return a.secret ? -1 : p ? p.cur / p.max : 0; };
    return {
      won: ACHIEVEMENTS_LIST.filter(a => unlocked.includes(a.id)).sort((a, b) => unlocked.indexOf(a.id) - unlocked.indexOf(b.id)),
      next: ACHIEVEMENTS_LIST.filter(a => !unlocked.includes(a.id)).sort((a, b) => score(b) - score(a)), // le plus proche d'abord, les secrets à la fin
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.unlockedAchievements, achStats]);
  const shown = all ? won : won.slice(-SEEN);
  const stops = [...shown.map(a => ({ a, state: 'won' })), ...next.map((a, i) => ({ a, state: i || a.secret ? 'later' : 'next' }))];
  const H = stops.length * STEP + 8;
  const at = i => ({ x: i % 2 ? 236 : 100, y: 56 + i * STEP });
  // la route descend de trophée en trophée, en virages
  const path = n => { let d = `M168 0`; let p = { x: 168, y: 0 }; for (let i = 0; i < n; i++) { const q = at(i); const m = (p.y + q.y) / 2; d += `C${p.x} ${m} ${q.x} ${m} ${q.x} ${q.y}`; p = q; } return d; };
  const lit = stops.filter(s => s.state !== 'later').length;
  const isSecret = s => s.a.secret && s.state !== 'won';
  const left = a => { const p = progress(a); if (!p || p.cur >= p.max) return ''; const v = p.max - p.cur; return `Plus que ${fmt(v)} ${p.unit[v > 1 ? 1 : 0]}`; };
  const got = won.length;
  const sel = open && stops.find(s => s.a.id === open);
  const selP = sel && !isSecret(sel) && sel.state !== 'won' ? progress(sel.a) : null;
  return (
    <div className="space-y-4">
      <WeeklyTrophies gameState={gameState} onClaimWeekly={onClaimWeekly} />
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4" data-testid="trophy-road">
        <div className="flex items-end justify-between">
          <h3 className="disp text-3xl leading-none text-white">Trophées</h3>
          <p className="disp text-3xl leading-none c-neon" aria-label={`${got} trophée${got > 1 ? 's' : ''} sur ${ACHIEVEMENTS_LIST.length}`}>{got} <span className="text-xl">/ {ACHIEVEMENTS_LIST.length}</span></p>
        </div>
        {got > SEEN && <button type="button" onClick={() => setAll(v => !v)} aria-expanded={all} data-testid="trophies-all" className="mt-2 text-xs font-bold text-slate-300 underline py-1">{all ? 'Raccourcir la route' : `Voir mes ${got} trophées gagnés`}</button>}
        <div className="trophy-road" style={{ aspectRatio: `${W} / ${H}` }}>
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <path d={path(stops.length)} className="road-base" />
            <path d={path(stops.length)} className="road-dash" />
            {lit > 0 && <path d={path(lit)} className="road-lit" />}
          </svg>
          {stops.map((s, i) => {
            const p = at(i);
            return (
              <button key={s.a.id} type="button" onClick={() => setOpen(s.a.id)} data-state={s.state} data-testid={`trophy-${s.a.id}`} data-side={i % 2 ? 'left' : 'right'}
                className="trophy-stop" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}>
                <span className="trophy-medal">{isSecret(s) ? '❔' : s.a.icon}</span>
                <span className="trophy-name">
                  {s.state === 'next' && left(s.a) && <small className="c-key">{left(s.a)}</small>}
                  <b className={s.state === 'next' ? 'disp' : ''}>{isSecret(s) ? 'Trophée secret' : s.a.title}</b>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {sel && (
        <div className="fixed inset-0 z-[70] bg-black/70 flex items-end sm:items-center justify-center p-3 overflow-y-auto" style={{ margin: 0 }} onClick={() => setOpen(null)}>
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 text-center space-y-3" role="dialog" aria-label="Trophée" data-testid="trophy-detail" onClick={e => e.stopPropagation()}>
            <div className="trophy-stop trophy-big" data-state={sel.state}><span className="trophy-medal">{isSecret(sel) ? '❔' : sel.a.icon}</span></div>
            <h4 className="disp text-3xl leading-none text-white">{isSecret(sel) ? 'Trophée secret' : sel.a.title}</h4>
            <p className="text-sm text-slate-300">{isSecret(sel) ? 'Continue à t’entraîner pour le découvrir…' : sel.a.desc}</p>
            {selP && (
              <div>
                <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden"><div className="h-full switch-on" style={{ width: `${(selP.cur / selP.max) * 100}%` }} /></div>
                <p className="disp text-xl mt-1 text-white">{fmt(selP.cur)} / {fmt(selP.max)} {selP.unit[1]}</p>
              </div>
            )}
            <p className="text-sm font-bold c-neon">{sel.state === 'won' ? `Gagné : +${sel.a.xpBonus} EXP` : `Bonus : +${sel.a.xpBonus} EXP`}</p>
            <button type="button" onClick={() => setOpen(null)} className="w-full py-3 rounded-2xl bg-slate-800 text-white font-black">Fermer</button>
          </div>
        </div>
      )}
    </div>
  );
}
