import { Art } from './Art';
import { useState } from 'react';
import { Trash2 } from '../icons';
import { formatSetsBreakdown, getSetDetailsArray } from '../lib/quests';
import { formatDayFr, getTodayISODate } from '../lib/dates';

const fmt = n => Math.round(n).toLocaleString('fr-FR');

export function DailySummary({ dailySummary, handleDeleteSessionEntry, selectedDate, setSelectedDate, weekKcal = 0 }) {
  const today = getTodayISODate();
  const { strengthKcal: muscu, cardioKcal: cardio, totalKcal: total } = dailySummary;
  // la liste des séances du jour est repliée par défaut (gain de place sur téléphone)
  const [showActs, setShowActs] = useState(false);
  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4" data-testid="day-kcal">
      <div className="flex items-center justify-between gap-3">
        <h3 className="disp text-2xl leading-none text-white">{selectedDate === today ? 'Aujourd’hui' : formatDayFr(selectedDate)}</h3>
        <label className="relative p-1.5 -m-1.5 text-slate-300" title="Choisir un autre jour">
          <Art name="calendar" size={24} bare />
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} onClick={e => { try { e.currentTarget.showPicker(); } catch (err) { /* vieux navigateur : ouverture normale */ } }} aria-label="Choisir un autre jour" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        </label>
      </div>
      <div className="flex items-end justify-between gap-3 mt-1.5">
        <p className="disp text-white leading-none text-6xl" data-testid="day-kcal-total">{fmt(total)} <span className="text-3xl">kcal</span></p>
        <p className="text-right text-xs text-slate-400 leading-tight">{selectedDate === today ? 'Cette semaine' : 'Sa semaine'}<b className="block disp text-xl text-white font-normal" data-testid="week-kcal">{fmt(weekKcal)} kcal</b></p>
      </div>
      {total > 0 && <div className="kcal-bar mt-3" role="img" aria-label={`Musculation ${muscu} kcal, cardio ${cardio} kcal`}>
        {muscu > 0 && <i className="kcal-muscu" style={{ flex: muscu }} />}
        {cardio > 0 && <i className="kcal-cardio" style={{ flex: cardio }} />}
      </div>}
      {total > 0 && (
        <div className="flex items-center justify-between mt-1.5 disp text-2xl leading-none">
          <span className="flex items-center gap-2 c-neon"><Art name="dumbbell" size={22} bare />{fmt(muscu)}</span>
          <span className="flex items-center gap-2 kcal-c">{fmt(cardio)}<Art name="runner" size={22} bare /></span>
        </div>
      )}

      {dailySummary.activities.length > 0 && (
        <button type="button" onClick={() => setShowActs(v => !v)} aria-expanded={showActs} className="mt-3 w-full text-left text-xs font-bold text-sky-300">
          {showActs ? '▾ Masquer' : '▸ Voir'} les {dailySummary.activities.length} séance(s) de ce jour
        </button>
      )}
      {dailySummary.activities.length > 0 && showActs && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap gap-2">
          {dailySummary.activities.map(act => {
            const setsArr =
              act.questType === 'strength'
                ? getSetDetailsArray(act, act.goalSets, act.goalReps)
                : [];
            return (
              <div
                key={act.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-slate-700 text-xs transition"
              >
                <span>{act.questIcon}</span>
                <span className="font-bold text-white">{act.questName}</span>
                {act.questType === 'cardio' ? (
                  <span className="text-emerald-300 font-semibold">
                    {act.value} {act.questUnit} ({act.durationMin || 25} min)
                  </span>
                ) : (
                  <span className="text-pink-300 font-semibold">
                    {act.questUnit === 'kg' ? `${act.value} kg • ` : ''}
                    [{formatSetsBreakdown(setsArr)} {act.questTimed ? 's' : 'reps'}]
                    {act.questUnit === 'reps' && !act.questTimed && (
                      <span className="ml-1 text-violet-300">
                        ({act.assistanceKg > 0 ? `Aide ${act.assistanceKg}kg` : 'Strict 0kg'})
                      </span>
                    )}
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 font-bold text-xs">
                  {act.calories || 0} kcal
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteSessionEntry(act.questId, act.id)}
                  title="Supprimer cette séance entrée par erreur"
                  className="ml-1 p-1 rounded-lg bg-slate-900 hover:bg-rose-950/80 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-500/40 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
