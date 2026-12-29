import { useRef, useState } from 'react';

const LEVELS = [['low', 'Cuit', 'Charges −10 %, et une série de moins'], ['ok', 'Normal', 'Séance comme prévu'], ['high', 'En forme', 'Séance comme prévu, et plus si tu le sens']];

/** « La batterie » (4.87) : on la remplit du doigt (ou on touche une case), puis on commence. Le bouton porte le niveau choisi. */
export function FeelBattery({ onChoose }) {
  const [n, setN] = useState(1);
  const box = useRef(null);
  const drag = useRef(false);
  const set = v => setN(prev => { if (prev !== v) { try { navigator.vibrate && navigator.vibrate(8); } catch (err) { /* rien */ } } return v; });
  const read = e => {
    const b = box.current && box.current.getBoundingClientRect();
    if (b && b.width) set(Math.max(0, Math.min(2, Math.floor(((e.clientX - b.left) / b.width) * 3))));
  };
  const [id, label, note] = LEVELS[n];
  return (
    <div className="flex-1 flex flex-col" data-testid="guided-feel">
      <h2 className="text-2xl font-black text-white text-center pt-6">Comment te sens-tu ?</h2>
      <div className="flex-1 flex flex-col items-center justify-center gap-7">
        <div className="feel-bat" data-level={id}>
          <div ref={box} className="feel-cells" role="group" aria-label="Ma forme du jour"
            onPointerDown={e => { drag.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* rien */ } read(e); }}
            onPointerMove={e => { if (drag.current) read(e); }} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
            {LEVELS.map(([k, lab], i) => (
              <button key={k} type="button" className="tap-free feel-cell" data-on={i <= n || undefined} aria-label={lab} aria-pressed={i === n} data-testid={`feel-set-${k}`} onClick={() => set(i)} />
            ))}
          </div>
          <span className="feel-tip" aria-hidden="true" />
        </div>
        <div className="text-center" aria-live="polite">
          <p key={id} className={`disp num-pop text-6xl leading-none ${id === 'low' ? 'c-key' : 'c-neon'}`} data-testid="feel-label">{label}</p>
          <p className="mt-2 text-base font-bold text-slate-300">{note}</p>
        </div>
      </div>
      <button type="button" onClick={() => onChoose(id)} data-hero data-key="go" data-testid={`feel-${id}`} className="w-full py-4 rounded-2xl bg-pink-600 text-white text-xl font-black">C’est parti</button>
    </div>
  );
}
