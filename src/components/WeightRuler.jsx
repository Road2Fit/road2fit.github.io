import { useEffect, useRef, useState } from 'react';

const PX = 9; // largeur d'un trait = 100 g
const MIN = 30; const MAX = 250;
const clamp = v => Math.max(MIN, Math.min(MAX, Math.round(v * 10) / 10));
const fr = v => String(v).replace('.', ',');

/** « La règle » (4.80) : on la fait glisser sous le repère. Toucher le chiffre permet encore de le taper. */
export function WeightRuler({ value, onChange }) {
  const kg = clamp(Number(value) || 75);
  const box = useRef(null);
  const quiet = useRef(null); // position posée par l'appli : ce défilement-là n'est pas un geste
  const mouse = useRef(null);
  const [typing, setTyping] = useState(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const left = Math.round((kg - MIN) * 10) * PX;
    if (Math.round(el.scrollLeft / PX) * PX === left) return;
    quiet.current = left; el.scrollLeft = left;
  }, [kg]);
  const scrolled = () => {
    const left = box.current.scrollLeft;
    if (quiet.current !== null && Math.abs(left - quiet.current) < 2) { quiet.current = null; return; }
    quiet.current = null;
    const v = clamp(MIN + Math.round(left / PX) / 10);
    if (v !== kg) onChange(v);
  };
  const end = () => { const v = parseFloat(String(typing).replace(',', '.')); if (v > 0) onChange(clamp(v)); setTyping(null); };
  return (
    <div className="text-center" data-testid="weight-ruler">
      {typing === null
        ? <button type="button" onClick={() => setTyping(fr(kg))} aria-label={`${fr(kg)} kg, toucher pour taper`} data-testid="weight-value" className="disp text-white leading-none text-8xl">{fr(kg)} <span className="text-5xl">kg</span></button>
        : <input autoFocus inputMode="decimal" value={typing} onFocus={e => e.target.select()} onChange={e => setTyping(e.target.value)} onBlur={end} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); end(); } }} aria-label="Poids en kg" data-testid="weight-typed" className="disp w-48 bg-slate-950 border border-pink-500/50 rounded-2xl text-center text-7xl text-white" />}
      <div className="ruler">
        <div ref={box} className="ruler-scroll no-scrollbar" role="slider" tabIndex={0} aria-label="Règle du poids" aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={kg} aria-valuetext={`${fr(kg)} kg`} onScroll={scrolled}
          onKeyDown={e => { const s = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1 }[e.key]; if (s) { e.preventDefault(); onChange(clamp(kg + s)); } }}
          onPointerDown={e => { if (e.pointerType !== 'mouse') return; mouse.current = { x: e.clientX, left: box.current.scrollLeft }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={e => { if (mouse.current) box.current.scrollLeft = mouse.current.left - (e.clientX - mouse.current.x); }}
          onPointerUp={() => { mouse.current = null; }} onPointerCancel={() => { mouse.current = null; }}>
          <div className="ruler-ticks" style={{ width: (MAX - MIN) * 10 * PX + 2, '--px': `${PX}px` }}>
            {Array.from({ length: 13 }, (_, i) => Math.round(kg) - 6 + i).filter(k => k >= MIN && k <= MAX).map(k => <b key={k} className="disp" style={{ left: (k - MIN) * 10 * PX }}>{k}</b>)}
          </div>
        </div>
        <i className="ruler-mark" />
      </div>
    </div>
  );
}
