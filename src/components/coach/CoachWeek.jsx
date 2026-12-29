import { useState } from 'react';
import { sessionFocus } from '../../coach/focus';
import { Art } from '../Art';
import { COACH_TYPES, coachDayLabel } from '../../coach/settings';
import { BodyPic } from '../ExoPic';
import { card } from './ui';
import { DayThemePicker } from './DayTheme';

// La route de la semaine (clin d'œil au nom de l'appli) : une étape par jour, la route est allumée jusqu'à aujourd'hui.
// Semaine en cours = route qui serpente ; semaine suivante = petite route presque droite.
const ROADS = [
  { w: 320, h: 424, from: 'M-20 34 C20 34 40 40 70 40', at: [[70, 40], [168, 72], [262, 122], [214, 196], [104, 232], [76, 318], [190, 372]], seg: ['C120 40 130 70 168 72', 'S262 76 262 122', 'S252 188 214 196', 'S140 196 104 232', 'S52 274 76 318', 'S140 372 190 372'], to: 'S300 376 345 400' },
  { w: 320, h: 100, from: 'M-20 40 C-6 40 6 34 22 34', at: [[22, 34], [68, 44], [114, 34], [160, 44], [206, 34], [252, 44], [298, 34]], seg: ['C40 34 50 44 68 44', 'S96 34 114 34', 'S142 44 160 44', 'S188 34 206 34', 'S234 44 252 44', 'S280 34 298 34'], to: 'S326 44 345 44' },
];

const uniq = list => Array.from(new Set(list)).sort();

