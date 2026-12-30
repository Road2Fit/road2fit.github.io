import { useState } from 'react';
import { AccountForm } from './AccountForm';
import { BRAND } from '../lib/brand';
import { readLastUser } from '../sync/storage';

const Frame = ({ children, testid, label }) => (
  <div className="fixed inset-0 z-[89] bg-slate-950 overflow-y-auto" style={{ margin: 0 }} role="dialog" aria-label={label} data-testid={testid}>
    <div className="min-h-full max-w-md mx-auto px-5 py-8 flex flex-col justify-center gap-5">{children}</div>
  </div>
);

// La route qui part de l'écran vers l'arrivée : allumée au bout (thème de l'appli).
const Road = () => (
  <svg viewBox="0 0 320 160" className="w-full max-w-xs mx-auto" fill="none" aria-hidden="true">
    <path className="road-base" d="M40 136 C40 90 280 118 280 68 C280 34 160 48 160 14" strokeLinecap="round" />
    <path className="road-dash" d="M40 136 C40 90 280 118 280 68 C280 34 160 48 160 14" />
    <path className="road-lit" d="M40 136 C40 90 280 118 280 68" strokeLinecap="round" />
    <circle className="gate-stop" cx="40" cy="136" r="9" /><circle className="gate-stop" cx="280" cy="68" r="9" />
  </svg>
);

/**
 * Première page (5.1, demande de Gabin) : « J'ai un compte » ou « Créer un compte », avant tout le reste.
 * `onLater` : seulement si ce téléphone contient déjà des données (jamais bloqué hors de ses propres séances, en salle sans réseau).
 */
export function AccountGate({ sync, recovery = null, onLater = null }) {
  const [mode, setMode] = useState(sync.needsLogin ? 'signin' : null);
  const form = recovery || mode;
  return (
    <Frame testid="account-gate" label="Connexion">
      <img src={BRAND.name} alt="Road2Fit" width="480" height="230" draggable="false" className={`${form ? 'h-20' : 'h-32'} w-auto mx-auto`} />
      {form ? (
        <>
          <AccountForm key={recovery ? 'recovery' : mode} sync={sync} recovery={recovery} start={mode || 'signin'} />
          {!recovery && <button type="button" onClick={() => setMode(null)} data-testid="gate-back" className="text-sm font-bold text-slate-400 underline">← Retour</button>}
        </>
      ) : (
        <>
          <Road />
          <div className="space-y-3">
            <button type="button" onClick={() => setMode('signin')} data-testid="gate-signin" className="gate-main w-full py-4 rounded-2xl text-base font-black">J’ai un compte, me connecter</button>
            <button type="button" onClick={() => setMode('signup')} data-testid="gate-signup" className="w-full py-4 rounded-2xl bg-slate-800 border border-slate-600 text-white text-base font-black">Créer un compte</button>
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
      <img src={BRAND.name} alt="Road2Fit" width="480" height="230" draggable="false" className="h-32 w-auto mx-auto" />
      <p className="text-base font-bold text-white text-center">{failed ? 'Impossible de lire ta sauvegarde. Vérifie ta connexion internet.' : 'Je récupère tes données…'}</p>
      {failed && <button type="button" onClick={() => sync.syncNow()} data-testid="gate-retry" className="gate-main w-full py-4 rounded-2xl text-base font-black">Réessayer</button>}
      {failed && <button type="button" onClick={() => sync.signOut()} className="text-sm font-bold text-slate-400 underline">Me déconnecter</button>}
    </Frame>
  );
}
