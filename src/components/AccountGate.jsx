import { useState } from 'react';
import { AccountForm } from './AccountForm';
import { BRAND } from '../lib/brand';
import { readLastUser } from '../sync/storage';

const STARS = [[40, 90], [92, 60], [300, 75], [338, 130], [70, 180], [318, 210], [25, 250], [352, 285], [140, 40], [240, 48], [-60, 70], [-150, 150], [-260, 90], [-390, 190], [-520, 60], [-660, 160], [440, 95], [540, 180], [650, 60], [780, 150], [900, 90], [1040, 200]];
const PEAKS = 'M{l} 0 L{l} -40 L-690 -88 L-610 -36 L-520 -76 L-430 -30 L-330 -94 L-230 -40 L-150 -72 L-70 -34 L0 -48 L38 -82 L70 -46 L104 -70 L150 -14 L168 0 Z';
const LEFT = PEAKS.replaceAll('{l}', '-800');
const DASHES = [[0.03, 0.06], [0.1, 0.15], [0.21, 0.29], [0.38, 0.5]];

/**
 * 5.9 (design E1 choisi par Gabin) : la route file vers l'horizon. Le dessin est plus large que l'écran et centré : sur
 * ordinateur, on voit simplement plus de montagnes. `y` = hauteur de l'horizon, sur 812.
 */
const Horizon = ({ y, dashes }) => {
  const h = 812 - y;
  const w = t => 0.7 + 8 * t;
  return (
    <div className="gate-scene" aria-hidden="true">
      <svg viewBox="-800 0 1975 812">
        <defs>
          <radialGradient id="gate-glow"><stop offset="0" className="gate-c" stopOpacity="0.55" /><stop offset="0.45" className="gate-c" stopOpacity="0.16" /><stop offset="1" className="gate-c" stopOpacity="0" /></radialGradient>
          <linearGradient id="gate-tar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#26282a" /><stop offset="1" stopColor="#101112" /></linearGradient>
          <linearGradient id="gate-fade" x1="0" y1="0" x2="0" y2="1"><stop offset={dashes > 2 ? 0.45 : 0.2} stopColor="#08090a" stopOpacity="0" /><stop offset={dashes > 2 ? 1 : 0.75} stopColor="#08090a" stopOpacity="0.95" /></linearGradient>
          <clipPath id="gate-sky"><rect x="-800" y="0" width="1975" height={y} /></clipPath>
        </defs>
        <ellipse cx="187.5" cy={y} rx="250" ry="200" fill="url(#gate-glow)" clipPath="url(#gate-sky)" />
        {STARS.map(([x, v], i) => <circle key={x} cx={x} cy={v} r={i % 3 ? 1 : 1.6} fill="#fff" opacity="0.5" />)}
        <g clipPath="url(#gate-sky)"><circle className="gate-sun" cx="187.5" cy={y} r="62" /></g>
        <g className="gate-peaks"><path d={LEFT} transform={`translate(0 ${y})`} /><path d={LEFT} transform={`translate(375 ${y}) scale(-1 1.19)`} /></g>
        <rect x="-800" y={y} width="1975" height={h} fill="#0a0b0b" />
        <path className="gate-line" d={`M-800 ${y} H1175`} />
        <path d={`M181 ${y} L194 ${y} L470 812 L-95 812 Z`} fill="url(#gate-tar)" />
        <path className="gate-edge" d={`M181 ${y} L-95 812 M194 ${y} L470 812`} />
        {DASHES.slice(0, dashes).map(([a, b]) => <path key={a} d={`M${187.5 - w(a)} ${y + a * h} L${187.5 + w(a)} ${y + a * h} L${187.5 + w(b)} ${y + b * h} L${187.5 - w(b)} ${y + b * h} Z`} fill="#f2f2f2" opacity="0.9" />)}
        <rect x="-800" y={y} width="1975" height={h + 2} fill="url(#gate-fade)" />
      </svg>
    </div>
  );
};

/** `form` : l'horizon remonte pour laisser la place aux champs. */
const Frame = ({ children, form = false, testid, label }) => (
  <div className="gate fixed inset-0 z-[89] overflow-y-auto" style={{ margin: 0 }} role="dialog" aria-label={label} data-testid={testid} data-form={form || undefined}>
    <Horizon y={form ? 300 : 430} dashes={form ? 2 : 4} />
    <div className="gate-in">
      <div className="gate-top"><img src={BRAND.name} alt="Road2Fit" width="480" height="230" draggable="false" /></div>
      {children}
    </div>
  </div>
);

/**
 * Première page (5.1, demande de Gabin) : « J'ai un compte » ou « Créer un compte », avant tout le reste.
 * `onLater` : seulement si ce téléphone contient déjà des données (jamais bloqué hors de ses propres séances, en salle sans réseau).
 */
export function AccountGate({ sync, recovery = null, onLater = null }) {
  const [mode, setMode] = useState(sync.needsLogin ? 'signin' : null);
  const form = recovery || mode;
  return (
    <Frame testid="account-gate" label="Connexion" form={!!form}>
      {form && !recovery && <button type="button" onClick={() => setMode(null)} data-testid="gate-back" aria-label="Retour" className="gate-back">‹</button>}
      {form ? (
        <AccountForm key={recovery ? 'recovery' : mode} sync={sync} recovery={recovery} start={mode || 'signin'} tabs={false} />
      ) : (
        <>
          <div className="space-y-3 mt-auto">
            <button type="button" onClick={() => setMode('signin')} data-testid="gate-signin" className="gate-main w-full py-4 rounded-2xl text-base font-black">J’ai un compte</button>
            <button type="button" onClick={() => setMode('signup')} data-testid="gate-signup" className="gate-second w-full py-4 rounded-2xl text-base font-black">Créer un compte</button>
          </div>
          {onLater && !readLastUser() && <p className="text-sm text-slate-300 text-center" data-testid="gate-keep">Les séances de ce téléphone seront ajoutées à ton compte.</p>}
        </>
      )}
      {onLater && !recovery && <button type="button" onClick={onLater} data-testid="gate-later" className="text-sm font-bold text-slate-400 underline">Plus tard, voir mes séances</button>}
    </Frame>
  );
}

/** Juste après la connexion sur un téléphone neuf : on attend la sauvegarde, sinon l'assistant d'accueil s'ouvrirait pour rien. */
export function AccountLoading({ sync }) {
  const failed = sync.status === 'error';
  return (
    <Frame testid="account-loading" label="Chargement de ton compte">
      <p className="mt-auto text-base font-bold text-white text-center">{failed ? 'Impossible de lire ta sauvegarde. Vérifie ta connexion internet.' : 'Je récupère tes données…'}</p>
      {failed && <button type="button" onClick={() => sync.syncNow()} data-testid="gate-retry" className="gate-main w-full py-4 rounded-2xl text-base font-black">Réessayer</button>}
      {failed && <button type="button" onClick={() => sync.signOut()} className="text-sm font-bold text-slate-400 underline">Me déconnecter</button>}
    </Frame>
  );
}
