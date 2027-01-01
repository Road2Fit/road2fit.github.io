import { useEffect, useRef, useState } from 'react';
import { Art } from '../Art';
import { BodyPic } from '../ExoPic';
import { WeekDays } from './WeekSettings';
import { coachFmt } from '../../coach/labels';
import { getCardioSettings } from '../../coach/cardio';
import { plyoPerWeek } from '../../coach/contraction';
import { PLACES, placeOf } from '../../coach/equipment';
import { getExperience, LEVELS } from '../../coach/experience';
import { painLabel, painsOf } from '../../coach/pains';
import { activeProfile } from '../../coach/profiles';
import { sportInfo } from '../../data/sports';
import { card } from './ui';

// Coach → Réglages (5.9, design D1 choisi par Gabin, comme « Réglages » de l'appli) : une tuile par réglage avec sa valeur
// actuelle ; la toucher ouvre une fenêtre en bas avec juste ce réglage. Les fenêtres restent montées (`hidden`) : rien de
// commencé n'est perdu en la refermant. NOUVEAU réglage du coach = dans la fenêtre de sa tuile, jamais un bloc de plus sur la page.
const PROFILE_SHORT = { puissance: 'Force', hypertrophie: 'Muscle', endurance: 'Endurance' };
const MONTHS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const shortDay = iso => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

/** Ce que montre chaque tuile : { id, title, value, art, off (désactivé), hot (à faire) }. Fonction pure. */
export function settingsTiles({ gameState, coach, today, w0, weight }) {
  const pains = painsOf(coach);
  const level = getExperience(gameState);
  const cardio = getCardioSettings(gameState);
  const prof = activeProfile(gameState, today).id;
  const jumps = plyoPerWeek(coach);
  const height = Number((coach.profile || {}).heightCm) || 0;
  const comps = (coach.matchDates || []).filter(d => d >= today).sort();
  const goal = coach.mainGoal && coach.mainGoal.kind ? coach.mainGoal : null;
  const more = (coach.goals || []).length;
  const sport = sportInfo(coach.sport).label;
  const withSport = (coach.volleyDays || []).length > 0;
  const cardioN = cardio.days.length || cardio.perWeek;
  const reads = !!gameState.aiConsent && coach.aiReview === true;
  const ask = !!(coach.program && coach.program.askTakeOver);
  return [
    { id: 'objectif', title: more && goal ? 'Objectifs' : 'Objectif', value: goal ? `${goal.text.replace(/(\d) (kg|cm|min|reps?)\b/g, '$1\u00a0$2')}${more ? ` + ${more}` : ''}` : 'à choisir', art: 'target', hot: !goal },
    { id: 'corps', title: 'Mon corps', value: [height && `${coachFmt(height / 100).replace(/,(\d)$/, ',$10')} m`, weight && `${coachFmt(weight)} kg`].filter(Boolean).join(' · ') || 'à remplir', art: 'body' },
    { id: 'douleurs', title: 'Douleurs', value: !pains.length ? 'aucune' : pains.length === 1 ? painLabel(pains[0]) : `${pains.length} zones`, art: 'warn', off: !pains.length },
    { id: 'niveau', title: 'Niveau', value: level ? (LEVELS.find(l => l.id === level.level) || LEVELS[0]).label : 'à préciser', art: 'trophy', off: !level },
    { id: 'lieu', title: 'Lieu', value: PLACES.find(p => p.id === placeOf(coach)).label, art: 'lifter' },
    { id: 'style', title: 'Style de travail', value: `${PROFILE_SHORT[prof] || 'Automatique'}${w0.cycle ? ` · sem. ${w0.cycle.n}/${w0.cycle.len}` : ''}`, art: 'dumbbell' },
    { id: 'sauts', title: withSport ? `Sauts et ${sport.length <= 9 ? sport : 'sport'}` : 'Sauts', value: jumps ? `${jumps} par semaine` : withSport ? 'sans sauts' : 'aucun', art: 'rocket', off: !jumps },
    { id: 'cardio', title: 'Cardio', value: cardio.on ? `${cardioN} × ${cardio.minutes} min` : 'désactivé', art: 'heart', off: !cardio.on },
    { id: 'competitions', title: 'Compétitions', value: comps.length ? `${shortDay(comps[0])}${comps.length > 1 ? ` + ${comps.length - 1}` : ''}` : 'aucune', art: 'flag', off: !comps.length },
    { id: 'rappels', title: 'Rappels', value: coach.reminders ? 'activés' : 'désactivés', art: 'calendar', off: !coach.reminders },
    { id: 'ia', title: 'Coach IA', value: reads ? 'relit tes séances' : gameState.aiConsent ? 'à la demande' : 'pas activé', art: 'coach', off: !gameState.aiConsent },
    { id: 'programme', title: 'Mon programme', value: ask ? 'réponds au coach' : coach.program ? coach.program.name || 'en cours' : 'aucun', art: 'clipboard', off: !coach.program, hot: ask },
  ];
}

const ONE = ['douleurs', 'lieu', 'cardio', 'competitions', 'rappels']; // fenêtres à un seul bloc : son titre ferait doublon

