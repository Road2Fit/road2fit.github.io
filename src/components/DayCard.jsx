// Affiche de la journée : toute la séance sur un seul écran + image prête à envoyer (voir lib/dayCard.js).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Art } from './Art';
import { BACK, FRONT } from './coach/MuscleBodyMap';
import { CARD_W, dayCardData, drawDayCard, fontOf, layoutDayCard } from '../lib/dayCard';
import { formatDayFr } from '../lib/dates';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Couleurs du thème en cours (néon choisi, ou ancien style), en valeurs fixes : l'image n'a pas accès aux variables de la page. */
function readColors() {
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
    good: '#34d399',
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

const Shape = ({ s, C }) => {
  if (s.t === 'text') {
    const display = s.d && C.display;
    return <text x={s.x} y={s.y} fill={s.fill} textAnchor={s.a} fontSize={s.size} fontWeight={display ? 400 : s.w} letterSpacing={s.sp || undefined} style={{ fontFamily: display ? `${C.display}, ${C.font}` : C.font }}>{s.s}</text>;
  }
  if (s.t === 'ellipse') return <ellipse cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={s.fill} fillOpacity={s.o} />;
  if (s.t === 'path') return <path d={s.d} transform={`translate(${s.x} ${s.y}) scale(${s.k})`} fill={s.fill} />;
  return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill={s.fill} fillOpacity={s.o} />;
};

const makeImage = (card, C) => new Promise((ok, ko) => {
  const k = 1.4; // 1400 px de large : net même agrandi
  const c = document.createElement('canvas');
  c.width = Math.round(card.W * k); c.height = Math.round(card.H * k);
  drawDayCard(c.getContext('2d'), card, C, k);
  c.toBlob(b => (b ? ok(b) : ko(new Error('image vide'))), 'image/png');
});

/** `fill` : prend toute la hauteur de son parent (téléphone) ; sinon hauteur libre (ordinateur). `actions` : boutons à gauche de « Partager ». */
export function DayCard({ day, fill = false, actions = null }) {
  const box = useRef(null);
  const image = useRef(null);
  const [screen, setScreen] = useState(1.7);
  const ratio = fill ? screen : day.items.length > 9 ? 1.95 : 1.6; // ordinateur : plus haute quand il y a beaucoup d'exercices
  const [fontsReady, setFontsReady] = useState(false);
  const [msg, setMsg] = useState('');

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
    try { document.fonts.load('400 40px "Bebas Neue"').then(done, done); } catch (e) { done(); }
    return () => { on = false; };
  }, []);

  const C = useMemo(readColors, [day, fontsReady]);
  const card = useMemo(() => layoutDayCard(dayCardData(day), { H: CARD_W * ratio, C, maps: [FRONT, BACK], measure: measurer(C) }), [day, ratio, C, fontsReady]);

  // image préparée d'avance : le menu de partage du téléphone doit s'ouvrir tout de suite après l'appui
  useEffect(() => {
    let on = true;
    image.current = null;
    const t = setTimeout(() => { makeImage(card, C).then(b => { if (on) image.current = b; }, () => {}); }, 250);
    return () => { on = false; clearTimeout(t); };
  }, [card, C]);

  const share = async () => {
    setMsg('');
    try {
      const blob = image.current || await makeImage(card, C);
      const name = `road2fit-${day.date}.png`;
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setMsg('Image enregistrée dans tes téléchargements.');
    } catch (e) { setMsg('Image impossible à créer : fais une capture d’écran.'); }
  };

  return (
    <div className={fill ? 'flex flex-col h-full' : 'space-y-3'} style={fill ? { background: C.bg, boxShadow: `0 0 0 100vmax ${C.bg}` } : undefined}>
      <div ref={box} className={fill ? 'flex-1 min-h-0 flex items-center justify-center' : 'max-w-md mx-auto'}>
        <svg viewBox={`0 0 ${card.W} ${card.H}`} className={fill ? 'w-full h-full' : 'w-full h-auto rounded-2xl border border-slate-800'} role="img" aria-label={`Résumé de la séance du ${formatDayFr(day.date)}`} data-testid="day-card" data-mode={card.mode}>
          <rect width={card.W} height={card.H} fill={C.bg} />
          {card.shapes.map((s, i) => <Shape key={i} s={s} C={C} />)}
        </svg>
      </div>
      {msg && <p className="text-xs text-center text-slate-300 py-1" role="status">{msg}</p>}
      <div className={`flex items-center gap-2 ${fill ? 'px-3 py-2 shrink-0' : 'max-w-md mx-auto'}`}>
        {actions}
        <button type="button" onClick={share} data-testid="day-card-share" className="flex-1 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-sm"><Art name="camera" size={16} />Partager</button>
      </div>
    </div>
  );
}
