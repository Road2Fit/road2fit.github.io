import { Suspense, useEffect, useRef, useState } from 'react';
import { safeLazy } from '../lib/safeLazy';

const Fig = safeLazy(() => import('./ExoFigure'));

/** Image du geste d'un exercice (`play` : il bouge, à tour de rôle avec les autres). Dessinée seulement près de l'écran ;
 *  `avatar` = personnage d'un ami (sinon le mien) ;
 *  `fallback` (l'icône) en attendant, sans réseau, ou si l'exercice n'a pas d'animation. */
export function ExoPic({ catalogId, name, avatar = null, play = false, bare = false, fit = 'xMidYMid meet', fallback = null, className = '' }) {
  const ref = useRef(null);
  const [near, setNear] = useState(typeof IntersectionObserver !== 'function');
  useEffect(() => {
    if (near || !ref.current) return undefined;
    const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setNear(true); o.disconnect(); } }, { rootMargin: '400px' });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [near]);
  return (
    <span ref={ref} className={`exo-pic block overflow-hidden ${className}`} aria-hidden="true">
      {near ? <Suspense fallback={fallback}><Fig catalogId={catalogId} name={name} avatar={avatar} play={play} bare={bare} fit={fit} fallback={fallback} /></Suspense> : fallback}
    </span>
  );
}

/** Mon personnage (ou `avatar`) dans une posture (anim/cardPoses.js). */
export function PosePic({ posture, avatar = null, className = '' }) {
  return <span className={`block ${className}`} aria-hidden="true"><Suspense fallback={null}><Fig posture={posture} avatar={avatar} /></Suspense></span>;
}

/** Personnage debout (face et dos, ou un seul côté) avec les muscles travaillés : `main` pleins, `second` plus clairs. */
export function BodyPic({ main, second = [], side = null, avatar = null, className = '' }) {
  return <span className={`block ${className}`} data-testid="body-pic"><Suspense fallback={null}><Fig body main={main} second={second} side={side} avatar={avatar} /></Suspense></span>;
}
