import { useEffect, useMemo, useRef } from 'react';
import { Art } from '../Art';
import { ExoPic, PosePic } from '../ExoPic';
import { cleanText } from '../../edition';
import { formatDayFr, addDaysISO } from '../../lib/dates';
import { nextSessionOf } from '../../coach/sessionDiff';
import { sessionFocus } from '../../coach/focus';

// 4.88 : les trois écrans de « Parle à ton coach » choisis par Gabin : le coach en personne (G16A), sa proposition en
// images avant → après (G17A), la route des changements (G19A).

const COACH_LOOK = {
  skin: 's3', body: 'm', hair: 'short', hairColor: 'black', top: 'tee', topColor: 'graphite',
  bottom: 'joggers', bottomColor: 'black', shoeColor: 'lime', items: { head: 'cap_black' },
};

/** Ce que le coach dit en t'accueillant : ta prochaine séance, en une phrase. */
export function helloText(state, today) {
  const raw = String((state && state.heroName) || '').trim();
  const hello = `Salut${raw && !/^Dresseur/i.test(raw) ? ` ${raw}` : ''} !`;
  let s = null;
  try { s = nextSessionOf(state, today); } catch { s = null; }
  if (!s || !s.date || !(s.exercises || []).length) return `${hello} De quoi as-tu besoin ?`;
  const day = s.date === today ? 'Aujourd’hui' : s.date === addDaysISO(today, 1) ? 'Demain' : formatDayFr(s.date).replace(/^./, c => c.toUpperCase());
  const fc = sessionFocus(s.exercises);
  const what = s.maxTest ? 'test de max' : s.duo ? 'séance à deux' : fc ? fc.label.toLowerCase() : 'ta séance';
  return `${hello} ${day}, ${what}. On change quelque chose ?`;
}

/** Le coach debout dans son cercle de néon, sa phrase dans une bulle. `alive` : il écoute ou réfléchit. */
export function CoachHero({ text, alive = false }) {
  return (
    <div className="talk-hero" data-testid="coach-hero">
      <p className="talk-bubble" data-testid="coach-hello">{text}</p>
      <div className="talk-stage">
        <span className={`talk-ring ${alive ? 'talk-alive' : ''}`} aria-hidden="true" />
        <PosePic posture="hero" avatar={COACH_LOOK} className="talk-body" />
      </div>
    </div>
  );
}

const PIC = 'w-24 self-stretch shrink-0';

/** La prochaine séance, avant → après : ce qui change en images, le reste en une ligne. `cmp` : compareSessions(). */
export function SessionPreview({ cmp }) {
  const moved = cmp.rows.filter(r => r.kind !== 'same');
  const same = cmp.rows.filter(r => r.kind === 'same');
  if (!moved.length && !cmp.date && !cmp.order) return <p className="text-sm text-amber-200" data-testid="coach-chat-preview-none">Rien ne change dans ta prochaine séance.</p>;
  const min = cmp.min;
  return (
    <div className="space-y-2" data-testid="coach-chat-preview">
      <div className="flex items-end justify-between gap-3">
        <h4 className="disp text-2xl leading-none text-white">Ta séance</h4>
        {min && min[1] > 0 && (
          <p className="disp leading-none whitespace-nowrap">
            {min[0] > 0 && min[0] !== min[1] && <><s className="text-xl text-slate-500 mr-2">{min[0]}</s><span className="sr-only"> → </span> </>}
            <span className={min[0] !== min[1] ? 'text-4xl c-neon' : 'text-2xl text-slate-300'}>{min[1]} min</span>
          </p>
        )}
      </div>
      {cmp.date && <p className="text-sm font-bold text-slate-200">{cmp.date[0] && <><s className="text-slate-500">{formatDayFr(cmp.date[0])}</s> → </>}<span className="c-neon">{cmp.date[1] ? formatDayFr(cmp.date[1]) : 'plus de séance'}</span></p>}
      {moved.map(r => (
        <div key={r.id} data-testid={`preview-${r.kind}`} className={`flex items-stretch gap-3 min-h-[4.75rem] rounded-2xl border overflow-hidden bg-slate-900 ${r.kind === 'removed' ? 'border-slate-800' : 'border-slate-700'}`}>
          <ExoPic catalogId={r.catalogId} name={r.name} className={`${PIC} ${r.kind === 'removed' ? 'opacity-40' : ''}`} fallback={<span className="w-full h-full flex items-center justify-center"><Art name="dumbbell" size={30} bare /></span>} />
          <div className="min-w-0 flex-1 py-2 pr-3 self-center">
            <p className={`text-sm font-black leading-tight ${r.kind === 'removed' ? 'text-slate-500 line-through' : 'text-white'}`}>{r.name}</p>
            {r.kind === 'removed' ? <p className="text-sm font-black c-key">Retiré</p> : (
              <p className="disp text-xl leading-tight">
                {r.kind === 'changed' && <><s className="text-slate-500">{r.before}</s> <span className="text-slate-500">→</span> </>}
                <span className="c-neon">{r.after}</span>
                {r.kind === 'added' && <span className="talk-new">Nouveau</span>}
              </p>
            )}
          </div>
        </div>
      ))}
      {cmp.order && <p className="text-xs font-bold text-slate-300">L’ordre des exercices change.</p>}
      {same.length > 0 && <p className="text-xs text-slate-400" data-testid="preview-same">Pareil : {same.map(r => r.name).join(', ')}</p>}
    </div>
  );
}

