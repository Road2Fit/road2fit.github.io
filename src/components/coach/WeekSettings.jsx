import { useState } from 'react';
import { Art } from '../Art';
import { paceText } from '../../coach/pace';
import { coachSlotFor } from '../../coach/planning';
import { COACH_DAY_NAMES, coachDayLabel, coachDow, SPLIT_MODES } from '../../coach/settings';
import { addDaysISO } from '../../lib/dates';
import { SPORTS, sportInfo } from '../../data/sports';

// 5.9 (design D1 choisi par Gabin) : « Ma semaine », la première tuile de Coach → Réglages. On touche un jour, puis Salle,
// son sport ou Repos. Un jour peut avoir les deux (salle et sport).
const DAYS = [1, 2, 3, 4, 5, 6, 0];
const LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
export const MINUTES = [0, 45, 60, 75, 90];
const chip = on => `px-3 min-h-[2.6rem] rounded-xl text-sm font-black border ${on ? 'bg-pink-600 border-pink-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-200'}`;
const label = 'text-xs font-bold text-slate-400';

/** Durée voisine dans la liste (`dir` −1 ou 1), ou null au bout. Une durée hors liste va vers la valeur voisine. */
export function nextMinutes(cur, dir) {
  const n = Number(cur) || 0;
  const list = dir > 0 ? MINUTES.filter(m => m > n) : MINUTES.filter(m => m < n).reverse();
  return list.length ? list[0] : null;
}

/** Les sept jours : salle (rempli), sport (contour). `onPick` absent = simple aperçu (tuile). */
export function WeekDays({ coach, picked = null, onPick = null }) {
  const sp = sportInfo(coach.sport);
  return (
    <span className="wk-days">
      {DAYS.map(d => {
        const gym = !!(coach.gymSlots || {})[d];
        const sport = (coach.volleyDays || []).includes(d);
        const inside = <><span aria-hidden="true">{LETTERS[d]}</span>{(gym || sport) && <span className="wk-ico" aria-hidden="true">{gym && <Art name="dumbbell" size={17} bare />}{sport && sp.icon}</span>}</>;
        const p = { className: 'wk-day', 'data-gym': gym || undefined, 'data-sport': sport || undefined };
        if (!onPick) return <span key={d} {...p}>{inside}</span>;
        const what = [gym && 'salle', sport && sp.label].filter(Boolean).join(' et ') || 'repos';
        return <button key={d} type="button" {...p} data-testid={`wk-day-${d}`} aria-pressed={picked === d} aria-label={`${COACH_DAY_NAMES[d]} : ${what}`} onClick={() => onPick(d)}>{inside}</button>;
      })}
    </span>
  );
}

