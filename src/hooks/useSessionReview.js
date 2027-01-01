import { useEffect, useRef, useState } from 'react';
import { aiStatus } from '../ai/client';
import { askReview } from '../ai/review';
import { countTry, judgeReview, learn, reviewFor, saveReview } from '../coach/review';
import { getCoachSettings } from '../coach/settings';
import { addDaysISO } from '../lib/dates';
import { readAccount, readLastUser } from '../sync/storage';

// 5.7 : le coach IA relit la prochaine séance, tout seul, une fois : la veille ou le jour même, ou à l'ouverture de la séance.
// Seulement si la personne a dit oui (coach.aiReview === true). Au plus 2 demandes par jour de séance, jamais deux à la fois.
// Un échec ne gêne rien : la séance reste celle de l'appli.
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
  const due = !!(ready && coach.aiReview === true && r && !plan && !busy && !session.duo && !session.maxTest && (open || session.date <= addDaysISO(today, 1))
    && !reviewFor(gameState, r.key, r.sig) && ((((coach.reviews || {})[r.key] || {}).tries || 0) < MAX_TRIES));
  const key = r ? `${r.key}|${r.sig}` : '';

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
    if (!due || running || (failed[key] && Date.now() - failed[key] < 600000)) return undefined;
    // un court délai : pas de demande pour une page seulement traversée, ni pendant que la sauvegarde arrive
    const t = setTimeout(async () => {
      const who = userId();
      if (running || !write(who, true, c => countTry(c, r.key, 1))) return;
      running = true;
      setLoading(true);
      try {
        const x = judgeReview(live.current, session, await askReview(live.current, session, today, { iso: session.date }), ctx);
        const { learn: texts, forget, ...rest } = x;
        write(who, true, c => learn(saveReview(c, r.key, { ...rest, sig: r.sig, at: today }, today), texts, forget, today));
      } catch (e) {
        failed[key] = Date.now();
        if (FREE.includes(e.code)) write(who, true, c => countTry(c, r.key, -1));
      } finally { running = false; setLoading(false); }
    }, open ? 300 : 4000);
    return () => clearTimeout(t);
  }, [due, key, open]);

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
    loading, manual, error, ask: ready ? ask : null, saved: r ? reviewFor(gameState, r.key, r.sig) : null,
    asking: ready && coach.aiReview === undefined, // accepté avant la 5.7 : on demande une fois avant tout envoi automatique
    choose: yes => setGameState(prev => ({ ...prev, coach: { ...getCoachSettings(prev), aiReview: yes } })),
  };
}
