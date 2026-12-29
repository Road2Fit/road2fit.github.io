import { Art } from '../Art';
import { useState } from 'react';
import { coachFmt } from '../../coach/labels';
import { coachSuggestExercises } from '../../coach/suggest';
import { card } from './ui';
import { pick } from '../../edition';
import { isOptimized, isPro } from '../../data/muscles';
import { proBalance, proSuggest } from '../../coach/proBalance';
import { sportLoad } from '../../coach/sportLoad';
import { SETS_PER_HOUR, SPORT_MUSCLE_SOURCES } from '../../data/sportMuscles';
import { getTodayISODate } from '../../lib/dates';
import { EVIDENCE_LABEL, VOLUME_SOURCES } from '../../data/volumeSources';
import { MuscleBars } from './MuscleBars';
import { MuscleBodyMap } from './MuscleBodyMap';

const COLOR = { good: 'bg-emerald-500', mid: 'bg-amber-400', low: 'bg-rose-500', high: 'bg-violet-400' };

export function CoachBalance({ balance, heart = null, gameState, lowRows, onAddExercise }) {
  const [showSources, setShowSources] = useState(false);
  const [details, setDetails] = useState(false); // par défaut : les barres seules, le détail se déroule au clic
  const optimized = isOptimized();
  // 4.66 : mode Pro : détail des portions de chaque muscle
  const pro = isPro() && gameState ? proBalance(gameState, getTodayISODate()) : null;
  // 4.67 : sport et cardio comptés au prorata des muscles sollicités
  const sport = gameState ? sportLoad(gameState, getTodayISODate()) : { list: [] };
  const [showSport, setShowSport] = useState(false);
  const alerts = balance.alerts || [];
  const profileLabel = { puissance: 'force', hypertrophie: 'prise de muscle', endurance: 'endurance de force' }[balance.profile];
  return (
    <section className={card}>
      <h3 className="font-black text-white"><Art name="scale" />Équilibre des {pick('arènes', 'groupes musculaires')} <span className="text-xs text-slate-400 font-semibold">(moyenne sur 4 semaines)</span></h3>
      <MuscleBars rows={balance.rows} optimized={optimized} />
      {sport.list.length > 0 && (
        <div className="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-xl p-2.5 space-y-1" data-testid="balance-sport">
          <p>
            <b className="text-slate-100">Sport et cardio comptés :</b>{' '}
            {sport.list.map(a => `${a.name} (${coachFmt(Math.round(a.minutes / 6) / 10)} h)`).join(', ')}
            <span className="text-slate-500"> · 4 dernières semaines</span>
          </p>
          <button type="button" onClick={() => setShowSport(v => !v)} className="underline text-slate-400" data-testid="balance-sport-how">{showSport ? 'Masquer' : 'Comment c’est compté ?'}</button>
          {showSport && (
            <div className="text-slate-400 space-y-1" data-testid="balance-sport-detail">
              {sport.list.map(a => (
                <p key={a.name}><b className="text-slate-300">{a.name}</b> : {Object.entries(a.muscles).sort((x, y) => y[1] - x[1]).map(([m, w]) => `${m}${w >= 1 ? ' (beaucoup)' : w >= 0.5 ? '' : ' (un peu)'}`).join(', ')}.</p>
              ))}
              <p>Une heure de sport compte pour environ {coachFmt(SETS_PER_HOUR)} série par semaine sur un muscle très sollicité, moitié pour un muscle sollicité, un quart pour un peu ; plus si ton ressenti était élevé. C’est une estimation de l’appli : aucune étude ne convertit le sport en séries, et le sport fait moins grossir le muscle que la musculation. Quand musculation + sport atteignent la cible d’un groupe, le coach y met une série de moins.</p>
              <ul className="list-disc pl-4 space-y-0.5" data-testid="balance-sport-sources">
                {SPORT_MUSCLE_SOURCES.map(x => <li key={x.id}><b className="text-slate-300">{x.short}</b> : {x.text}</li>)}
                <li>Pour les autres sports, les muscles sont un repère d’après le geste (pas d’étude trouvée qui les classe).</li>
              </ul>
            </div>
          )}
        </div>
      )}
      <button type="button" onClick={() => setDetails(v => !v)} aria-expanded={details} data-testid="balance-details" className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100">
        {details ? '▾ Masquer le détail' : `▸ Voir le détail par groupe${lowRows.length || alerts.length ? ' et les conseils' : ''}`}
      </button>
      {details && <>
      <MuscleBodyMap rows={balance.rows} heart={heart} pro={pro} />
      <div className="space-y-2">
        {balance.rows.map(r => {
          const color = COLOR[r.status] || COLOR.low;
          const scale = optimized ? r.band.max : r.band.good;
          return (
            <div key={r.arena}>
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-bold text-slate-200">{r.arena}</span>
                <span className="text-slate-400 text-right">
                  {coachFmt(r.avg)} séries/sem.{r.sport > 0 ? <span data-testid={`row-sport-${r.arena}`}> (dont {coachFmt(r.sport)} sport)</span> : null} · cible {r.band.min}-{r.band.good}{optimized ? ` (max ${r.band.max})` : '+'} · {coachFmt(r.perWeekFreq)} séance(s)/sem.
                </span>
              </div>
              <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden mt-1">
                <div className={`h-full ${color}`} style={{ width: `${Math.min(100, (r.avg / scale) * 100)}%` }} />
                {optimized && <div className="absolute top-0 h-full w-px bg-white/50" style={{ left: `${Math.min(100, (r.band.good / scale) * 100)}%` }} title="Cible" />}
              </div>
              {optimized && (r.missing > 0 || r.status === 'high') && (
                <p className="text-xs text-slate-400 mt-0.5">
                  {r.status === 'high'
                    ? 'Au-delà du volume utile : les séries en plus rapportent peu et fatiguent. Tu peux en retirer ou les mettre ailleurs.'
                    : `Il te manque environ ${r.missing} série${r.missing > 1 ? 's' : ''} par semaine pour atteindre la cible.`}
                  {r.band.evidence !== 'forte' && <span className="text-slate-500"> ({EVIDENCE_LABEL[r.band.evidence]})</span>}
                </p>
              )}
              {pro && (pro.byParent[r.arena] || []).length > 1 && (
                <ul className="mt-1 ml-2 pl-2 border-l border-slate-700 space-y-0.5" data-testid={`pro-${r.arena}`}>
                  {pro.byParent[r.arena].map(p => {
                    const sug = p.lagging ? proSuggest(gameState, p.id, 1) : null;
                    return (
                      <li key={p.id} className="text-xs" data-testid={`pro-row-${p.id}`}>
                        <span className={p.lagging ? 'text-orange-300 font-bold' : 'text-slate-300'}>{p.short}</span>
                        <span className="text-slate-500"> · {coachFmt(p.avg)} séries/sem.{p.lagging ? ' · en retard sur le reste du muscle' : ''}</span>
                        {sug && (sug.mine[0]
                          ? <span className="block text-slate-400">Tu as déjà {sug.mine[0].name} : demande-le plus souvent au coach.</span>
                          : sug.add[0] && <button type="button" onClick={() => onAddExercise(sug.add[0].id)} data-testid={`pro-add-${p.id}`} className="ml-1 px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-100 font-bold">+ {sug.add[0].name}</button>)}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {optimized ? (
        <div className="text-xs text-slate-500 space-y-1">
          <button type="button" onClick={() => setShowSources(v => !v)} className="underline text-slate-400" data-testid="toggle-sources">
            {showSources ? 'Masquer' : 'Voir'} les études derrière ces repères
          </button>
          {showSources && (
            <ul className="space-y-1 list-disc pl-4" data-testid="sources-list">
              {VOLUME_SOURCES.map(s => <li key={s.id}><b className="text-slate-300">{s.short}</b> : {s.text}</li>)}
              <li>Pour les mollets, avant-bras, abdominaux, lombaires, adducteurs/abducteurs et obliques, on n’a pas trouvé d’étude directe : ces repères sont des estimations prudentes.</li>
            </ul>
          )}
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          Repères : au moins 2 séances par semaine par groupe (Schoenfeld 2016) et environ 10 séries/semaine pour gagner du muscle (Schoenfeld 2017). Pendant une perte de poids, 6 séries ou plus suffisent généralement pour conserver sa masse musculaire (Spiering 2021).
        </p>
      )}
      {balance.ratio !== null && (
        <p className="text-xs text-slate-300">
          Haut du corps : <b>{balance.push}</b> séries de poussée contre <b>{balance.pull}</b> de tirage (rapport tirage/poussée {coachFmt(balance.ratio)}).{' '}
          {balance.ratio < 0.8 ? 'Pense à ajouter du tirage (dos, oiseau, face pull) pour équilibrer les épaules.' : balance.ratio > 1.6 ? 'Tu tires beaucoup plus que tu ne pousses : un peu plus de poussée équilibrerait.' : 'Bon équilibre.'}{' '}
          <span className="text-slate-500">(Pratique courante, preuves limitées.)</span>
        </p>
      )}
      {alerts.map(al => (
        <div key={al.id} className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 space-y-1.5" data-testid={`alert-${al.id}`}>
          <p>{al.text}</p>
          <div className="flex flex-wrap gap-1.5">
            {al.arenas.flatMap(a => coachSuggestExercises(gameState, a, 2)).map(c => (
              <button key={c.id} onClick={() => onAddExercise(c.id)} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold">
                + {c.name}
              </button>
            ))}
          </div>
        </div>
      ))}
      {lowRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-rose-300">Groupes à travailler davantage :</p>
          {lowRows.map(r => {
            const sug = coachSuggestExercises(gameState, r.arena, 2);
            if (!sug.length) return null;
            return (
              <div key={r.arena} className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-300 font-bold">{r.arena} :</span>
                {sug.map(c => (
                  <button key={c.id} onClick={() => onAddExercise(c.id)} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold">
                    + {c.name}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
      </>}
    </section>
  );
}
