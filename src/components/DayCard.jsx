// Affiche de la journée : toute la séance sur un seul écran + image prête à envoyer (voir lib/dayCard.js).
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import grainUrl from '../assets/grain.png';
import { Art } from './Art';
import { BodyPic } from './ExoPic';
import { BACK, FRONT } from './coach/MuscleBodyMap';
import { mannequin } from './coach/HeroBody';
import { CARD_W, TUBE_IN, dayCardData, drawDayCard, fontOf, layoutDayCard, shapesFor } from '../lib/dayCard';
import { litBody } from '../lib/bodyImage';
import { formatDayFr } from '../lib/dates';
import { BRAND, useBrand } from '../lib/brand';
import { shareImage } from '../lib/shareImage';

const FONT = 'Manrope, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Couleurs du thème en cours (néon choisi, ou ancien style), en valeurs fixes : l'image n'a pas accès aux variables de la page. */
export function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name, fb) => { const x = cs.getPropertyValue(name).trim(); return !x ? fb : /^[\d.]+[ ,]/.test(x) ? `rgb(${x.split(/[ ,]+/).join(', ')})` : x; };
  const neon = document.documentElement.dataset.theme === 'neon';
  return {
    bg: neon ? '#0d0d0d' : v('--slate-950', '#020617'),
    panel: v('--slate-900', '#171717'),
    line: v('--slate-800', '#262626'),
    soft: v('--slate-400', '#a3a3a3'),
    text: '#ffffff',
    accent: neon ? v('--neon', '#c6ff3d') : v('--pink-400', '#f472b6'),
    key: neon ? v('--key', '#ff3d6e') : '#f43f5e',
    name: '#d5d8da',
    mat: ['#202123', '#151617'],
    edge: 'rgba(255,255,255,0.07)',
    glass: '#121212',
    gold: '#fbbf24',
    font: FONT,
    display: neon ? '"Bebas Neue"' : '',
  };
}

let ctx = null;
const measurer = C => (s, size, weight) => {
  try {
    ctx = ctx || document.createElement('canvas').getContext('2d');
    ctx.font = fontOf(C, { d: weight === 'd', w: weight, size });
    return ctx.measureText(s).width;
  } catch (e) { return s.length * size * 0.55; }
};

const Shape = ({ s, C, bodyUrl, id }) => {
  if (s.t === 'text') {
    const display = s.d && C.display;
    return <text x={s.x} y={s.y} fill={s.fill} textAnchor={s.a} fontSize={s.size} fontWeight={display ? 400 : s.w} letterSpacing={s.sp || undefined} style={{ fontFamily: display ? `${C.display}, ${C.font}` : C.font }}>{s.s}</text>;
  }
  if (s.t === 'card') {
    return (
      <g>
        <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill={`url(#${id}m)`} />
        <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill={`url(#${id}g)`} />
        <rect x={s.x + 1} y={s.y + 1} width={s.w - 2} height={s.h - 2} rx={s.r - 1} fill="none" stroke={C.edge} strokeWidth="2" />
      </g>
    );
  }
  if (s.t === 'tube') {
    const line = (d, w, o, c, style) => <rect key={w} x={s.x + d} y={s.y + d} width={s.w - 2 * d} height={s.h - 2 * d} rx={s.r - d} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} style={style} />;
    return (
      <g>
        <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill={C.glass} />
        {TUBE_IN.map(([w, o]) => line(w / 2, w, o, s.c))}
        {line(s.lw / 2, s.lw, 1, s.c, { filter: `drop-shadow(0 0 17px ${s.c})` })}
        {line(s.lw + 1.5, 3, 0.7, '#ffffff')}
      </g>
    );
  }
  if (s.t === 'image') return <image href={s.src === 'body' ? bodyUrl : BRAND[s.src]} x={s.x} y={s.y} width={s.w} height={s.h} />;
  if (s.t === 'ellipse') return <ellipse cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={s.fill} fillOpacity={s.o} />;
  if (s.t === 'path') return <path d={s.d} transform={`translate(${s.x} ${s.y}) scale(${s.k})`} fill={s.fill} />;
  return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill={s.fill} fillOpacity={s.o} />;
};

let grainImg = null;
const loadGrain = () => { if (!grainImg) grainImg = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = grainUrl; }); return grainImg; };

/** Le personnage du rond, en image : undefined = en préparation, null = impossible (silhouette simple à la place). */
function useLitBody(box, key, neon, own) {
  const [body, setBody] = useState(undefined);
  useEffect(() => {
    let on = true; let obs;
    setBody(undefined);
    const look = () => (box.current ? [...box.current.querySelectorAll('svg')] : []);
    const draw = () => litBody(look(), { neon, light: own ? 0.55 : 0.8 }).then(c => { if (on) setBody(c ? { image: c, url: c.toDataURL('image/png') } : null); }, () => { if (on) setBody(null); });
    if (look().length === 2) draw();
    else if (box.current) { obs = new MutationObserver(() => { if (look().length === 2) { obs.disconnect(); draw(); } }); obs.observe(box.current, { childList: true, subtree: true }); }
    const late = setTimeout(() => { if (on) setBody(b => (b === undefined ? null : b)); }, 6000); // dessin pas chargé (hors ligne)
    return () => { on = false; clearTimeout(late); if (obs) obs.disconnect(); };
  }, [box, key, neon, own]);
  return body;
}

const makeImage = (card, C, pics) => new Promise((ok, ko) => {
  const k = 1.4; // 1400 px de large : net même agrandi
  const c = document.createElement('canvas');
  c.width = Math.round(card.W * k); c.height = Math.round(card.H * k);
  drawDayCard(c.getContext('2d'), card, C, k, pics);
  c.toBlob(b => (b ? ok(b) : ko(new Error('image vide'))), 'image/png');
});

