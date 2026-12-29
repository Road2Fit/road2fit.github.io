/** Barre d'objectif (4.80) : départ à gauche, toi au milieu (repère lumineux), objectif à droite dans la couleur clé. */
export function GoalBar({ span, className = '' }) {
  if (!span) return null;
  const { pct } = span;
  return (
    <div className={`goal-bar ${className}`} data-testid="goal-bar" role="img" aria-label={`Départ ${span.startText}, maintenant ${span.nowText}, objectif ${span.goalText}`}>
      <span className="goal-now disp c-neon" style={{ left: `clamp(2.4rem, ${pct}%, calc(100% - 2.4rem))` }}>{span.nowText}</span>
      <div className="flex items-center gap-2.5">
        <span className="disp text-lg leading-none text-slate-400">{span.startText}</span>
        <span className="goal-track"><span className="goal-fill" style={{ width: `${pct}%` }} /><span className="goal-dot" style={{ left: `${pct}%` }} /></span>
        <span className="disp text-lg leading-none c-key">{span.goalText}</span>
      </div>
    </div>
  );
}

/** Petite courbe des dernières séances. */
export function Spark({ values, w = 58, h = 24 }) {
  if (!values || values.length < 2) return null;
  const lo = Math.min(...values); const hi = Math.max(...values);
  const p = values.map((v, i) => [3 + (i * (w - 7)) / (values.length - 1), h - 4 - (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * (h - 8)]);
  const e = p[p.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 c-neon" aria-hidden="true" data-testid="spark">
      <polyline points={p.map(q => q.map(n => Math.round(n * 10) / 10).join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={e[0]} cy={e[1]} r="3.2" fill="currentColor" />
    </svg>
  );
}
