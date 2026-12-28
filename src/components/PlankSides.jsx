import { nextZone, zoneLabel } from '../lib/unilateral';

// 4.72 (Gabin) : planche au centre seulement, ou aussi sur le bras droit et le bras gauche (obliques).
// La même case partout : prochaine séance, séance guidée, résumé, « Noter séance », correction du Journal.
const PLANK = { catalogId: 'fp_plank' };

export function PlankSidesToggle({ checked, onChange, testId = 'plank-sides', className = '' }) {
  return (
    <label className={`tap-free flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer ${className}`}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} data-testid={testId} className="shrink-0 w-4 h-4" />
      <span>Avec les obliques <span className="font-normal text-slate-400">(centre, bras droit, bras gauche)</span></span>
    </label>
  );
}

/** Une pastille par série : la toucher change centre → bras droit → bras gauche. */
export function PlankSetZones({ values, zones, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5" data-testid="plank-zones">
      {values.map((v, i) => (
        <button key={i} type="button" onClick={() => onChange(zones.map((z, k) => (k === i ? nextZone(z) : z)))} data-testid={`plank-zone-${i}`}
          aria-label={`Série ${i + 1} : ${zoneLabel(zones[i], PLANK)}. Toucher pour changer`}
          className="tap-free px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-xs font-bold text-slate-100">
          {v} s · {zoneLabel(zones[i], PLANK)}
        </button>
      ))}
    </div>
  );
}
