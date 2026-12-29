import { Art } from '../components/Art';
import NEON_COLORS from '../data/neonColors.json';
const NEON_NAMES = { lime: 'vert citron', yellow: 'jaune', orange: 'orange', red: 'rouge', magenta: 'magenta', violet: 'violet', blue: 'bleu', cyan: 'cyan' };
import { useState } from 'react';
import { BodyPic, PosePic } from '../components/ExoPic';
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
  const setNeon = id => { const p = { ...prefs, neon: id }; setPrefs(p); saveUiPrefs(p); };
  const [page, setPage] = useState(null); // null = les tuiles ; 'muscles' | 'data' | 'help' = une rubrique
  const mode = MUSCLE_MODES.find(m => m.id === (gameState.muscleMode || 'simple')) || MUSCLE_MODES[0];
  // `say` = ce que lit un lecteur d'écran ; `on` : allumé (néon), éteint (gris) ou à voir (couleur clé)
  const tile = ({ title, value, say, art, on = true, hot = false, onClick, ...p }) => (
    <button type="button" onClick={onClick} className="set-tile" data-off={!on || undefined} data-hot={hot || undefined} {...p}>
      <span className="sr-only">{say || `${title} : ${value}`}</span>
      <span className="set-tile-t" aria-hidden="true">{title}</span>
      <span className="set-tile-v" aria-hidden="true">{value}</span>
      <span className="set-tile-art" aria-hidden="true">{art}</span>
    </button>
  );
  const titles = { muscles: 'Suivi des muscles', data: 'Mes données', help: 'Aide' };
  const offline = syncStatus === 'off';
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="w-full sm:max-w-md bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 pb-8 sm:pb-4 space-y-3 max-h-[94vh] overflow-y-auto" onClick={e => e.stopPropagation()} data-testid="more-settings">
        <div className="flex items-center gap-3">
          {page && <button type="button" onClick={() => setPage(null)} className="nav-btn font-black text-xl" aria-label="Retour aux réglages" data-testid="set-back">‹</button>}
          <h3 className="flex-1 text-xl font-black text-white">{page ? titles[page] : <>Réglages<span className="sr-only"> et données</span></>}</h3>
          <button onClick={onClose} className="nav-btn font-black" aria-label="Fermer">✕</button>
        </div>

        <div className={page ? 'hidden' : 'space-y-3'}>
          <div className="flex justify-between bg-slate-950 border border-slate-800 rounded-2xl px-3 py-3" role="group" aria-label="Couleur du néon" data-testid="neon-colors">
            {Object.entries(NEON_COLORS).map(([id, hex]) => (
              <button key={id} type="button" onClick={() => setNeon(id)} aria-label={`Néon ${NEON_NAMES[id] || id}`} aria-pressed={(prefs.neon || 'lime') === id} data-testid={`neon-${id}`}
                className="tap-free w-8 h-8 rounded-full border-[3px]" style={{ backgroundColor: hex, borderColor: (prefs.neon || 'lime') === id ? '#ffffff' : 'transparent', boxShadow: `0 0 12px ${hex}88` }} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {tile({ title: 'Personnage', value: gameState.bodyHero ? 'sur l’accueil' : 'pas affiché', say: 'Mon personnage sur l’accueil', on: !!gameState.bodyHero, art: <PosePic posture={gameState.cardPose || 'base'} className="h-[4.6rem] w-16" />, role: 'switch', 'aria-checked': !!gameState.bodyHero, 'data-testid': 'toggle-body-hero', onClick: () => setGameState(prev => ({ ...prev, bodyHero: !prev.bodyHero })) })}
            {tile({ title: 'Muscles', value: mode.label, say: `Suivi des muscles : ${mode.label}`, art: <BodyPic main={['Pectoraux', 'Quadriceps', 'Abdos']} side="front" className="h-[4.6rem]" />, 'data-testid': 'set-muscles', onClick: () => setPage('muscles') })}
            {tile({ title: 'Sons', value: gameState.soundEnabled ? 'Activés' : 'Coupés', say: `Sons : ${gameState.soundEnabled ? 'activés' : 'coupés'}`, on: !!gameState.soundEnabled, art: <Art name={gameState.soundEnabled ? 'sound' : 'mute'} size={42} bare />, onClick: () => setGameState(prev => ({ ...prev, soundEnabled: !prev.soundEnabled })) })}
            {tile({ title: 'Texte', value: prefs.bigText ? 'Grand' : 'Normal', say: `Texte : ${prefs.bigText ? 'grand' : 'normal'}`, art: <span className={`disp leading-none c-neon ${prefs.bigText ? 'text-6xl' : 'text-4xl'}`}>Aa</span>, onClick: toggleBigText })}
            {tile({ title: 'Nouveautés', value: unreadNotes ? <span data-testid="notes-badge">à lire</span> : 'tout est lu', say: 'Nouveautés', hot: !!unreadNotes, art: <Art name="sparkle" size={42} bare />, 'data-testid': 'open-patchnotes', onClick: close(() => window.dispatchEvent(new Event('rondoufit-patchnotes'))) })}
            {tile({ title: 'Mes données', value: offline ? 'non connecté' : 'compte, copies', hot: offline, art: <Art name="cloud" size={42} bare />, 'data-testid': 'set-data', onClick: () => setPage('data') })}
            {tile({ title: 'Mon coach', value: 'tout régler', say: 'Assistant d’accueil (régler le coach)', art: <Art name="coach" size={42} bare />, 'data-testid': 'open-onboarding', onClick: close(onOpenOnboarding) })}
            {tile({ title: 'Aide', value: 'lexique, idées', art: <Art name="bulb" size={42} bare />, 'data-testid': 'set-help', onClick: () => setPage('help') })}
          </div>
        </div>

        {/* 4.66 (Gabin : « basique, avancé et pro ») : trois niveaux de suivi des muscles */}
        <div className={page === 'muscles' ? 'space-y-3' : 'hidden'} data-testid="muscle-modes">
          <div className="grid grid-cols-3 gap-2">
            {MUSCLE_MODES.map(m => (
              <button key={m.id} type="button" onClick={() => setGameState(prev => ({ ...prev, muscleMode: m.id }))} data-testid={`muscle-mode-${m.id}`} aria-pressed={mode.id === m.id}
                className={`min-h-[3.25rem] rounded-xl text-base font-black border-2 ${mode.id === m.id ? 'bg-pink-600 border-pink-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>{m.label}</button>
            ))}
          </div>
          <p className="text-sm font-semibold text-slate-300" data-testid="muscle-mode-help">{mode.help}</p>
        </div>

        <div className={page === 'data' ? 'space-y-2' : 'hidden'}>
          <button onClick={close(onOpenSync)} className={row} data-testid="open-account">
            <Art name="cloud" size={22} bare />
            <span>Mon compte et ma sauvegarde{offline ? ' (non connecté)' : ''}</span>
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
          {safety && (
            <button onClick={close(onRestore)} className={row}>
              <Art name="repeat" size={22} bare />
              <span>Retrouver mes données {safety.reason} <span className="block text-xs font-semibold text-slate-400">copie du {new Date(safety.savedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span></span>
            </button>
          )}
          <button onClick={close(onReset)} className="!mt-6 w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-rose-950/30 border border-rose-900/60 text-left text-sm font-bold text-rose-200" title="Réinitialiser l'aventure à zéro">
            <Art name="reset" size={22} bare />
            <span>Tout réinitialiser</span>
          </button>
        </div>

        <div className={page === 'help' ? 'space-y-2' : 'hidden'}>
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
        </div>
      </div>
    </div>
  );
}