// « Ma semaine » : chaque jour peut cumuler la muscu ET le sport (journée double). Toucher un jour (à venir) ouvre ses
// réglages : séance de muscu en plus juste ce jour-là (coach.gymExtra, sans changer le reste de la semaine), salle annulée
// (coach.gymSkips), sport en plus ou annulé (coach.volleyExtra / volleySkips).
export function CoachWeek({ coach = {}, cardioWeeks = [], dayShort, first, ov, plan, plannedMap, sport, today, updateCoach, gameState = null, setGameState = null, shownSession = null, shownDate = '', bodyOf }) {
  // cardio du coach : séance prévue ou faite ce jour-là (le cœur se travaille comme un muscle)
  const cardioOf = iso => {
    for (const cw of cardioWeeks) {
      if ((cw.done || []).some(d => d.iso === iso)) return { done: true, label: 'Cardio' };
      const s = (cw.sessions || []).find(x => x.iso === iso);
      if (s) return { done: false, label: `${s.minutes} min`, min: s.minutes };
    }
    return null;
  };
  const [sel, setSel] = useState(null);
  const allDays = ov.weeks.flatMap(w => w.days);
  const selDay = allDays.find(d => d.iso === sel) || null;

  // ce que montre la case « muscu » d'un jour : séance faite, prévue, séance personnalisée du coach, ou rien
  const gymOf = d => {
    if (d.gym === 'done') return { icon: '✅', label: 'Fait', done: true };
    if (plan && d.iso === plan.date) return { icon: '💪', label: 'Ma séance' };
    if (d.gym === 'planned') {
      if (plan && first && d.iso === first.iso) return null; // remplacée par la séance personnalisée
      const p = plannedMap[d.iso];
      const tf = p && ov.templates[p.templateIdx] ? sessionFocus(ov.templates[p.templateIdx].quests) : null;
      const label = d.type ? COACH_TYPES[d.type].label : tf ? tf.label : p && ov.templates[p.templateIdx] ? `Séance ${ov.templates[p.templateIdx].id}` : 'Muscu';
      return { icon: '💪', label };
    }
    return null;
  };

  const quests = (gameState && gameState.quests) || [];
  const usual = Number(coach.sessionMinutes) || 60;
  const exercisesOf = d => {
    if (shownSession && d.iso === shownDate) return shownSession.exercises;
    const p = plannedMap[d.iso];
    return p && ov.templates[p.templateIdx] ? ov.templates[p.templateIdx].quests : null;
  };
  const gymMin = d => (shownSession && d.iso === shownDate && shownSession.estMin) || usual;
  const sportDone = iso => quests.some(q => q.type === 'cardio' && (q.catalogId === `fp_${coach.sport}` || q.cardioMode === `fp_${coach.sport}`) && (q.history || []).some(h => h.date === iso));
  const partsOf = (d, g, sp, cd) => [
    g && { k: 'gym', icon: <Art name="dumbbell" size={22} bare />, label: g.label, done: !!g.done, note: d.extra && !g.done ? 'en plus' : '' },
    sp && { k: 'sport', icon: sp.icon, label: sp.label, done: d.iso < today || sportDone(d.iso) },
    cd && { k: 'cardio', icon: <Art name="heart" size={22} bare />, label: 'Cardio', done: cd.done },
  ].filter(Boolean);
  // la carte du dessous : le jour touché, sinon la prochaine séance
  const shown = selDay || allDays.find(d => d.iso >= today && d.gym !== 'done' && gymOf(d)) || allDays.find(d => d.iso >= today && (d.sportKind || cardioOf(d.iso))) || null;

  const act = patch => { if (updateCoach) updateCoach(patch); };
  const addGym = iso => act({ gymExtra: uniq([...(coach.gymExtra || []), iso]), gymSkips: (coach.gymSkips || []).filter(x => x !== iso) });
  const removeExtra = iso => act({ gymExtra: (coach.gymExtra || []).filter(x => x !== iso) });
  const skipGym = iso => act({ gymSkips: uniq([...(coach.gymSkips || []), iso]), gymExtra: (coach.gymExtra || []).filter(x => x !== iso) });
  const unskipGym = iso => act({ gymSkips: (coach.gymSkips || []).filter(x => x !== iso) });
  const addSport = iso => act({ volleyExtra: uniq([...(coach.volleyExtra || []), iso]), volleySkips: (coach.volleySkips || []).filter(x => x !== iso) });
  const removeSport = iso => (coach.volleyExtra || []).includes(iso)
    ? act({ volleyExtra: (coach.volleyExtra || []).filter(x => x !== iso) })
    : act({ volleySkips: uniq([...(coach.volleySkips || []), iso]) });

  const btn = 'px-3 py-2 rounded-lg text-xs font-black border';
  // sous la semaine qui contient ce jour
  const detail = (
    <div className="mt-3 space-y-3">
      {shown && (() => {
        const g = gymOf(shown);
        const sp = shown.sportKind === 'match' ? 'Match' : shown.sportKind ? sport.cap : '';
        const cd = cardioOf(shown.iso);
        const ex = g && !g.done ? exercisesOf(shown) : null;
        const min = g && !g.done ? gymMin(shown) : 0;
        const body = ex && ex.length ? bodyOf(ex, gameState) : null;
        return (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3" data-testid="week-next">
            <div className="flex-1 min-w-0">
              <p className="c-key text-xs font-black uppercase tracking-wide">{shown.iso === today ? 'Aujourd’hui' : coachDayLabel(shown.iso)}</p>
              <p className="disp text-white text-3xl leading-none mt-1">{[g && (g.done ? 'Séance faite' : g.label), sp, cd && 'Cardio'].filter(Boolean).join(' + ') || 'Repos'}</p>
              <p className="text-sm text-slate-400 mt-1">{[ex && ex.length ? `${ex.length} exercice${ex.length > 1 ? 's' : ''}` : '', min ? `${min} min` : '', cd && !cd.done ? `cardio ${cd.label}` : '', shown.slot && g && !g.done ? shown.slot.start : '', g && !g.done && !shown.legsOk ? 'sans jambes' : ''].filter(Boolean).join(' · ')}</p>
            </div>
            {body && body.main.length > 0 && <BodyPic {...body} className="h-28 shrink-0" />}
          </div>
        );
      })()}
      {selDay && (() => {
        const g = gymOf(selDay);
        const isSport = selDay.sportKind === 'sport';
        return (
          <div className="bg-slate-950 border border-slate-700 rounded-xl p-3 space-y-2" data-testid="week-day-panel">
            <div className="flex flex-wrap gap-2">
              {selDay.gym === 'done' ? (
                <span className="text-xs text-emerald-300 font-bold">Séance de muscu déjà faite ✅</span>
              ) : g || selDay.gym === 'planned' ? (
                selDay.extra
                  ? <button type="button" onClick={() => removeExtra(selDay.iso)} className={`${btn} bg-slate-800 border-slate-600 text-slate-100`}>Retirer la séance en plus</button>
                  : <button type="button" onClick={() => skipGym(selDay.iso)} className={`${btn} bg-slate-800 border-slate-600 text-slate-100`}>Pas de salle ce jour</button>
              ) : selDay.skipped ? (
                <button type="button" onClick={() => unskipGym(selDay.iso)} className={`${btn} bg-pink-600 border-pink-400 text-white`}>Remettre la séance</button>
              ) : (
                <button type="button" onClick={() => addGym(selDay.iso)} className={`${btn} bg-pink-600 border-pink-400 text-white`} data-testid="week-add-gym">💪 + Séance de muscu en plus</button>
              )}
              {selDay.sportKind !== 'match' && (
                isSport
                  ? <button type="button" onClick={() => removeSport(selDay.iso)} className={`${btn} bg-slate-800 border-slate-600 text-slate-100`}>Pas {sport.de} ce jour</button>
                  : <button type="button" onClick={() => addSport(selDay.iso)} className={`${btn} bg-sky-700 border-sky-500 text-white`}>{sport.icon} + {sport.cap} ce jour</button>
              )}
            </div>
            {selDay.gym === 'planned' && !plan && <DayThemePicker coach={coach} date={selDay.iso} today={today} updateCoach={updateCoach} gameState={gameState} setGameState={setGameState} prefix="week-theme" />}
          </div>
        );
      })()}
    </div>
  );

  return (
    <section className={card}>
      <h3 className="font-black text-white"><Art name="calendar" />Ma semaine</h3>
      {ov.weeks.map((w, wi) => (
        <div key={w.weekStart}>
          <p className="text-xs text-slate-400 mb-1.5">
            Semaine du {w.weekStart.slice(8, 10)}/{w.weekStart.slice(5, 7)}
            {w.matchInWeek ? ' · match' : ''}
            {w.shortfall > 0 ? ` · ${w.shortfall} séance(s) à reporter (${w.split ? 'pas assez de jours de salle libres' : 'pas assez de jours libres espacés de 48 h'})` : ''}
          </p>
          <div className={`week-road ${wi ? 'week-road-s' : ''}`} data-testid="week-road">
            {(() => {
              const r = ROADS[wi ? 1 : 0];
              const gone = w.days.filter(d => d.iso <= today).length; // étapes atteintes (aujourd'hui compris)
              const lit = gone ? [r.from, ...r.seg.slice(0, gone - 1)].join(' ') : '';
              const all = [r.from, ...r.seg, r.to].join(' ');
              return (
                <svg viewBox={`0 0 ${r.w} ${r.h}`} aria-hidden="true">
                  <path className="road-base" d={all} />
                  <path className="road-dash" d={all} />
                  {lit && <path className="road-lit" d={lit} data-testid="week-road-lit" />}
                </svg>
              );
            })()}
            {w.days.map((d, i) => {
              const g = gymOf(d);
              const sp = d.sportKind === 'match' ? { icon: '🏆', label: 'Match' } : d.sportKind ? { icon: sport.icon, label: sport.cap } : null;
              const cd = cardioOf(d.iso);
              const canEdit = d.iso >= today && !!updateCoach;
              const parts = partsOf(d, g, sp, cd);
              const isToday = d.iso === today;
              const r = ROADS[wi ? 1 : 0];
              return (
                <button
                  key={d.iso}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setSel(sel === d.iso ? null : d.iso)}
                  aria-label={`${coachDayLabel(d.iso)} : ${[g && `muscu (${g.label})`, sp && sp.label, cd && 'cardio'].filter(Boolean).join(' et ') || 'repos'}`}
                  aria-pressed={sel === d.iso}
                  data-testid={`week-day-${d.iso}`}
                  className={`week-stop ${isToday ? 'week-today' : ''} ${shown && shown.iso === d.iso ? 'week-sel' : ''}`}
                  style={{ left: `${(r.at[i][0] / r.w) * 100}%`, top: `${(r.at[i][1] / r.h) * 100}%` }}
                >
                  <span className="week-dots">
                    {parts.map(p => (
                      <span key={p.k} className={`week-dot ${p.done ? 'week-done' : ''}`} data-testid={p.k === 'cardio' ? `week-cardio-${d.iso}` : undefined}>
                        <span className="text-xl leading-none">{p.icon}</span>
                        <span className="sr-only">{p.label}{p.done ? ', fait' : ''}{p.note ? `, ${p.note}` : ''}. </span>
                      </span>
                    ))}
                    {!parts.length && <span className="week-dot week-rest"><span className="sr-only">{d.skipped ? 'Annulée' : 'Repos'}</span></span>}
                  </span>
                  <span className="week-name">
                    <span className={isToday ? 'c-key' : 'text-slate-400'}>{isToday ? 'AUJ.' : dayShort[d.dow].toUpperCase()} {wi ? '' : Number(d.iso.slice(8, 10))}</span>
                    {wi ? <span className="block text-white">{Number(d.iso.slice(8, 10))}</span> : parts.length > 0 && <span className="block text-white">{parts.map(p => p.label).join(' + ')}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {shown && w.days.some(d => d.iso === shown.iso) && detail}
        </div>
      ))}


    </section>
  );
}
