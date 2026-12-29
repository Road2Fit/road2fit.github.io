import { Art } from '../components/Art';
import NEON_COLORS from '../data/neonColors.json';
const NEON_NAMES = { lime: 'vert citron', yellow: 'jaune', orange: 'orange', red: 'rouge', magenta: 'magenta', violet: 'violet', blue: 'bleu', cyan: 'cyan' };
import { useState } from 'react';
import { useUnreadNotes } from '../components/PatchNotes';
import { readSafetyCopy } from '../lib/safetyCopy';
import { readUiPrefs, saveUiPrefs } from '../lib/uiPrefs';

// ⚙️ « Réglages et données » : couleur du néon, nouveautés (pastille s'il y en a une à lire), réglages et données
const row = 'w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-800 text-left text-sm font-bold text-slate-100 hover:border-slate-600';

const MUSCLE_MODES = [
  { id: 'simple', label: 'Basique', help: '5 grands groupes : pectoraux, dos, jambes, épaules et bras, abdos.' },
  { id: 'optimized', label: 'Avancé', help: '14 muscles : biceps, triceps, quadriceps, ischios, fessiers… Le coach suit chaque muscle.' },
  { id: 'pro', label: 'Pro', help: 'Avancé + les portions de chaque muscle : deltoïde avant, latéral, arrière, grand dorsal, milieu du dos, haut des pecs…' },
];

