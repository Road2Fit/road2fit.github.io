import { useEffect, useId, useRef, useState } from 'react';
import { Figure } from '../anim/Figure';
import { animationIdFor, movementFor } from '../anim/resolve';
import { effortAt, poseAt, tempoU } from '../anim/skeleton';
import { musclesOf } from '../anim/muscles';
import { poseScene } from '../anim/cardPoses';
import { joinTurn } from '../lib/turns';

// 4.80 : le personnage des animations, utilisé comme IMAGE (tuiles d'exercices, affiches du Journal, repos, accueil).
// Chargé à la demande par components/ExoPic.jsx (les scènes pèsent lourd).
const CYCLE_MS = 4600;
const START = 0.3; // image au repos : le geste est bien engagé

/** Corps debout, bras TENDUS le long du corps (demande de Gabin), muscles du jour en rouge. */
const STAND = { c: 160, hipY: 112, arm: [81, 84] };
const stand = back => ({ view: 'front', back, keys: [STAND, STAND], equip: [], follow: [], hands: 'open', trace: false, noFloor: true, box: [117, 13, 86, 194], title: back ? 'Muscles du jour, de dos' : 'Muscles du jour, de face' });
const SCENES = { front: stand(false), back: stand(true) };
const zones = (main, second) => {
  const out = {};
  [[second, 0.5], [main, 1]].forEach(([list, lvl]) => (list || []).forEach(m => musclesOf(m === 'Hanches' ? 'adducteurs' : m).forEach(({ z }) => { out[z] = lvl; })));
  return Object.entries(out).map(([z, lvl]) => ({ z, lvl }));
};

function Body({ main, second, side, avatar }) {
  const list = zones(main, second);
  return (
    <span className="flex h-full justify-center gap-1">
      {(side ? [side] : ['front', 'back']).map(s => (
        <span key={s} className="block h-full" style={{ aspectRatio: '86 / 194' }}><Figure scene={SCENES[s]} pose={STAND} avatar={avatar} muscles={list} effort={1} bare fit="xMidYMid meet" /></span>
      ))}
    </span>
  );
}

function Move({ catalogId, name, avatar, play, bare, fit, fallback }) {
  const id = animationIdFor({ catalogId, name });
  const mv = id ? movementFor(id) : null;
  const [phase, setPhase] = useState(START);
  const box = useRef(null);
  const key = useId();
  useEffect(() => {
    if (!mv || !play || !box.current) return undefined;
    // les tuiles visibles jouent leur geste à tour de rôle (batterie) : une répétition, puis au suivant
    return joinTurn(key, box.current, CYCLE_MS, u => setPhase((START + u) % 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, play]);
  if (!mv) return fallback;
  const eff = mv.info && mv.info.eff ? 1 : 0;
  return (
    <span ref={box} className="block w-full h-full">
      <Figure scene={mv.scene} avatar={avatar} pose={poseAt(mv.scene.keys, tempoU(phase, mv.scene.loop, eff))} muscleText={mv.info ? mv.info.m : ''}
        effort={effortAt(phase, mv.scene.loop, eff, !!(mv.info && mv.info.hold))} bare={bare} fit={fit} />
    </span>
  );
}

/** Personnage dans une posture choisie (« Ma carte », 4.85). */
function Posed({ posture, avatar }) {
  const s = poseScene(posture);
  return <Figure scene={s} pose={s.pose} avatar={avatar} bare fit="xMidYMax meet" />;
}

export default function ExoFigure({ body = false, posture = null, ...p }) {
  if (posture) return <Posed posture={posture} avatar={p.avatar} />;
  return body ? <Body {...p} /> : <Move {...p} />;
}
