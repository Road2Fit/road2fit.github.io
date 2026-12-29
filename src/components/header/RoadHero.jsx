import { useId } from 'react';
import { BodyPic } from '../ExoPic';

/** Borne kilométrique : le niveau. */
export const Borne = ({ value, label, className = '' }) => (
  <div className={`borne ${className}`}><i /><b className="disp">{value}</b><small>{label}</small></div>
);

/** Le personnage debout sur sa route, son niveau sur une borne. */
export function RoadHero({ level, locked = false }) {
  const id = `r${useId().replace(/:/g, '')}`;
  return (
    <div className="road-hero" data-testid="road-hero">
      <svg viewBox="0 0 336 350" aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1a1a" /><stop offset="1" stopColor="#2c2c2c" /></linearGradient></defs>
        <circle cx="168" cy="128" r="92" className="rh-sun" />
        <rect x="0" y="160" width="336" height="190" className="rh-ground" />
        <path d="M0 160H336" className="rh-line" strokeWidth="3" />
        <path d="M146 160L30 350H306L190 160Z" fill={`url(#${id})`} />
        <path d="M146 160L30 350M190 160L306 350" className="rh-line" strokeWidth="4" />
        <path d="M168 172V186M168 204V228M168 250V350" className="rh-mid" />
      </svg>
      <BodyPic main={[]} side="front" className="rh-body" />
      <Borne value={level} label="NIVEAU" className="rh-borne" />
      {locked && <span className="rh-lock" aria-hidden="true">🔒</span>}
    </div>
  );
}
