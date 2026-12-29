import { coachFmt } from '../../coach/labels';

/** Du plus oublié au plus travaillé : vraies séries par semaine, zone claire = la bonne dose (framboise si on est en dessous). */
export function MuscleBars({ rows, optimized }) {
  const top = r => (optimized ? r.band.max : r.band.good);
  const list = [...rows].sort((a, b) => a.avg / a.band.good - b.avg / b.band.good || a.avg - b.avg);
  const scale = Math.max(1, ...rows.map(r => Math.max(r.avg, top(r) * 1.15)));
  const x = v => `${Math.min(100, (v / scale) * 100)}%`;
  return (
    <div data-testid="muscle-bars">
      {list.map(r => (
        <div key={r.arena} className="mbar" data-low={r.status === 'low' || undefined} data-testid={`mbar-${r.arena}`}>
          <b className="mbar-name">{r.arena}</b>
          <span className="mbar-track" role="img" aria-label={`${coachFmt(r.avg)} séries par semaine, bonne dose de ${r.band.min} à ${top(r)}`}>
            <span className="mbar-fill" style={{ width: x(r.avg) }} />
            <span className="mbar-zone" style={{ left: x(r.band.min), width: `calc(${x(top(r))} - ${x(r.band.min)})` }} />
          </span>
          <span className="mbar-n disp">{coachFmt(r.avg)}</span>
        </div>
      ))}
      <p className="text-xs text-slate-400 mt-1">Séries par semaine. Zone claire = la bonne dose.</p>
    </div>
  );
}
