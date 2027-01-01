import { Art } from '../Art';
import { useUnreadNotes } from '../PatchNotes';
import { useEffect, useMemo, useState } from 'react';
import { MuscleBodyMap } from '../coach/MuscleBodyMap';
import { coachBalance } from '../../coach/advice';
import { getTodayISODate } from '../../lib/dates';
import { activeCosmetics } from '../../data/rewards';
import { JigglypuffAvatar } from '../JigglypuffAvatar';
import { NeutralAvatar } from '../NeutralAvatar';
import { getAllEntries } from '../../lib/quests';
import { weekStreak } from '../../lib/xp';
import { PlayerCard } from './PlayerCard';
import { ProfileHero } from './ProfileHero';
import { coinsLeft } from '../../anim/shop';
import { NEUTRAL, pick } from '../../edition';
import { BRAND } from '../../lib/brand';

const chip = 'px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1';

// Logo du nom (R2F en néon, « 2G ») : l'image comprend le halo, d'où les marges négatives.
// 5.9.1 (Gabin) : le toucher ramène à l'écran principal, Coach → Séance.
const NameLogo = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Road2Fit, aller à la séance" data-testid="logo-home" className="logo-home shrink-0 -my-2 -mx-1.5">
    <img src={BRAND.name} alt="Road2Fit" width="480" height="230" draggable="false" data-testid="app-title" className="h-10 sm:h-14 w-auto max-w-none" />
  </button>
);

// Icône de la personne entourée d'une jauge (la progression vers le niveau suivant, sans chiffres).
function AvatarRing({ gameState, hero, pct, size = 52, locked = false }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#1e293b" strokeWidth="7" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={locked ? '#f59e0b' : 'var(--ring-color, #ec4899)'} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(100, pct)) / 100)} className="transition-all duration-700" data-testid="xp-ring" />
      </svg>
      <span className="rounded-full bg-slate-950 flex items-center justify-center overflow-hidden" style={{ width: size - 12, height: size - 12 }}>
        {NEUTRAL ? <NeutralAvatar name={hero} size={size - 16} /> : <JigglypuffAvatar currentWeightKg={gameState.userWeightKg} targetWeightKg={gameState.targetWeightKg} size={size - 16} />}
      </span>
      {locked && <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center text-[11px]">🔒</span>}
    </span>
  );
}