export function CoachSettingsPage({ gameState, coach, today, w0, weight, panels }) {
  const [open, setOpen] = useState(null);
  const from = useRef(null);
  const box = useRef(null);
  const show = id => e => { from.current = e.currentTarget; setOpen(id); };
  const close = () => { setOpen(null); if (from.current) { try { from.current.focus({ preventScroll: true }); } catch (e) { /* rien */ } } };
  useEffect(() => {
    if (!open) return undefined;
    if (box.current) box.current.scrollTop = 0;
    const key = e => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  const tiles = settingsTiles({ gameState, coach, today, w0, weight });
  const n = coach.splitMode === 'trio' ? 3 : coach.sessionsPerWeek;
  const minutes = Number(coach.sessionMinutes) || 0;
  const week = `${plural(n, 'séance')} · ${minutes ? `${minutes} min` : 'durée libre'}`;
  const content = panels(close);
  const title = open === 'semaine' ? 'Ma semaine' : (tiles.find(t => t.id === open) || {}).title;
  return (
    <div className="space-y-2.5 page-in cset" data-testid="coach-settings-page">
      <button type="button" className="set-tile cset-week" data-testid="cset-semaine" onClick={show('semaine')}>
        <span className="sr-only">Ma semaine : {week}</span>
        <span className="flex w-full items-baseline justify-between gap-2" aria-hidden="true"><span className="set-tile-t">Ma semaine</span><span className="set-tile-v">{week}</span></span>
        <WeekDays coach={coach} />
      </button>
      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map(t => (
          <button key={t.id} type="button" className="set-tile" data-off={t.off || undefined} data-hot={t.hot || undefined} data-testid={`cset-${t.id}`} onClick={show(t.id)}>
            <span className="sr-only">{t.title} : {t.value}</span>
            <span className="set-tile-t" aria-hidden="true">{t.title}</span>
            <span className="set-tile-v" aria-hidden="true">{t.value}</span>
            <span className="set-tile-art" aria-hidden="true">{t.art === 'body' ? <BodyPic main={['Pectoraux', 'Quadriceps', 'Abdos']} side="front" className="h-[3.9rem] w-9" /> : <Art name={t.art} size={34} bare />}</span>
          </button>
        ))}
      </div>

      <div className={open ? 'cset-veil fixed inset-0 !mt-0 z-[65] bg-slate-950/80 flex items-end sm:items-center justify-center' : 'hidden'} onClick={close} data-testid="cset-sheet">
        <div ref={box} className="cset-box w-full sm:max-w-md bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl px-4 pb-8 sm:pb-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
          <div className="cset-head flex items-center gap-3">
            <h3 className="flex-1 text-2xl font-black text-white disp leading-none">{title}</h3>
            <button type="button" onClick={close} className="nav-btn font-black" aria-label="Fermer">✕</button>
          </div>
          {Object.entries(content).map(([id, el]) => <div key={id} className={open === id ? 'cset-panel' : 'hidden'} data-solo={ONE.includes(id) || undefined} data-testid={`cset-panel-${id}`}>{el}</div>)}
        </div>
      </div>
    </div>
  );
}

/** Forme des séries : variée (pyramides, dégressives, supersets…) ou classique. */
export function MethodStyle({ coach, updateCoach }) {
  const cur = ['variety', 'classic'].includes(coach.methodStyle) ? coach.methodStyle : 'evidence';
  return (
    <section className={card} data-testid="method-style">
      <h3 className="font-black text-white"><Art name="sparkle" />Forme des séries</h3>
      <div className="flex flex-wrap gap-2 text-xs">
        {[['evidence', 'Selon les études'], ['variety', 'Variée'], ['classic', 'Classique']].map(([id, lab]) => (
          <button key={id} type="button" data-testid={`method-style-${id}`} onClick={() => updateCoach({ methodStyle: id })} aria-pressed={cur === id} className={`px-3 py-1.5 rounded-lg font-black border ${cur === id ? 'bg-pink-600 border-pink-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>{lab}</button>
        ))}
      </div>
    </section>
  );
}

/** Relecture des séances par le coach IA (5.7), si la personne a activé le coach intelligent. */
export function AiSettings({ coach, consent, updateCoach }) {
  if (!consent) return <section className={card} data-testid="ai-off"><p className="text-sm text-slate-300">Pour l’activer : page Séance, « Parle à ton coach ».</p></section>;
  const on = coach.aiReview === true;
  return (
    <section className={card} data-testid="ai-review-setting">
      <button type="button" role="switch" aria-checked={on} onClick={() => updateCoach({ aiReview: !on })} className="w-full flex items-center gap-3 text-left">
        <span className="flex-1 text-base font-black text-white">Il relit tes séances</span>
        <span className="cset-switch" aria-hidden="true" />
      </button>
      <p className="text-xs text-slate-400">Surtout au début : ensuite l’appli applique seule ce qu’elle a appris. Il revient quand tes objectifs changent, ou toutes les 6 semaines.</p>
    </section>
  );
}
