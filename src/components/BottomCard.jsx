import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { X } from '../icons';

// Messages de l'appli (4.80, choix de Gabin) : une carte en bas, près du pouce, qu'on GLISSE sur le côté pour la fermer.
// Une seule à la fois ; les autres attendent derrière. Ordre : `rank` le plus petit d'abord.
let cards = [];
const subs = new Set();
const setCards = next => { cards = next; subs.forEach(f => f()); };
const subscribe = f => { subs.add(f); return () => subs.delete(f); };
const read = () => cards;
let seq = 0;

/** Glissé assez loin (ou assez vite) pour fermer ? */
export const isSwipe = (dx, ms) => Math.abs(dx) > 90 || (Math.abs(dx) > 35 && Math.abs(dx) / Math.max(1, ms) > 0.5);

export function BottomCard({ rank = 5, icon, title, children = null, action = null, extra = null, onClose, autoMs = 0, more = 0, testId, role = 'status', closeLabel = 'Fermer', z = 69, tone = 'good' }) {
  const [id] = useState(() => { seq += 1; return seq; });
  const all = useSyncExternalStore(subscribe, read, read);
  useEffect(() => {
    setCards([...cards, { id, rank }].sort((a, b) => a.rank - b.rank || a.id - b.id));
    return () => setCards(cards.filter(c => c.id !== id));
  }, [id, rank]);
  const front = !!all.length && all[0].id === id;
  const waiting = all.length - 1 + more;

  const close = useRef(onClose);
  close.current = onClose;
  const [dx, setDx] = useState(0);
  const [held, setHeld] = useState(false);
  const drag = useRef(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!front || !autoMs || held) return undefined;
    const t = setTimeout(() => close.current(), autoMs);
    return () => clearTimeout(t);
  }, [front, autoMs, held]);

  // le micro et le « + » se posent juste au-dessus de la carte, quelle que soit sa hauteur
  const box = useRef(null);
  useLayoutEffect(() => {
    if (!front || !box.current) return;
    const h = box.current.offsetHeight;
    if (h) document.documentElement.style.setProperty('--msg-h', `${h}px`);
  });

  const down = e => { if (e.button) return; drag.current = { x: e.clientX, y: e.clientY, t: Date.now(), on: false }; moved.current = false; setHeld(true); };
  const move = e => {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(x) < 8 || Math.abs(x) < Math.abs(e.clientY - d.y)) return;
      d.on = true;
      moved.current = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
    }
    setDx(x);
  };
  const up = e => {
    const d = drag.current;
    drag.current = null;
    setHeld(false);
    if (!d || !d.on) return;
    const x = e.clientX - d.x;
    if (e.type === 'pointerup' && isSwipe(x, Date.now() - d.t)) {
      setDx(x > 0 ? window.innerWidth : -window.innerWidth);
      setTimeout(() => { setDx(0); close.current(); }, 180);
    } else setDx(0);
  };

  const card = (
    <div className={`msg-zone ${front ? '' : 'hidden'}`} style={{ zIndex: z }}>
      {waiting > 0 && <span className="msg-behind" aria-hidden="true" />}
      <div ref={box} className="msg-card toast-in" role={role} data-testid={testId} data-tone={tone} data-front={front ? '1' : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={e => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } }}
        style={{ translate: `${dx}px 0`, opacity: 1 - Math.min(0.7, Math.abs(dx) / 420), transition: held ? 'none' : 'translate 0.18s ease-out, opacity 0.18s ease-out' }}>
        <div className="flex items-center gap-3">
          {icon && <span className="shrink-0 text-3xl leading-none">{icon}</span>}
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-white text-sm leading-snug">{title}</p>
            {children}
          </div>
          {action}
          <button type="button" onClick={() => close.current()} aria-label={closeLabel} title={closeLabel} className="tap-free shrink-0 -mr-1.5 w-8 h-10 flex items-center justify-center text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
        </div>
        {extra}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(card, document.body) : card;
}

/** Bouton d'une carte. */
export function CardButton({ children, ...p }) {
  return <button type="button" {...p} className="msg-btn shrink-0">{children}</button>;
}