// En-tête épuré : seulement l'icône (jauge d'EXP autour), le nom, l'état de la sauvegarde s'il y a un souci et ⚙️.
// Toucher l'icône ouvre le profil : niveau, EXP, rang, épreuve, série et bonus, poids, muscles, récompenses.
export function HeaderProfile({
  currentStreak, gameState, levelInfo, lifetimeStats, onOpenMore, onOpenRewards, onOpenSync, onOpenTrial,
  onRetrySync, setActiveTab, streakBonusPct, syncStatus, trialRank, renderWeight, onPose,
}) {
  const unreadNotes = useUnreadNotes();
  const [open, setOpen] = useState(false);
  const [showWeight, setShowWeight] = useState(false);
  const [card, setCard] = useState(false);
  // ouvrir directement le suivi du poids depuis ailleurs (événement rondoufit-open-weight)
  useEffect(() => {
    const h = () => { setOpen(true); setShowWeight(true); };
    window.addEventListener('rondoufit-open-weight', h);
    return () => window.removeEventListener('rondoufit-open-weight', h);
  }, []);
  const { theme, title } = activeCosmetics(gameState.cosmetics, levelInfo.level);
  const hero = /^Dresseur/i.test(gameState.heroName || '') ? '' : gameState.heroName || ''; // le nom par défaut de l'édition Rondoudou n'est pas un prénom
  const balanceRows = useMemo(() => (open ? coachBalance(gameState, getTodayISODate()).rows : null), [open, gameState.muscleMode, gameState.quests]);
  const sessions = useMemo(() => (open ? new Set(getAllEntries(gameState).map(e => e.date)).size : 0), [open, gameState.quests]);
  const weeks = useMemo(() => (open ? weekStreak(gameState, getTodayISODate()) : 0), [open, gameState.quests]);
  const locked = !!levelInfo.locked;
  const syncProblem = syncStatus === 'off' || syncStatus === 'error';
  const coins = coinsLeft(levelInfo.level, gameState.avatarOwned);
  const openAvatar = () => { setOpen(false); try { window.dispatchEvent(new CustomEvent('rondoufit-avatar')); } catch (e) { /* rien */ } };
  const go = tab => { setOpen(false); setActiveTab(tab); };
  const goHome = () => {
    window.__r2fCoachPage = 'seance';
    go('coach');
    try { window.dispatchEvent(new CustomEvent('rondoufit-coach-page', { detail: 'seance' })); window.scrollTo({ top: 0 }); } catch (e) { /* rien */ }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setOpen(true)} aria-label="Mon profil" data-testid="profile-button" className="tap-free rounded-full">
          <AvatarRing gameState={gameState} hero={hero} pct={levelInfo.progressPct} locked={locked} />
        </button>
        {/* prénom puis niveau, juste à côté (le nom long se raccourcit, le niveau reste visible) */}
        <div className="flex-1 min-w-[4rem] flex items-baseline gap-2">
          <h1 className={`min-w-0 ${NEUTRAL && !hero ? '' : 'truncate'} text-lg sm:text-2xl font-black tracking-tight bg-gradient-to-r from-pink-300 via-rose-200 to-amber-200 bg-clip-text text-transparent`}>
            {pick('From Grosdoudou to Rondoudou', hero || <NameLogo onClick={goHome} />)}
          </h1>
          {NEUTRAL && hero && <span className="shrink-0 text-xs sm:text-sm font-black text-pink-300" data-testid="header-level">Niv. {levelInfo.level}</span>}
        </div>
        {NEUTRAL && hero && <NameLogo onClick={goHome} />}
        {syncProblem && (
          <button type="button" onClick={syncStatus === 'error' ? onRetrySync : onOpenSync} aria-label="Mon compte et ma sauvegarde"
            className={`${chip} ${syncStatus === 'off' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
            ⚠️<span className="hidden sm:inline ml-1">{syncStatus === 'off' ? 'Non sauvegardé' : 'Réessayer'}</span>
          </button>
        )}
        <button type="button" onClick={onOpenMore} title="Réglages et données" aria-label="Réglages et données"
          className="relative shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:text-white">
          <Art name="gear" size={22} bare />
          {unreadNotes && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 border-2 border-slate-950" data-testid="gear-badge" aria-label="Nouveautés à lire" />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[65] bg-slate-950/85 backdrop-blur-sm flex items-start justify-center px-3 pt-14 pb-6 overflow-y-auto" onClick={() => setOpen(false)}>
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 space-y-4 overflow-hidden" onClick={e => e.stopPropagation()} role="dialog" aria-label="Mon profil" data-testid="profile-sheet">
            <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="absolute top-3 right-3 z-10 w-9 h-9 rounded-lg bg-slate-800 text-slate-300 font-black">✕</button>
            <ProfileHero locked={locked} />
            <div>
              <p className="text-sm font-black uppercase c-key leading-tight" data-testid="profile-rank">{levelInfo.rank.title}</p>
              <div className="flex items-end justify-between gap-3">
                <p className="disp text-4xl leading-none text-white">Niveau {levelInfo.level}</p>
                <button type="button" onClick={openAvatar} data-testid="profile-coins" aria-label={`${coins} pièces pour la boutique de ton personnage`} className="flex items-center gap-2 disp text-3xl leading-none text-white shrink-0"><Art name="gem" size={22} bare />{coins}</button>
              </div>
              {title.id && <p className="mt-1.5 text-xs font-bold text-slate-300">{title.label}</p>}
              <div className="mt-2.5 w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full bg-gradient-to-r ${theme.bar}`} style={{ width: `${levelInfo.progressPct}%` }} />
              </div>
              <p className="mt-1 text-right text-xs font-bold text-slate-400">{levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} EXP</p>
              {locked ? (
                <p className="mt-2 text-xs text-amber-300">🔒 Niveau bloqué : réussis l’épreuve pour devenir {levelInfo.locked.badge} {levelInfo.locked.title}. Ton EXP en réserve : {levelInfo.reserve}.</p>
              ) : levelInfo.nextRank && (
                <p className="mt-2 text-xs text-slate-400">Prochain rang : {levelInfo.nextRank.badge} {levelInfo.nextRank.title} (niveau {levelInfo.nextRank.minLevel}, encore {levelInfo.xpToNextRank} EXP)</p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2" data-testid="profile-figures">
              {[['calendar', sessions, 'séance'], ['flame', weeks, 'semaine', 'd’affilée'], ['trophy', (gameState.unlockedAchievements || []).length, 'trophée']].map(([icon, v, t, more]) => (
                <div key={t} className="rounded-2xl bg-slate-950 border border-slate-800 py-2.5 text-center">
                  <span className="flex justify-center c-neon mb-1"><Art name={icon} size={22} bare /></span>
                  <p className="disp text-3xl leading-none text-white">{v}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{t}{v > 1 ? 's' : ''}{more ? ` ${more}` : ''}</p>
                </div>
              ))}
            </div>

            <button type="button" onClick={() => setCard(true)} data-testid="profile-card" data-hero data-key className="w-full py-3 rounded-2xl bg-pink-600 text-white font-black"><Art name="friends" size={18} />Ma carte</button>

            <div className="flex flex-wrap gap-1.5">
              {currentStreak > 1 && <span className={`${chip} bg-amber-500/15 text-amber-300 border-amber-500/30`}><Art name="flame" size={15} bare /> {currentStreak} jours de suite</span>}
              {streakBonusPct > 0 && <span className={`${chip} bg-slate-800 text-amber-200 border-slate-700`}><Art name="bolt" size={14} bare />+{streakBonusPct} % d’EXP</span>}
              <span className={`${chip} bg-slate-800 text-slate-200 border-slate-700`}>{lifetimeStats.totalKcal} kcal au total</span>
              <button type="button" onClick={() => setShowWeight(v => !v)} aria-pressed={showWeight} data-testid="profile-weight-toggle" className={`${chip} ${showWeight ? 'bg-pink-600 text-white border-pink-400' : 'bg-slate-800 text-slate-200 border-slate-600'}`}><Art name="scale" size={15} bare /> {gameState.userWeightKg} kg ➔ {gameState.targetWeightKg} kg</button>
              <button type="button" onClick={() => { setOpen(false); onOpenSync(); }} aria-label="Mon compte et ma sauvegarde"
                className={`${chip} ${syncStatus === 'synced' ? 'bg-slate-800 text-emerald-300 border-slate-700' : syncProblem ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-slate-800 text-amber-300 border-slate-700'}`}>
                {syncStatus === 'synced' ? '☁️ Sauvegardé' : syncStatus === 'off' ? '⚠️ Non sauvegardé' : syncStatus === 'error' ? '⚠️ Sauvegarde injoignable' : '☁️ …'}
              </button>
            </div>

            {showWeight && renderWeight && <div className="space-y-4" data-testid="profile-weight">{renderWeight()}</div>}

            {balanceRows && (
              <button type="button" onClick={() => { window.__r2fCoachPage = 'equilibre'; go('coach'); try { window.dispatchEvent(new CustomEvent('rondoufit-coach-page', { detail: 'equilibre' })); } catch (e) { /* rien */ } }} aria-label="Muscles à travailler" data-testid="profile-balance" className="w-full flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-2xl p-3 text-left">
                <MuscleBodyMap rows={balanceRows} mini />
                <span className="text-sm font-bold text-slate-200">Équilibre des muscles</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              {trialRank && <button type="button" onClick={() => { setOpen(false); onOpenTrial(); }} className={`py-3 rounded-xl text-sm font-black ${locked ? 'bg-amber-400 text-slate-950 animate-pulse' : 'bg-slate-800 text-slate-100'}`}>🔒 Épreuve de rang</button>}
              <button type="button" onClick={() => setShowWeight(v => !v)} aria-pressed={showWeight} data-testid="profile-weight-button" className={`py-3 rounded-xl text-sm font-bold ${showWeight ? 'bg-pink-600 text-white' : 'bg-slate-800 text-slate-100'}`}><Art name="scale" size={16} />Mon poids</button>
              <button type="button" onClick={() => { setOpen(false); onOpenRewards(); }} className="py-3 rounded-xl text-sm font-bold bg-slate-800 text-slate-100"><Art name="gift" size={16} />Récompenses</button>
              <button type="button" onClick={openAvatar} data-testid="profile-avatar" className="py-3 rounded-xl text-sm font-bold bg-slate-800 text-slate-100"><Art name="lifter" size={16} />Mon avatar</button>
              <button type="button" onClick={() => go('bilan')} className="py-3 rounded-xl text-sm font-bold bg-slate-800 text-slate-100"><Art name="chart" size={16} />Bilan</button>
              <button type="button" onClick={() => go('trophies')} className="py-3 rounded-xl text-sm font-bold bg-slate-800 text-slate-100"><Art name="trophy" size={16} />Trophées</button>
            </div>
          </div>
        </div>
      )}
      {card && <PlayerCard gameState={gameState} levelInfo={levelInfo} name={hero || pick('Rondoudou', 'Moi')} onClose={() => setCard(false)} onPose={onPose} />}
    </>
  );
}
