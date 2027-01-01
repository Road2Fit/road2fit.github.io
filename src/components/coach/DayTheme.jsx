import { useState } from 'react';
import { Art } from '../Art';
import { DAY_THEMES, dayTypeOf, setDayType } from '../../coach/dayTheme';
import { AUTO_HELP, DAY_STYLES, dayStylesOf, plyoPackFor, plyoQuests, setDayStyle, toggleDayStyle } from '../../coach/contraction';
import { EXERCISE_CATALOG } from '../../data/catalog';
import { makeQuestFromCatalog } from '../../lib/questFactory';

/**
 * 4.36 : choisir le thème de la séance d'un jour (haut, bas, push, pull, complet) ; « Auto » = le coach décide.
 * 4.42-4.43 : et la ou les façons de travailler (pauses iso, tenues iso, excentrique, explosif, pliométrie) : plusieurs à la
 * fois = séance mixte (Normale + Pliométrie, Normale + Pauses iso…) ; « Auto » = le coach gère tout (rien de choisi). Pliométrie sans exercice de sauts suivi : ceux du sport sont ajoutés.
 */
export function DayThemePicker({ coach, date, today, updateCoach, gameState = null, setGameState = null, prefix = 'day-theme', customPlan = false, before = null, after = null }) {
  const [open, setOpen] = useState(null);
  if (!date || !updateCoach) return null;
  const cur = dayTypeOf(coach, date);
  const sty = dayStylesOf(coach, date);
  const pick = t => updateCoach({ dayTypes: setDayType(coach, date, t, today), ...(customPlan && coach.plan ? { plan: null, planBackup: coach.plan } : {}) });
  const toggle = id => {
    const next = toggleDayStyle(coach, date, id, today);
    const adding = id === 'plyo' && !sty.includes('plyo');
    if (adding && gameState && setGameState && !plyoQuests(gameState).length) {
      // pliométrie choisie sans exercice de sauts : on ajoute ceux du sport (ou le programme général)
      setGameState(prev => {
        const have = new Set((prev.quests || []).map(q => q.catalogId));
        const ids = plyoPackFor(prev.coach && prev.coach.sport, prev.coach).filter(x => /^ply_/.test(x));
        const list = (ids.length ? ids : plyoPackFor(null, prev.coach)).filter(x => !have.has(x));
        const fresh = list.map(x => EXERCISE_CATALOG.find(c => c.id === x)).filter(Boolean).map(c => makeQuestFromCatalog(c, prev, today, 'pliométrie').quest);
        return { ...prev, quests: [...prev.quests, ...fresh], coach: { ...prev.coach, dayStyles: next } };
      });
      return;
    }
    updateCoach({ dayStyles: next });
  };
  const chip = (id, label, on, fn, tid) => (
    <button key={id} type="button" onClick={fn} aria-pressed={on} data-testid={tid}
      className={`tap-free px-2.5 py-1.5 rounded-lg text-xs font-black border ${on ? 'bg-pink-600 border-pink-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>{label}</button>
  );
  // 4.92 (P18, choix de Gabin) : une ligne par réglage, ses options s'ouvrent au toucher (toujours montées, seulement cachées)
  const row = ({ id, icon, label, value, body, force = false }) => {
    const on = force || open === id;
    return (
      <div key={id} className="set-row">
        <button type="button" className="set-row-b" onClick={() => setOpen(open === id ? null : id)} aria-expanded={on} data-testid={`${prefix}-row-${id}`}>
          <Art name={icon} size={21} bare /><span className="set-row-l">{label}</span><span className="set-row-v">{value}</span><span className="set-row-c" aria-hidden="true">›</span>
        </button>
        <div className={on ? 'set-row-o' : 'hidden'}>{body}</div>
      </div>
    );
  };
  return (
    <div className="set-rows" data-testid={prefix}>
      {before && row(before)}
      {row({ id: 'theme', icon: 'target', label: 'Thème', value: cur ? DAY_THEMES.find(t => t.id === cur).short : 'Auto', body: <>
        {customPlan && <p className="text-[11px] text-slate-500" data-testid={`${prefix}-custom-note`}>Ta liste perso garde ses exercices ; choisir un thème la remplace par celle du coach pour ce thème.</p>}
        <div className="flex flex-wrap gap-1.5">
          {chip('auto', 'Auto', !cur, () => pick(null), `${prefix}-auto`)}
          {DAY_THEMES.map(t => chip(t.id, t.short, cur === t.id, () => pick(t.id), `${prefix}-${t.id}`))}
        </div>
      </> })}
      {row({ id: 'style', icon: 'bolt', label: 'Façon', value: sty.length ? DAY_STYLES.filter(x => sty.includes(x.id)).map(x => x.short).join(' + ') : 'Auto', body: <>
        <p className="text-xs text-slate-400">Plusieurs possibles. Pour un seul exercice : son crayon.</p>
        <div className="flex flex-wrap gap-1.5">
          {chip('auto', 'Auto', !sty.length, () => updateCoach({ dayStyles: setDayStyle(coach, date, null, today) }), `${prefix}-style-auto`)}
          {DAY_STYLES.map(s => chip(s.id, s.short, sty.includes(s.id), () => toggle(s.id), `${prefix}-style-${s.id}`))}
        </div>
        {!sty.length && <p className="text-[11px] text-slate-400" data-testid={`${prefix}-style-auto-note`}>{AUTO_HELP}</p>}
        {sty.includes('max') && (
          <label className="flex items-start gap-2 text-[11px] text-slate-300">
            <input type="checkbox" checked={!!coach.maxTest1rm} onChange={e => updateCoach({ maxTest1rm: e.target.checked })} data-testid={`${prefix}-max-1rm`} className="mt-0.5" />
            <span>Toujours un vrai test à 1 rep, même si le coach conseille d’attendre (déconseillé au début : c’est toi qui choisis)</span>
          </label>
        )}
        {sty.length > 0 && (
          <ul className="space-y-0.5" data-testid={`${prefix}-style-note`}>
            {DAY_STYLES.filter(s => sty.includes(s.id)).map(s => <li key={s.id} className="text-[11px] text-slate-400"><b className="text-slate-200">{s.label}</b> : {s.help}</li>)}
            {sty.filter(x => x !== 'plyo').length > 1 && <li className="text-[11px] text-slate-400">Séance mixte : le coach répartit ces façons entre les exercices (l’explosif sur les gros exercices). Chaque exercice reste réglable au crayon.</li>}
          </ul>
        )}
      </> })}
      {after && row(after)}
    </div>
  );
}
