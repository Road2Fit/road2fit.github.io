import { useEffect, useRef, useState } from 'react';
import { aiStatus } from '../ai/client';
import { askReview } from '../ai/review';
import { addLessons, logReview, needsReview, renewLessons } from '../coach/lessons';
import { activeProfile } from '../coach/profiles';
import { countTry, judgeReview, learn, reviewFor, saveReview, teach } from '../coach/review';
import { getCoachSettings } from '../coach/settings';
import { addDaysISO } from '../lib/dates';
import { readAccount, readLastUser } from '../sync/storage';

// 5.7 : le coach IA relit la prochaine séance, tout seul, une fois : la veille ou le jour même, ou à l'ouverture de la séance.
// Seulement si la personne a dit oui (coach.aiReview === true). Au plus 2 demandes par jour de séance, jamais deux à la fois.
// Un échec ne gêne rien : la séance reste celle de l'appli.
// 5.8 (Gabin : « l'IA au début, et après il n'y a plus besoin ») : seulement si la situation est nouvelle pour l'IA (coach/lessons.js) ;
// sinon l'appli applique seule ce qu'elle a retenu, et un bouton permet de redemander un avis.
const MAX_TRIES = 2;
const FREE = ['auth', 'quota', 'quota_month', 'budget', 'not_configured']; // refusé avant d'appeler l'IA : rien n'a été dépensé
let running = false;
const failed = {};
const userId = () => { const a = readAccount(); return (a && a.session && a.session.user && a.session.user.id) || ''; };

export function useSessionReview({ gameState, setGameState, setGameStateAuto, isLoaded, ctx, session, plan, today, open, busy }) {
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState(null); // relecture demandée pour une séance modifiée : proposée, jamais appliquée seule
  const [error, setError] = useState('');
  const live = useRef(gameState);
  live.current = gameState;
  const coach = getCoachSettings(gameState);
  const ready = aiStatus(gameState) === 'ok';
  const loaded = () => !isLoaded || isLoaded.current !== false;
  const r = session && session.review;
  const [asked, setAsked] = useState('');
  const key = r ? `${r.key}|${r.sig}` : '';
  const profile = r ? activeProfile(gameState, session.date).id : null;
  const can = !!(ready && coach.aiReview === true && r && !plan && !busy && !session.duo && !session.maxTest
    && !reviewFor(gameState, r.key, r.sig) && ((((coach.reviews || {})[r.key] || {}).tries || 0) < MAX_TRIES));
  const isNew = can && needsReview(coach, session, profile, today);
  const due = can && (asked === key || (isNew && (open || session.date <= addDaysISO(today, 1))));

  // Deux comptes ne se mélangent jamais : une réponse arrivée après une déconnexion ou un changement de compte est jetée.
  const write = (who, auto, fn) => {
    if (!who || userId() !== who || readLastUser() !== who || !loaded()) return false;
    (auto ? setGameStateAuto || setGameState : setGameState)(prev => {
      const c = getCoachSettings(prev);
      return prev.aiConsent && (!auto || c.aiReview === true) ? { ...prev, coach: fn(c) } : prev;
    });
    return true;
  };

  useEffect(() => {
    if (!due || running || (asked !== key && failed[key] && Date.now() - failed[key] < 600000)) return undefined;
    // un court délai : pas de demande pour une page seulement traversée, ni pendant que la sauvegarde arrive
    const t = setTimeout(async () => {
      const who = userId();
      if (running || !write(who, true, c => countTry(c, r.key, 1))) { setAsked(''); return; }
      running = true;
      setLoading(true);
      try {
        const x = judgeReview(live.current, session, await askReview(live.current, session, today, { iso: session.date }), ctx);
        const { learn: texts, forget, ...rest } = x;
        const rules = x.blocked ? [] : teach(live.current, session, x.changes, { iso: session.date, day: r.key, today, matchWeek: ctx.matchWeek });
        write(who, true, c => addLessons(logReview((x.blocked ? y => y : y => renewLessons(y, session, profile, today))(learn(saveReview(c, r.key, { ...rest, sig: r.sig, at: today }, today), texts, forget, today)), session, profile, !x.changes.length && !x.blocked, today), rules, today));
      } catch (e) {
        failed[key] = Date.now();
        if (FREE.includes(e.code)) write(who, true, c => countTry(c, r.key, -1));
        if (asked === key) setError(e.message);
      } finally { running = false; setLoading(false); setAsked(''); }
    }, open ? 300 : 4000);
    return () => clearTimeout(t);
  }, [due, key, open, asked]);

  const ids = session ? session.exercises.map(e => `${e.questId}:${e.sets}:${e.load}`).join() : '';
  useEffect(() => { setManual(null); setError(''); }, [ids]);
  const ask = async () => {
    if (running || !session) return;
    const who = userId();
    running = true;
    setLoading(true);
    setError('');
    try {
      const x = judgeReview(live.current, session, await askReview(live.current, session, today, { iso: session.date, custom: true }), ctx);
      if (write(who, false, c => learn(c, x.learn, x.forget, today))) setManual(x);
    } catch (e) { setError(e.message); } finally { running = false; setLoading(false); }
  };
  return {
    loading, manual, error, ask: plan ? (ready ? ask : null) : can && !isNew ? () => { if (running) return; setError(''); setAsked(key); } : null, saved: r ? reviewFor(gameState, r.key, r.sig) : null,
    asking: ready && coach.aiReview === undefined, // accepté avant la 5.7 : on demande une fois avant tout envoi automatique
    choose: yes => setGameState(prev => ({ ...prev, coach: { ...getCoachSettings(prev), aiReview: yes } })),
  };
}