/** `fill` : prend toute la hauteur de son parent (téléphone) ; sinon hauteur libre (ordinateur). `actions` : boutons à gauche de « Partager ». */
export function DayCard({ day, fill = false, actions = null, me = {} }) {
  const box = useRef(null);
  const image = useRef(null);
  const [screen, setScreen] = useState(1.7);
  const ratio = fill ? screen : day.items.length > 9 ? 1.95 : 1.6; // ordinateur : plus haute quand il y a beaucoup d'exercices
  const [fontsReady, setFontsReady] = useState(false);
  const [msg, setMsg] = useState('');
  const [grain, setGrain] = useState(null);
  const hidden = useRef(null);
  const latest = useRef(null);
  const uid = useId().replace(/[^\w]/g, '');
  const brand = useBrand();

  useEffect(() => {
    if (!fill || !box.current) return undefined;
    const read = () => { const r = box.current && box.current.getBoundingClientRect(); if (r && r.width > 0 && r.height > 0) setScreen(Math.min(2.05, Math.max(1.3, r.height / r.width))); };
    read();
    let ro;
    try { ro = new ResizeObserver(read); ro.observe(box.current); } catch (e) { /* vieux navigateur : proportion lue une fois */ }
    return () => { if (ro) ro.disconnect(); };
  }, [fill]);

  // la police des titres doit être chargée avant de mesurer les textes et de dessiner l'image
  useEffect(() => {
    let on = true;
    const done = () => { if (on) setFontsReady(true); };
    try { Promise.all([document.fonts.load('400 40px "Bebas Neue"'), document.fonts.load('700 30px Manrope')]).then(done, done); } catch (e) { done(); }
    loadGrain().then(g => { if (on) setGrain(g); });
    return () => { on = false; };
  }, []);

  const C = useMemo(readColors, [day, fontsReady]);
  const data = useMemo(() => dayCardData(day), [day]);
  const name = me.name || '';
  const card = useMemo(() => layoutDayCard(data, { H: CARD_W * ratio, C, maps: [FRONT, BACK], measure: measurer(C), name }), [data, ratio, C, name]);
  const own = !!me.own;
  const body = useLitBody(hidden, `${data.main.join()}|${data.second.join()}|${JSON.stringify(me.look || null)}`, C.accent, own);
  const pics = useMemo(() => ({ ...(brand || {}), grain, body: body ? body.image : null }), [brand, grain, body]);
  latest.current = { card, C, pics, ready: body !== undefined };

  // image préparée d'avance : le menu de partage du téléphone doit s'ouvrir tout de suite après l'appui
  useEffect(() => {
    let on = true;
    image.current = null;
    if (body === undefined) return undefined;
    const t = setTimeout(() => { makeImage(card, C, pics).then(b => { if (on) image.current = b; }, () => {}); }, 250);
    return () => { on = false; clearTimeout(t); };
  }, [card, C, pics, body]);

  const share = async () => {
    setMsg('');
    try {
      if (!latest.current.ready) await new Promise(ok => { setTimeout(ok, 500); }); // le personnage finit de se dessiner
      const now = latest.current;
      const blob = image.current || await makeImage(now.card, now.C, now.pics);
      setMsg(await shareImage(blob, `road2fit-${day.date}.png`));
    } catch (e) { setMsg('Image impossible à créer : fais une capture d’écran.'); }
  };

  return (
    <div className={fill ? 'flex flex-col h-full' : 'space-y-3'} style={fill ? { background: C.bg, boxShadow: `0 0 0 100vmax ${C.bg}` } : undefined}>
      <div ref={box} className={fill ? 'flex-1 min-h-0 flex items-center justify-center' : 'max-w-md mx-auto'}>
        <svg viewBox={`0 0 ${card.W} ${card.H}`} className={fill ? 'w-full h-full' : 'w-full h-auto rounded-2xl border border-slate-800'} role="img" aria-label={`Résumé de la séance du ${formatDayFr(day.date)}`} data-testid="day-card" data-mode={card.mode}>
          <rect width={card.W} height={card.H} fill={C.bg} />
          <defs>
            <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.mat[0]} /><stop offset="1" stopColor={C.mat[1]} /></linearGradient>
            <pattern id={`${uid}g`} width="96" height="96" patternUnits="userSpaceOnUse"><image href={grainUrl} width="96" height="96" /></pattern>
          </defs>
          {shapesFor(card, body !== null).map((s, i) => (s.src === 'body' && !body ? null : <Shape key={i} s={s} C={C} id={uid} bodyUrl={body ? body.url : ''} />))}
        </svg>
      </div>
      <div ref={hidden} aria-hidden="true" className="absolute w-px h-px overflow-hidden opacity-0 pointer-events-none"><BodyPic main={data.main} second={data.second} avatar={own ? null : mannequin(me.look)} className="h-24" /></div>
      {msg && <p className="text-xs text-center text-slate-300 py-1" role="status">{msg}</p>}
      <div className={`flex items-center gap-2 ${fill ? 'px-3 py-2 shrink-0' : 'max-w-md mx-auto'}`}>
        {actions}
        <button type="button" onClick={share} data-key="go" data-testid="day-card-share" className="flex-1 min-w-0 !px-2 whitespace-nowrap py-2.5 rounded-full bg-pink-600 text-white font-black text-sm"><Art name="camera" size={16} />Partager</button>
      </div>
    </div>
  );
}
