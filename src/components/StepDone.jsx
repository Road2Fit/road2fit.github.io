import { useEffect } from 'react';

const SHOW_MS = 1100;
/** « L'étape franchie » (4.80) : après une série, le chiffre s'allume une seconde et la route avance. Ne bloque rien. */
export function StepDone({ flash, onEnd }) {
  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(onEnd, SHOW_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash && flash.key]);
  if (!flash) return null;
  const n = flash.reps.length;
  const size = n > 7 ? 1.7 : n > 5 ? 2.2 : 2.7;
  return (
    <div key={flash.key} className="step-done" aria-hidden="true" data-testid="step-done">
      <p className="disp step-n">{flash.value}{flash.timed ? ' s' : ''} ✓</p>
      <p className="disp text-3xl text-white">{flash.over ? 'Exercice terminé' : `Étape ${flash.step} franchie`}</p>
      <div className="step-road">
        <i className="step-lit" style={{ width: `${flash.over ? 100 : ((flash.step - 0.5) / n) * 100}%` }} />
        {flash.reps.map((r, i) => <span key={i} className="disp" data-on={flash.done[i] || undefined} style={{ width: `${size}rem`, height: `${size}rem`, fontSize: `${size * 0.5}rem` }}>{r}</span>)}
      </div>
    </div>
  );
}
