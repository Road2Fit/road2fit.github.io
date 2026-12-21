// 4.66 : mode Pro : portions musculaires visées par un exercice (principal / secondaire). Rien dans les autres modes.
import { isPro } from '../data/muscles';
import { proMusclesOf } from '../data/proMuscles';

export function ProMuscleList({ item, className = '' }) {
  if (!isPro() || !item) return null;
  const list = proMusclesOf(item);
  if (!list.length) return null;
  const main = list.filter(m => m.w === 1).map(m => m.label);
  const second = list.filter(m => m.w < 1).map(m => m.label);
  return (
    <p className={`text-xs text-slate-300 ${className}`} data-testid="pro-muscles">
      <span className="font-black text-pink-300">Pro{list[0].approx ? ' (estimation)' : ''} · </span>
      <span className="font-bold">{main.join(', ')}</span>
      {second.length > 0 && <span className="text-slate-400"> · en appui : {second.join(', ')}</span>}
    </p>
  );
}
