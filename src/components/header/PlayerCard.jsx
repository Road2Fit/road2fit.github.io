import { useEffect, useMemo, useRef, useState } from 'react';
import { Art } from '../Art';
import { PosePic } from '../ExoPic';
import { CARD_POSES, cleanPose } from '../../anim/cardPoses';
import { readColors } from '../DayCard';
import { getTodayISODate } from '../../lib/dates';
import { CARD_HELP, cardScores } from '../../lib/playerCard';
import { drawPlayerCard, CARD_H, CARD_W } from '../../lib/playerCardDraw';
import { useBrand } from '../../lib/brand';
import { shareImage } from '../../lib/shareImage';

const K = 2; // 1 280 px de large : net une fois envoyé

/** Le personnage (dessin SVG, caché) transformé en image pour la carte. */
function svgToImage(svg) {
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const box = svg.getAttribute('viewBox').split(' ').map(Number);
  copy.setAttribute('width', String(box[2] * 6)); copy.setAttribute('height', String(box[3] * 6));
  copy.removeAttribute('class');
  return new Promise(ok => {
    const i = new Image();
    i.onload = () => ok({ image: i, box }); i.onerror = () => ok(null);
    i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  });
}

/** « Ma carte » : carte à partager (niveau, rang, personnage, quatre notes). La posture du personnage se choisit dessous. */
export function PlayerCard({ gameState, levelInfo, name, onClose, onPose }) {
  const posture = cleanPose(gameState.cardPose);
  const canvas = useRef(null);
  const hidden = useRef(null);
  const image = useRef(null);
  const [help, setHelp] = useState(false);
  const [msg, setMsg] = useState('');
  const brand = useBrand();
  const data = useMemo(() => ({ level: levelInfo.level, rank: levelInfo.rank.title, name, scores: cardScores(gameState, getTodayISODate()) }), [gameState, levelInfo, name]);

  useEffect(() => {
    let on = true;
    image.current = null;
    const paint = async body => {
      const g = canvas.current && canvas.current.getContext && canvas.current.getContext('2d');
      if (!g || !on) return;
      drawPlayerCard(g, data, readColors(), body, K, brand);
      if (body) canvas.current.toBlob(b => { if (on) image.current = b; }, 'image/png'); // prête d'avance : le menu de partage s'ouvre tout de suite
    };
    const look = () => (hidden.current ? hidden.current.querySelector('svg') : null);
    const draw = async () => { const s = look(); if (s) { const body = await svgToImage(s); await paint(body); } };
    const fonts = document.fonts && document.fonts.load ? document.fonts.load('400 40px "Bebas Neue"').catch(() => {}) : Promise.resolve();
    let obs;
    fonts.then(() => {
      if (!on) return;
      if (look()) { draw(); return; }
      paint(null);
      obs = new MutationObserver(() => { if (look()) { obs.disconnect(); draw(); } });
      if (hidden.current) obs.observe(hidden.current, { childList: true, subtree: true });
    });
    return () => { on = false; if (obs) obs.disconnect(); };
  }, [data, posture, brand]);

  const share = async () => {
    setMsg('');
    try {
      const blob = image.current || await new Promise((ok, ko) => canvas.current.toBlob(b => (b ? ok(b) : ko(new Error('vide'))), 'image/png'));
      setMsg(await shareImage(blob, 'ma-carte-road2fit.png'));
    } catch (e) { setMsg('Image impossible à créer : fais une capture d’écran.'); }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950 overflow-y-auto overscroll-contain" style={{ margin: 0 }} role="dialog" aria-label="Ma carte" data-testid="player-card">
      <div className="min-h-full max-w-md mx-auto px-4 pt-3 pb-4 flex flex-col justify-center gap-3">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onClose} aria-label="Fermer la carte" data-testid="player-card-close" className="nav-btn">✕</button>
          <button type="button" onClick={() => setHelp(v => !v)} aria-expanded={help} data-testid="player-card-help" className="text-xs font-bold text-slate-400 underline px-2 py-2">D’où viennent ces notes ?</button>
        </div>
        {help && <ul className="text-xs text-slate-300 bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5" data-testid="player-card-help-text">{CARD_HELP.map(([t, x]) => <li key={t}><b className="text-white">{t}</b> : {x}</li>)}</ul>}
        <canvas ref={canvas} width={CARD_W * K} height={CARD_H * K} role="img" data-testid="player-card-image" className="block mx-auto" style={{ height: 'min(calc(100dvh - 17.5rem), 36rem)', width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
          aria-label={`Carte Road2Fit de ${data.name} : niveau ${data.level}, ${data.rank}, ${data.scores.map(s => `${s.label} ${s.value === null ? 'non mesurée' : s.value}`).join(', ')}`} />
        <div ref={hidden} aria-hidden="true" className="absolute w-px h-px overflow-hidden opacity-0 pointer-events-none"><PosePic posture={posture} className="h-24" /></div>
        <div className="pose-row no-scrollbar" role="radiogroup" aria-label="Posture de mon personnage" data-testid="card-poses">
          {CARD_POSES.map(p => (
            <button key={p.id} type="button" role="radio" aria-checked={p.id === posture} data-testid={`card-pose-${p.id}`} onClick={() => { setMsg(''); onPose(p.id); }} className="pose-btn">
              <PosePic posture={p.id} className="h-16 w-full" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
        {msg && <p className="text-xs text-center text-slate-300" role="status">{msg}</p>}
        <button type="button" onClick={share} data-hero data-key data-testid="player-card-share" className="w-full py-3.5 rounded-2xl bg-pink-600 text-white font-black text-lg"><Art name="friends" size={20} />Partager ma carte</button>
      </div>
    </div>
  );
}
