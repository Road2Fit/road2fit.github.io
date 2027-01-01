import { Art } from '../Art';
import { assistText } from '../../lib/assist';

// 5.7 : ce que la relecture a changé (ou propose) dans la séance, dans l'encadré « Avis du coach ».
const num = n => String(Math.round(Number(n) * 10) / 10).replace('.', ',');
/** Une correction en clair, lue sur la séance corrigée (`after`), pas sur ce qui était demandé. */
export function changeText(c, after, quests) {
  const name = id => ((quests || []).find(q => q.id === id) || {}).name || 'Exercice';
  if (c.type === 'drop') return `${name(c.questId)} : retiré`;
  const e = after.find(x => x.questId === (c.newQuestId || c.questId));
  const reps = e ? (Array.isArray(e.baseReps) && e.baseReps.length ? e.baseReps : e.targetReps) : [];
  const dose = e ? `${Number(e.baseSets) || e.sets} × ${[...new Set(reps)].length > 1 ? reps.join('-') : reps[0]}${e.timed ? ' s' : ''}${e.kind === 'load' ? ` à ${num(e.load)} kg` : e.kind === 'assisted' ? ` (${assistText(e.assist)})` : ''}` : '';
  if (c.type === 'swap') return `${name(c.newQuestId)} à la place de ${name(c.questId)} : ${dose}`;
  return `${name(c.newQuestId || c.questId)} : ${dose}`;
}

export function ReviewLine({ loading, done, proposed }) {
  const text = loading ? 'Le coach relit ta séance…' : proposed ? `${proposed} correction${proposed > 1 ? 's' : ''} proposée${proposed > 1 ? 's' : ''}` : done && done.n ? `Relue et corrigée : ${done.n} changement${done.n > 1 ? 's' : ''}` : done ? 'Relue, rien à changer' : '';
  return text ? <span className={`block text-xs font-bold ${loading ? 'text-slate-400 animate-pulse' : 'text-pink-300'}`} role="status" data-testid="review-line">{text}</span> : null;
}

const btn = 'px-3 py-2 rounded-xl text-xs font-black border';
export function ReviewDetails({ review, quests, after, changes, proposal, off, loading, error, onApply, onToggle, onAsk, onAddExercise }) {
  const ideas = (review && review.ideas) || [];
  if (!review && !changes.length && !onAsk && !error) return null;
  return (
    <div className="space-y-2" data-testid="review-details">
      {review && review.verdict && <p className="text-sm text-white font-bold leading-snug" data-testid="review-verdict">{review.verdict}</p>}
      {((review && review.points) || []).map((p, i) => <p key={i} className="text-xs text-slate-200">{typeof p === 'string' ? p : <>{p.text}{p.fix && <span className="block text-slate-400">→ {p.fix}</span>}</>}</p>)}
      {review && review.blocked > 0 && <p className="text-xs text-slate-300" data-testid="review-blocked">{review.blocked > 1 ? `${review.blocked} idées du coach IA ont été refusées ou réduites` : 'Une idée du coach IA a été refusée ou réduite'} par sécurité.</p>}
      {changes.length > 0 && !off && (
        <ul className="space-y-1.5" data-testid="review-changes">
          {changes.map((c, i) => (
            <li key={i} className="flex gap-2 text-xs">
              <Art name="pencil" size={16} bare className="mt-0.5" />
              <span className="min-w-0"><span className="font-black text-pink-300">{changeText(c, after, quests)}</span><span className="block text-slate-300">{c.why}</span></span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-1.5">
        {proposal && changes.length > 0 && <button type="button" onClick={onApply} className={`${btn} bg-pink-600 border-pink-400 text-white`} data-testid="review-apply">Appliquer</button>}
        {!proposal && onToggle && (changes.length > 0 || off) && <button type="button" onClick={onToggle} className={`${btn} bg-slate-800 border-slate-700 text-slate-100`} data-testid="review-undo">{off ? 'Remettre les corrections' : 'Annuler les corrections'}</button>}
        {onAsk && <button type="button" onClick={onAsk} disabled={loading} className={`${btn} bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50`} data-testid="review-ask">{loading ? 'Le coach réfléchit…' : 'Demander son avis au coach IA'}</button>}
      </div>
      {error && <p className="text-xs text-amber-300" role="alert">{error}</p>}
      {ideas.map(i => (
        <div key={i.catalogId} className="text-xs text-slate-300 space-y-1" data-testid="review-idea">
          <p>{i.why}</p>
          <button type="button" onClick={() => onAddExercise(i.catalogId)} className={`${btn} bg-slate-800 border-slate-700 text-slate-100`}>+ {i.name}</button>
        </div>
      ))}
    </div>
  );
}