export function MoreSheet({ badges = null, activeTab, gameState, importInputRef, levelInfo, onClose, onExport, onGoTab, onOpenOnboarding, onOpenLexicon, onOpenCsvImport, onOpenRewards, onOpenSync, onOpenTrial, trialRank, onReset, onRestore, setGameState, syncStatus }) {
  const close = fn => () => { onClose(); fn(); };
  const unreadNotes = useUnreadNotes();
  const [prefs, setPrefs] = useState(readUiPrefs);
  const safety = readSafetyCopy();
  const toggleBigText = () => { const p = { ...prefs, bigText: !prefs.bigText }; setPrefs(p); saveUiPrefs(p); };
  const setNeon = id => { const p = { ...prefs, neon: id, theme: 'neon' }; setPrefs(p); saveUiPrefs(p); };
  const toggleTheme = () => { const p = { ...prefs, theme: prefs.theme === 'neon' ? 'classic' : 'neon' }; setPrefs(p); saveUiPrefs(p); };
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 pb-8 sm:pb-4 space-y-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-black text-white">Réglages et données</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 font-black" aria-label="Fermer">✕</button>
        </div>
          {prefs.theme === 'neon' && (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl px-3 py-3 space-y-2" data-testid="neon-colors">
              <p className="text-sm font-bold text-slate-200">Couleur du néon</p>
              <div className="flex flex-wrap gap-2.5">
                {Object.entries(NEON_COLORS).map(([id, hex]) => (
                  <button key={id} type="button" onClick={() => setNeon(id)} aria-label={`Néon ${NEON_NAMES[id] || id}`} aria-pressed={(prefs.neon || 'lime') === id} data-testid={`neon-${id}`}
                    className="tap-free w-9 h-9 rounded-full border-2" style={{ backgroundColor: hex, borderColor: (prefs.neon || 'lime') === id ? '#ffffff' : 'transparent', boxShadow: `0 0 12px ${hex}88` }} />
                ))}
              </div>
            </div>
          )}

        <button onClick={close(() => window.dispatchEvent(new Event('rondoufit-patchnotes')))} className={row} data-testid="open-patchnotes">
          <Art name="sparkle" size={22} bare />
          <span>Nouveautés</span>
          {unreadNotes && <span className="ml-auto px-1.5 rounded-full bg-rose-500 text-[10px] font-black text-white" data-testid="notes-badge">à lire</span>}
        </button>

        <div className="space-y-2" data-testid="more-settings">
          <div className="space-y-2 pt-1">
          <button onClick={() => setGameState(prev => ({ ...prev, soundEnabled: !prev.soundEnabled }))} className={row}>
            <Art name={gameState.soundEnabled ? 'sound' : 'mute'} size={22} bare />
            <span>Sons : {gameState.soundEnabled ? 'activés' : 'coupés'}</span>
          </button>
          {/* 4.66 (Gabin : « basique, avancé et pro ») : trois niveaux de suivi des muscles */}
          <div className={row} data-testid="muscle-modes">
            <Art name="dna" size={22} bare />
            <span className="flex-1 min-w-0">
              Suivi des muscles
              <span className="mt-1.5 flex gap-1.5">
                {MUSCLE_MODES.map(m => (
                  <button key={m.id} type="button" onClick={() => setGameState(prev => ({ ...prev, muscleMode: m.id }))} data-testid={`muscle-mode-${m.id}`} aria-pressed={(gameState.muscleMode || 'simple') === m.id}
                    className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-black border ${(gameState.muscleMode || 'simple') === m.id ? 'bg-pink-600 border-pink-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>{m.label}</button>
                ))}
              </span>
              <span className="block mt-1 text-xs font-semibold text-slate-400" data-testid="muscle-mode-help">{(MUSCLE_MODES.find(m => m.id === (gameState.muscleMode || 'simple')) || MUSCLE_MODES[0]).help}</span>
            </span>
          </div>
          <button type="button" role="switch" aria-checked={!!gameState.bodyHero} onClick={() => setGameState(prev => ({ ...prev, bodyHero: !prev.bodyHero }))} className={row} data-testid="toggle-body-hero">
            <Art name="friends" size={22} bare />
            <span className="flex-1">Mon personnage sur l’accueil</span>
            <span className={`w-11 h-6 rounded-full p-0.5 ${gameState.bodyHero ? 'switch-on' : 'bg-slate-700'}`} aria-hidden="true"><span className={`block w-5 h-5 rounded-full bg-white transition-transform ${gameState.bodyHero ? 'translate-x-5' : ''}`} /></span>
          </button>
          <button onClick={toggleTheme} className={row} data-testid="toggle-theme">
            <Art name="bolt" size={22} bare />
            <span>Style : {prefs.theme === 'neon' ? 'néon de salle' : 'classique'}</span>
          </button>
          <button onClick={toggleBigText} className={row}>
            <Art name="text" size={22} bare />
            <span>Texte : {prefs.bigText ? 'grand' : 'normal'}</span>
          </button>
          <button onClick={close(onOpenLexicon)} className={row} data-testid="open-lexicon">
            <Art name="book" size={22} bare />
            <span>Lexique de la salle (DC, RDL, top set, pump…)</span>
          </button>
          <button onClick={close(() => window.dispatchEvent(new CustomEvent('rondoufit-feedback')))} className={row} data-testid="open-feedback">
            <Art name="bulb" size={22} bare />
            <span>Signaler un problème / une idée</span>
          </button>
          <button onClick={close(() => window.dispatchEvent(new CustomEvent('rondoufit-privacy')))} className={row} data-testid="open-privacy">
            <Art name="shield" size={22} bare />
            <span>Confidentialité et mentions légales</span>
          </button>
          <button onClick={close(onOpenOnboarding)} className={row} data-testid="open-onboarding">
            <Art name="compass" size={22} bare />
            <span>Assistant d’accueil (régler le coach)</span>
          </button>
          <button onClick={close(onOpenSync)} className={row} data-testid="open-account">
            <Art name="cloud" size={22} bare />
            <span>Mon compte et ma sauvegarde{syncStatus === 'off' ? ' (non connecté)' : ''}</span>
          </button>
          <button onClick={close(onExport)} className={row} title="Exporter une sauvegarde (JSON)">
            <Art name="save" size={22} bare />
            <span>Exporter mes données</span>
          </button>
          <button onClick={close(() => importInputRef.current && importInputRef.current.click())} className={row} title="Importer une sauvegarde (JSON)">
            <Art name="download" size={22} bare />
            <span>Importer une sauvegarde</span>
          </button>
          <button onClick={close(onOpenCsvImport)} className={row} data-testid="open-csv-import">
            <Art name="chart" size={22} bare />
            <span>Importer depuis Hevy ou Strong</span>
          </button>
          </div>
        <div className="pt-1 mt-2 border-t border-slate-800 space-y-2">
          {safety && (
            <button onClick={close(onRestore)} className={row}>
              <Art name="repeat" size={22} bare />
              <span>Retrouver mes données {safety.reason} <span className="block text-xs font-semibold text-slate-400">copie du {new Date(safety.savedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span></span>
            </button>
          )}
          <button onClick={close(onReset)} className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-rose-950/30 border border-rose-900/60 text-left text-sm font-bold text-rose-200" title="Réinitialiser l'aventure à zéro">
            <Art name="reset" size={22} bare />
            <span>Tout réinitialiser</span>
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