export function WeekSettings({
  coach, extraVolleyInput, setExtraVolleyInput, today, toggleGymSkip, toggleVolleyDay, toggleVolleySkip,
  upcomingGym, upcomingVolley, updateCoach,
}) {
  const [extraGymInput, setExtraGymInput] = useState('');
  const [day, setDay] = useState(() => DAYS.find(d => (coach.gymSlots || {})[d]) ?? coachDow(today));
  const sp = sportInfo(coach.sport);
  const slots = coach.gymSlots || {};
  const slot = slots[day];
  const isSport = (coach.volleyDays || []).includes(day);
  const setSlot = patch => updateCoach({ gymSlots: { ...slots, [day]: { ...(slot || { start: '18:00', end: '19:30' }), ...patch } } });
  const noSlot = () => { const next = { ...slots }; delete next[day]; return next; };
  const slotMin = () => { const m = coachSlotFor({ gymSlots: { [day]: slot } }, addDaysISO(today, (day - coachDow(today) + 7) % 7)); return m && m.min ? `${m.min} min` : 'horaires invalides'; };
  const mode = SPLIT_MODES.find(m => m.id === coach.splitMode) || SPLIT_MODES[0];
  const less = nextMinutes(coach.sessionMinutes, -1), more = nextMinutes(coach.sessionMinutes, 1);
  const minutes = Number(coach.sessionMinutes) || 0;
  const time = 'bg-slate-950 border border-slate-700 rounded-xl px-2 min-h-[2.6rem] text-white font-bold';
  return (
    <section className="space-y-4" data-testid="week-settings">
      <div className="space-y-2">
        <p className={label}>Touche un jour : salle, sport ou repos</p>
        <WeekDays coach={coach} picked={day} onPick={setDay} />
        <p className="text-base font-black text-white pt-1" data-testid="wk-picked">{COACH_DAY_NAMES[day]}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!!slot} data-testid="wk-gym" onClick={() => (slot ? updateCoach({ gymSlots: noSlot() }) : setSlot({}))} className={chip(!!slot)}>Salle</button>
          <button type="button" aria-pressed={isSport} data-testid="wk-sport" onClick={() => toggleVolleyDay(day)} className={chip(isSport)}>{coach.sport ? sp.cap : 'Sport'}</button>
          <button type="button" aria-pressed={!slot && !isSport} data-testid="wk-rest" onClick={() => updateCoach({ gymSlots: noSlot(), volleyDays: (coach.volleyDays || []).filter(d => d !== day) })} className={chip(!slot && !isSport)}>Repos</button>
        </div>
        {slot && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <input type="time" value={slot.start} aria-label="Début du créneau de salle" onChange={e => setSlot({ start: e.target.value })} className={time} />
            <span className="text-slate-400">à</span>
            <input type="time" value={slot.end} aria-label="Fin du créneau de salle" onChange={e => setSlot({ end: e.target.value })} className={time} />
            <span className="text-slate-400 font-bold">{slotMin()}</span>
          </div>
        )}
        {!Object.keys(slots).length && <p className="text-xs text-slate-400">Sans jour de salle choisi, le coach place tes séances lui-même.</p>}
      </div>

      {coach.splitMode !== 'trio' && (
        <div className="space-y-2">
          <p className={label}>Séances de muscu par semaine</p>
          <div className="grid grid-cols-5 gap-2" data-testid="wk-count">
            {[2, 3, 4, 5, 6].map(n => <button key={n} type="button" aria-pressed={coach.sessionsPerWeek === n} onClick={() => updateCoach({ sessionsPerWeek: n })} className={chip(coach.sessionsPerWeek === n)}>{n}</button>)}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className={label}>Durée d’une séance</p>
        <div className="flex items-center gap-3" data-testid="wk-minutes">
          <button type="button" aria-label="Plus court" disabled={less === null} onClick={() => updateCoach({ sessionMinutes: less })} className="wk-step">−</button>
          <span className="flex-1 text-center disp c-neon text-5xl leading-none" aria-live="polite">{minutes ? <>{minutes} <small className="text-2xl">min</small></> : 'Libre'}</span>
          <button type="button" aria-label="Plus long" disabled={more === null} onClick={() => updateCoach({ sessionMinutes: more })} className="wk-step">+</button>
        </div>
      </div>

      <div className="space-y-2">
        <p className={label}>Organisation des séances</p>
        <div className="flex flex-wrap gap-2" data-testid="split-modes">
          {SPLIT_MODES.map(m => (
            <button key={m.id} type="button" onClick={() => updateCoach(m.id === 'trio' ? { splitMode: 'trio', sessionsPerWeek: 3 } : { splitMode: m.id })} aria-pressed={mode.id === m.id} data-testid={`split-${m.id}`} className={chip(mode.id === m.id)}>{m.label}</button>
          ))}
        </div>
        <p className="text-xs text-slate-400">{mode.why}</p>
      </div>

      <div className="flex items-center gap-3">
        <label className={label} htmlFor="coach-sport">Mon sport régulier</label>
        <select id="coach-sport" value={coach.sport || ''} onChange={e => updateCoach({ sport: e.target.value })} className={`flex-1 min-w-0 ${time}`}>
          <option value="">Non précisé</option>
          {SPORTS.filter(s => s.id !== 'autre').map(s => <option key={s.id} value={s.id}>{s.cap}</option>)}
          <option value="autre">Autre sport</option>
        </select>
      </div>

      {/* 4.75 : durée estimée adaptée au rythme réel, mesuré pendant les séances guidées */}
      <div className="text-xs" data-testid="pace">
        <label className="flex items-center gap-2 text-slate-300 font-bold">
          <input type="checkbox" checked={!coach.paceOff} onChange={e => updateCoach({ paceOff: !e.target.checked })} data-testid="pace-on" className="w-4 h-4" />
          Durée estimée adaptée à mon rythme
        </label>
        {!coach.paceOff && <p className="text-slate-400 mt-1" data-testid="pace-text">{paceText() || 'Se règle toute seule à partir de ta prochaine séance guidée.'}</p>}
      </div>

      <details className="text-xs" data-testid="week-dates">
        <summary className="cursor-pointer text-sm font-black text-slate-200 min-h-[2.6rem] flex items-center">Juste une fois : annuler ou ajouter un jour ›</summary>
        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <p className="text-slate-300 font-bold"><Art name="dumbbell" />Salle</p>
            {Object.keys(coach.gymSlots || {}).length > 0 && (
              <div className="space-y-1">
                <p className="text-slate-400">Pas disponible un de ces jours-là ? Touche-le pour l’annuler :</p>
                <div className="flex flex-wrap gap-1.5">
                  {upcomingGym.map(d => {
                    const off = (coach.gymSkips || []).includes(d);
                    return (
                      <button key={d} onClick={() => toggleGymSkip(d)}
                        className={`px-2 py-1 rounded-lg border text-xs font-bold ${off ? 'bg-slate-800 border-slate-600 text-slate-500 line-through' : 'bg-emerald-600/80 border-emerald-400 text-white'}`}>
                        {coachDayLabel(d)}{off ? ' · indispo' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {/* séance exceptionnelle : un jour précis en plus, sans changer le rythme habituel */}
            <div className="space-y-1" data-testid="gym-extra">
              <p className="text-slate-400">Une séance en plus, juste une fois :</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <input type="date" min={today} value={extraGymInput} onChange={e => setExtraGymInput(e.target.value)} aria-label="Date de la séance en plus" className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white" />
                <button disabled={!extraGymInput} onClick={() => { updateCoach({ gymExtra: Array.from(new Set([...(coach.gymExtra || []), extraGymInput])).sort(), gymSkips: (coach.gymSkips || []).filter(x => x !== extraGymInput) }); setExtraGymInput(''); }} className="px-3 py-1.5 rounded-lg bg-pink-600 disabled:bg-slate-800 disabled:text-slate-400 text-white font-black">Ajouter</button>
                {(coach.gymExtra || []).filter(d => d >= today).map(d => (
                  <button key={d} onClick={() => updateCoach({ gymExtra: (coach.gymExtra || []).filter(x => x !== d) })} aria-label={`Retirer la séance en plus du ${coachDayLabel(d)}`} className="px-2 py-1 rounded-lg bg-emerald-600/80 text-white text-xs font-bold">+ {coachDayLabel(d)} ✕</button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs text-slate-300 font-bold">{sp.icon} Pas {sp.de} (ou {sp.label} en plus)</p>
            <div className="flex flex-wrap gap-1.5">
              {upcomingVolley.map(d => {
                const skipped = (coach.volleySkips || []).includes(d);
                return (
                  <button key={d} onClick={() => toggleVolleySkip(d)}
                    className={`px-2 py-1 rounded-lg border text-xs font-bold ${skipped ? 'bg-slate-800 border-slate-600 text-slate-500 line-through' : 'bg-sky-600/80 border-sky-400 text-white'}`}>
                    {sp.icon} {coachDayLabel(d)}{skipped ? ' · annulé' : ''}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">{sp.cap} exceptionnel :</span>
              <input type="date" value={extraVolleyInput} min={today} onChange={e => setExtraVolleyInput(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white" />
              <button disabled={!extraVolleyInput} onClick={() => { updateCoach({ volleyExtra: Array.from(new Set([...(coach.volleyExtra || []), extraVolleyInput])).sort() }); setExtraVolleyInput(''); }} className="px-3 py-1.5 rounded-lg bg-sky-600 disabled:bg-slate-800 disabled:text-slate-400 text-white font-black">Ajouter</button>
              {(coach.volleyExtra || []).filter(d => d >= today).map(d => (
                <button key={d} onClick={() => updateCoach({ volleyExtra: (coach.volleyExtra || []).filter(x => x !== d) })} className="px-2 py-1 rounded-lg bg-sky-600/80 text-white text-xs font-bold">{sp.icon} {coachDayLabel(d)} ✕</button>
              ))}
            </div>
          </div>
        </div>
      </details>
    </section>
  );
}
