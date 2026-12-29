import { useRef, useState } from 'react';

const C = [150, 150];
const angle = n => Math.PI * (1 - (n - 1) / 9);
const at = (n, r) => [C[0] + r * Math.cos(angle(n)), C[1] - r * Math.sin(angle(n))];
export const RPE_WORDS = ['', 'Très facile', 'Très facile', 'Très facile', 'Facile', 'Facile', 'Facile', 'Modéré', 'Dur', 'Très dur', 'Max'];
/** Ce que la note veut dire, en répétitions gardées en réserve. */
export const rpeLeft = n => (n >= 10 ? 'aucune répétition de plus' : n >= 6 ? `encore ${10 - n} répétition${n < 9 ? 's' : ''} possible${n < 9 ? 's' : ''}` : 'encore 5 répétitions ou plus');

/** « Le compteur de vitesse » (4.80) : on fait glisser l'aiguille (ou on touche un chiffre), puis Valider. */
export function RpeGauge({ timed = false, onSubmit }) {
  const [n, setN] = useState(null);
  const svg = useRef(null);
  const drag = useRef(false);
  const read = e => {
    const b = svg.current && svg.current.getBoundingClientRect();
    if (!b || !b.width) return;
    const x = ((e.clientX - b.left) / b.width) * 300 - C[0];
    const y = C[1] - ((e.clientY - b.top) / b.width) * 300;
    if (Math.hypot(x, y) < 14) return; // sur l'axe : pas de direction
    const a = Math.atan2(Math.max(0, y), x);
    const v = Math.max(1, Math.min(10, Math.round(9 * (1 - a / Math.PI)) + 1));
    setN(prev => { if (prev !== v) { try { navigator.vibrate && navigator.vibrate(8); } catch (err) { /* rien */ } } return v; });
  };
  const show = n || 1;
  const [ex, ey] = at(show, 120);
  const turn = 180 - (angle(show) * 180) / Math.PI;
  return (
    <div className="text-center" data-testid="rpe-gauge">
      <svg ref={svg} viewBox="0 0 300 166" className="rpe-gauge" role="group" aria-label="Ressenti de 1 à 10"
        onPointerDown={e => { drag.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* rien */ } read(e); }}
        onPointerMove={e => { if (drag.current) read(e); }} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        <path d="M30 150A120 120 0 0 1 270 150" className="rg-base" />
        {n > 1 && <path d={`M30 150A120 120 0 0 1 ${ex} ${ey}`} className="rg-lit" />}
        {Array.from({ length: 10 }, (_, i) => i + 1).map(k => {
          const [x, y] = at(k, 94);
          return (
            <g key={k} role="button" tabIndex={0} aria-label={`Ressenti ${k} sur 10`} aria-pressed={n === k} data-testid={`rpe-${k}`} onClick={() => setN(k)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setN(k); } }}>
              <circle cx={x} cy={y} r="17" fill="transparent" />
              <text x={x} y={y + 7} className={`disp ${k > 8 ? 'rg-hot' : ''} ${n === k ? 'rg-on' : ''}`}>{k}</text>
            </g>
          );
        })}
        <g className="rg-needle" style={{ transform: `rotate(${turn}deg)`, opacity: n ? 1 : 0.4 }}><path d="M150 150H76" /></g>
        <circle cx="150" cy="150" r="12" className="rg-axis" style={{ opacity: n ? 1 : 0.4 }} />
      </svg>
      <div className="h-[5.6rem] flex flex-col items-center justify-center" aria-live="polite">
        {n ? <><p className="disp leading-none c-neon" data-testid="rpe-value"><span className="text-7xl">{n}</span> <span className="text-4xl">{RPE_WORDS[n]}</span></p>{!timed && <p className="text-sm text-slate-400 mt-1">{rpeLeft(n)}</p>}</>
          : <p className="text-sm font-bold text-slate-400">Fais glisser l’aiguille</p>}
      </div>
      <button type="button" disabled={!n} onClick={() => onSubmit(n)} data-hero data-key data-testid="rpe-ok" className="mt-3 w-full py-4 rounded-2xl bg-pink-600 text-white text-xl font-black disabled:opacity-40">Valider</button>
    </div>
  );
}