const dayOf = at => new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const hourOf = at => new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// un morceau de route par étape ; les bouts sont verticaux et au même endroit : les morceaux se suivent sans cassure
function Stop({ i, last, tone, children, ...rest }) {
  const x = i % 2 ? 34 : 20;
  const d = `M27 0C27 25 ${x} 25 ${x} 50${last ? '' : `C${x} 75 27 75 27 100`}`;
  return (
    <li className="talk-stop" {...rest}>
      <svg viewBox="0 0 54 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="talk-road" d={d} />
        <path className="talk-line" d={d} />
      </svg>
      <span className={`talk-dot talk-dot-${tone}`} style={{ left: `${x}px` }} aria-hidden="true" />
      <div className={`talk-card ${tone === 'now' ? 'talk-card-now' : tone === 'off' ? 'opacity-60' : ''}`}>{children}</div>
    </li>
  );
}

/** Chaque changement fait par le coach = une étape, du plus ancien (en haut) au plus récent (en bas). */
export function DecisionRoad({ log, waiting = [], canUndo, onUndo, onOpen }) {
  const end = useRef(null);
  useEffect(() => { if (end.current && end.current.scrollIntoView) end.current.scrollIntoView({ block: 'end' }); }, []);
  const n = log.length + waiting.length;
  const undoable = useMemo(() => new Set(log.filter(c => canUndo(c.id)).map(c => c.id)), [log, canUndo]);
  if (!n) return <p className="text-sm text-slate-400 text-center py-10">Aucun changement pour l’instant.</p>;
  return (
    <ol data-testid="coach-changes">
      {log.map((c, i) => {
        const off = c.status === 'undone';
        return (
          <Stop key={c.id} i={i} last={i === n - 1} tone={off ? 'off' : 'done'} data-testid="coach-change">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-400">{dayOf(c.at)} · {hourOf(c.at)}</span>
              {off ? <span className="text-slate-400 font-bold">Annulé</span>
                : undoable.has(c.id) ? <button type="button" onClick={() => onUndo(c.id)} data-testid="coach-change-undo" className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 font-bold">Annuler</button>
                  : <span className="text-slate-500">remplacé depuis</span>}
            </div>
            {c.labels.map((l, k) => <p key={k} className={`text-sm font-black leading-snug ${off ? 'text-slate-500 line-through' : 'text-white'}`}>{cleanText(l)}</p>)}
            {!off && (c.diff || []).slice(0, 3).map((t, k) => <p key={k} className="text-xs font-bold c-neon">{t}</p>)}
            {(c.check || []).filter(x => x.ok === false).map((x, k) => <p key={k} className="text-xs text-amber-200">⚠ {x.text}</p>)}
          </Stop>
        );
      })}
      {waiting.map((m, k) => (
        <Stop key={`w${k}`} i={log.length + k} last={log.length + k === n - 1} tone="now" data-testid="coach-change-waiting">
          <button type="button" onClick={onOpen} className="w-full text-left">
            <span className="flex justify-between text-xs font-bold"><span className="text-slate-400">Maintenant</span><span className="c-key">À valider ›</span></span>
            {m.actions.map((a, j) => <span key={j} className="block text-sm font-black leading-snug text-white">{cleanText(a.label)}</span>)}
          </button>
        </Stop>
      ))}
      <li ref={end} aria-hidden="true" />
    </ol>
  );
}
