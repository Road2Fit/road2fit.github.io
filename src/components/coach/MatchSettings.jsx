import { COACH_DAY_NAMES, coachDayLabel } from '../../coach/settings';

/** Coach → Réglages → « Compétitions » : une date, ou toute une saison d'un coup. */
export function MatchSettings({ addMatches, addSeries, coach, matchInput, matchList, serie, setMatchInput, setSerie, today, toggleMatch, updateCoach }) {
  return (
    <section data-testid="match-settings">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input type="date" value={matchInput} min={today} onChange={e => setMatchInput(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white" />
          <button disabled={!matchInput} onClick={() => { addMatches([matchInput]); setMatchInput(''); }} className="px-3 py-1.5 rounded-lg bg-amber-500 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-black">Ajouter</button>
        </div>
        <details className="text-xs">
          <summary className="cursor-pointer text-slate-400 font-bold">Ajouter plusieurs compétitions d’un coup</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-slate-400">Tous les</span>
            <select value={serie.dow} onChange={e => setSerie({ ...serie, dow: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white">
              {[1, 2, 3, 4, 5, 6, 0].map(d => <option key={d} value={d}>{COACH_DAY_NAMES[d].toLowerCase()}s</option>)}
            </select>
            <span className="text-slate-400">du</span>
            <input type="date" value={serie.from} onChange={e => setSerie({ ...serie, from: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white" />
            <span className="text-slate-400">au</span>
            <input type="date" value={serie.to} onChange={e => setSerie({ ...serie, to: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white" />
            <button onClick={addSeries} className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 font-bold">Ajouter</button>
          </div>
        </details>
        {matchList.length === 0 ? (
          <p className="text-xs text-slate-500">Aucune compétition à venir enregistrée.</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {matchList.map(d => (
                <button key={d} onClick={() => toggleMatch(d)} title="Retirer" className="px-2 py-1 rounded-lg bg-amber-500/90 text-slate-950 text-xs font-bold">
                  {coachDayLabel(d).slice(0, 3)} {d.slice(8, 10)}/{d.slice(5, 7)}/{d.slice(2, 4)} ✕
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{matchList.length} compétition{matchList.length > 1 ? 's' : ''} à venir. Touche une date pour la retirer.</span>
              <button onClick={() => { if (window.confirm('Retirer toutes les compétitions à venir ?')) updateCoach({ matchDates: (coach.matchDates || []).filter(d => d < today) }); }} className="text-rose-300 font-bold">Tout effacer</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
