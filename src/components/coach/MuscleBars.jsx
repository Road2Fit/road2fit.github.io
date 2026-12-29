import { coachFmt } from '../../coach/labels';

/** Trois états (4.93, P16D choisi par Gabin) : néon = bonne dose, blanc = en cours, framboise = oublié
 *  (moins de la moitié de la dose minimale : un muscle à moitié servi n'est pas « oublié »). Jauge pleine = dose atteinte. */
const COLOR = { forgot: 'var(--key, #f43f5e)', going: '#d9dde0', done: 'var(--neon, #10b981)' };
export const stateOf = r => (r.status === 'good' || r.status === 'high' ? 'done' : r.avg < r.band.min / 2 ? 'forgot' : 'going');
export const stateColor = r => COLOR[stateOf(r)];
export const stateText = r => {
  const st = stateOf(r);
  if (st === 'forgot') return 'Oublié';
  if (st === 'done') return r.status === 'high' ? '✓ Plus que la dose' : '✓ Bonne dose';
  return `Encore ${r.missing} série${r.missing > 1 ? 's' : ''}`;
};

/** Du plus oublié au plus travaillé, en séries par semaine. */
export function MuscleBars({ rows }) {
  const list = [...rows].sort((a, b) => a.avg / a.band.good - b.avg / b.band.good || a.avg - b.avg);
  return (
    <div data-testid="muscle-bars" className="space-y-3.5">
      {list.map(r => (
        <div key={r.arena} className="mbar" data-state={stateOf(r)} data-testid={`mbar-${r.arena}`} style={{ '--c': stateColor(r) }}>
          <div className="mbar-top"><b>{r.arena}</b><span className="mbar-say">{stateText(r)}</span></div>
          <div className="mbar-track" role="img" aria-label={`${coachFmt(r.avg)} séries par semaine, bonne dose à partir de ${r.band.good}`}>
            <span className="mbar-fill" style={{ width: `${Math.min(100, (r.avg / r.band.good) * 100)}%` }} />
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-400">Par semaine. Jauge pleine = la bonne dose.</p>
    </div>
  );
}
