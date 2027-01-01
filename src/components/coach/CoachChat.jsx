import { dropLesson, lessonText, liveLessons } from '../../coach/lessons';
import { useCallback, useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { Art } from '../Art';
import { aiStatus, callAi } from '../../ai/client';
import { applyActions, applyUndo, normalizeActions, undoSnapshot } from '../../ai/actions';
import { createExerciseWithAi } from '../../ai/exercise';
import { researchGesture, saveProgram } from '../../ai/research';
import { gestureGoal, goalPushedOut } from '../../coach/goalSetup';
import { catalogText, coachContext, libraryText, upcomingSessions } from '../../ai/context';
import { formatDayFr } from '../../lib/dates';
import { useSpeech } from '../../ai/useSpeech';
import { getCoachSettings } from '../../coach/settings';
import { getTodayISODate } from '../../lib/dates';
import { cleanText } from '../../edition';
import { compareSessions, diffSessions, nextSessionOf, sessionView, verifyActions } from '../../coach/sessionDiff';
import { CoachHero, DecisionRoad, SessionPreview, helloText } from './CoachTalk';

const CHAT_KEY = 'rondoufit:aiChat';
const readChat = () => { try { const a = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]'); return Array.isArray(a) ? a.slice(-30) : []; } catch { return []; } };
const writeChat = a => { try { localStorage.setItem(CHAT_KEY, JSON.stringify(a.slice(-30))); } catch { /* rien */ } };
// 4.62 : journal des changements faits par le coach (gardé même si la discussion est effacée), chacun annulable
const LOG_KEY = 'rondoufit:coachChanges';
const readLog = () => { try { const a = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); return Array.isArray(a) ? a.slice(-40) : []; } catch { return []; } };
// 4.74 : une demande en cours continue si la fenêtre est fermée ou si on change d'onglet : la discussion vit ici, l'écran ouvert la suit
let live = null; // écran ouvert : { msgs(), log(), setMsgs, setLog, setBusy }
let busy = { loading: false, searching: '' };
let working = 0; // propositions en cours d'application
let unseen = false; // réponse arrivée fenêtre fermée : la prochaine ouverture montre la discussion, pas l'accueil
const setBusy = b => { busy = b; if (live) live.setBusy(b); };
const setMsgs = f => { const next = typeof f === 'function' ? f(live ? live.msgs() : readChat()) : f; writeChat(next); if (live) live.setMsgs(next); };
const setLog = f => { const next = typeof f === 'function' ? f(live ? live.log() : readLog()) : f; writeLog(next); if (live) live.setLog(next); };
const newId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
// appli fermée pendant « Je mets tout en place… » : la proposition redevient à accepter
const openChat = () => readChat().map(m => (m.status === 'working' && !working ? { ...m, status: 'pending' } : m));
const writeLog = a => { try { localStorage.setItem(LOG_KEY, JSON.stringify(a.slice(-40))); } catch { /* rien */ } };
// réglages touchés par un changement (pour savoir si un changement plus récent l'a remplacé)
const undoKeys = u => (u ? [...Object.keys(u.coach || {}).map(k => `c:${k}`), ...Object.keys(u.top || {}).map(k => `t:${k}`), ...Object.keys(u.overrides || {}).map(k => `o:${k}`), ...Object.keys(u.methods || {}).map(k => `m:${k}`)] : []);
// actions qui changent la prochaine séance (aperçu avant / après)
const SESSION_TYPES = new Set(['adjust', 'session', 'day_style', 'day_theme', 'method', 'exercise', 'skip', 'extra_session', 'schedule', 'settings', 'main_goal', 'plyo', 'method_style', 'goal', 'feeling', 'add_exercise', 'gesture_program']);

/** Aperçu : ce que les propositions changeraient dans la prochaine séance : { cmp (images), diff (textes) }. null si rien à montrer. */
function previewOf(state, actions, today) {
  if (!actions || !actions.some(a => SESSION_TYPES.has(a.type))) return null;
  try {
    const before = sessionView(nextSessionOf(state, today));
    const after = sessionView(nextSessionOf(applyActions(state, actions, today), today));
    return { cmp: compareSessions(before, after), diff: diffSessions(before, after) };
  } catch (e) { return null; }
}

function Preview({ state, actions, today }) {
  const pv = useMemo(() => previewOf(state, actions, today), [state, actions, today]);
  return pv ? <SessionPreview cmp={pv.cmp} /> : null;
}

const CHIPS = [
  ['Travailler un geste', 'Trouve-moi les meilleurs exercices pour améliorer un geste de mon sport : '],
  ['Règle l’appli pour moi', 'Pose-moi les questions utiles (jours, durée, objectif, sport, matériel, blessures) pour régler l’application à ma place, une question à la fois.'],
  ['Je suis fatigué aujourd’hui', 'Je suis fatigué aujourd’hui, adapte ma séance.'],
  ['Mon plan à long terme', 'Regarde ma progression des dernières semaines et propose-moi un plan pour les 8 prochaines semaines pour atteindre mes objectifs (semaines allégées, profils, exercices qui stagnent).'],
  ['Pourquoi cette séance ?', 'Explique-moi simplement ma prochaine séance : pourquoi ces exercices et ces charges ?'],
  ['Bilan de ma semaine', 'Fais-moi le bilan de mes deux dernières semaines et dis-moi quoi changer.'],
  ['Je n’ai que 40 min', 'Je n’ai que 40 minutes pour ma prochaine séance.'],
];

// un changement remplacé par un changement plus récent sur les mêmes réglages ne peut plus être annulé seul
const undoableIn = (log, id) => {
  const k = log.findIndex(c => c.id === id);
  if (k < 0 || log[k].status !== 'applied' || !log[k].undo) return false;
  const keys = new Set(undoKeys(log[k].undo));
  return !log.slice(k + 1).some(c => c.status === 'applied' && undoKeys(c.undo).some(x => keys.has(x)));
};

/** Historique envoyé au coach : on lui dit aussi ce que la personne a fait de ses propositions. */
const historyForAi = msgs => msgs.filter(m => !m.error).map(m => ({
  role: m.role,
  content: m.content + (m.actions && m.actions.length ? `\n[Propositions : ${m.actions.map(a => a.label).join(' ; ')} → ${m.status === 'applied' ? 'appliquées' : m.status === 'undone' ? 'appliquées puis annulées' : m.status === 'declined' ? 'refusées' : 'sans réponse'}]` : ''),
}));

/** « Parle à ton coach » : discussion en langage courant avec le coach intelligent, qui peut régler l'appli après accord. */
function CoachChatBody({ gameState, setGameState, overview, duo = null, ask = '', onClose }) {
  const status = aiStatus(gameState);
  const [msgs, showMsgs] = useState(openChat);
  const [text, setText] = useState(ask || ''); // 4.61 : question déjà écrite (« Demander un plan au coach »)
  const [{ loading, searching }, showBusy] = useState(busy); // searching : recherche web en cours (le geste)
  const [log, showLogList] = useState(readLog);
  const [view, setView] = useState('talk'); // talk | road | memory
  // l'accueil (le coach en personne) d'abord, sauf si quelque chose attend dans la discussion
  const [home, setHome] = useState(() => !busy.loading && !unseen && !msgs.slice(-8).some(m => m.status === 'pending' || m.status === 'working'));
  const now = useRef(null);
  now.current = { msgs, log };
  useLayoutEffect(() => {
    const me = {
      msgs: () => now.current.msgs, log: () => now.current.log, setBusy: showBusy,
      setMsgs: v => { now.current = { ...now.current, msgs: v }; showMsgs(v); }, setLog: v => { now.current = { ...now.current, log: v }; showLogList(v); },
    };
    live = me;
    unseen = false;
    showBusy(busy);
    return () => { if (live === me) live = null; };
  }, []);
  const endRef = useRef(null);
  const speech = useSpeech(t => setText(prev => (prev ? `${prev} ${t}` : t)));
  useEffect(() => { if (endRef.current && endRef.current.scrollIntoView && msgs.length) endRef.current.scrollIntoView({ block: 'nearest' }); }, [msgs.length, loading, home, view]);
  const inputRef = useRef(null);
  useLayoutEffect(() => { const t = inputRef.current; if (t) { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight + 2, 140)}px`; } }, [text]);
  const canUndo = useCallback(id => undoableIn(log, id), [log]);

  if (status === 'no_service') return null;
  const today = getTodayISODate();
  const memory = getCoachSettings(gameState).memory || [];
  const insights = getCoachSettings(gameState).insights || []; // 5.7 : conclusions de ses relectures de séance

  const card = (children, { hello = '', foot = null, tabs = null } = {}) => (
    <section data-testid="coach-chat" className="talk h-full flex flex-col sm:rounded-2xl" data-swipe="talk">
      <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
        <h3 className="disp text-3xl leading-none text-white">Ton coach</h3>
        <button type="button" onClick={onClose} aria-label="Fermer" className="w-11 h-11 rounded-xl bg-slate-800 text-slate-200 font-black">✕</button>
      </div>
      {tabs}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-2" data-swipe-move>
        {hello ? <CoachHero text={hello} alive={speech.listening || loading} /> : children}
      </div>
      {(foot || hello) && <div className="px-4 pt-2 pb-4 space-y-3">{hello && !foot ? children : foot}</div>}
    </section>
  );

  if (status === 'no_account') {
    return card(
      <div className="space-y-2">

        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('rondoufit-account'))} className="w-full py-3 rounded-xl bg-pink-600 text-white text-sm font-black">Me connecter</button>
      </div>, { hello: 'Connecte-toi à ton compte et on discute.' }
    );
  }
  if (status === 'no_consent') {
    return card(
      <div className="space-y-2">
        <p className="text-xs text-slate-300">Pour te répondre, et pour relire tout seul tes prochaines séances, le coach IA reçoit tes exercices, tes séances récentes, les réglages du coach, ton âge, ta taille, ton poids et tes douleurs signalées. Jamais tes photos, ton e-mail, ton mot de passe ni tes notes de pesée. Tu peux le couper quand tu veux.</p>
        <button type="button" data-testid="ai-consent" onClick={() => setGameState(prev => ({ ...prev, aiConsent: true, coach: { ...getCoachSettings(prev), aiReview: getCoachSettings(prev).aiReview !== false } }))} className="w-full py-3 rounded-xl bg-pink-600 text-white text-sm font-black"><Art name="sparkle" size={18} />Activer le coach intelligent</button>
      </div>, { hello: 'Salut ! Tu me parles, je règle ton entraînement.' }
    );
  }
  if (status === 'offline') return card(<p className="text-sm text-slate-300">Le reste de l’appli marche normalement.</p>, { hello: 'Hors ligne : on se parle dès que tu as internet.' });

  const send = async raw => {
    const t = String(raw || '').trim();
    if (!t || busy.loading) return;
    if (speech.listening) speech.toggle();
    const next = [...msgs, { role: 'user', content: t }];
    setMsgs(next);
    setText('');
    setHome(false);
    setView('talk');
    setBusy({ loading: true, searching: '' });
    try {
      const data = await callAi('coach', { messages: historyForAi(next), context: coachContext(gameState, today, { overview }) + libraryText(next.filter(m => !m.error).slice(-4).map(m => m.content).join(' ')), catalog: catalogText() });
      const all = normalizeActions(data && data.actions, gameState, today);
      const actions = all.filter(a => a.type !== 'research');
      const search = all.find(a => a.type === 'research');
      setMsgs(m => [...m, { id: newId(), role: 'assistant', content: String((data && data.reply) || '').trim() || 'D’accord.', actions, status: actions.length ? 'pending' : undefined }]);
      // 4.74 : le coach cherche tout de suite sur internet, puis propose le programme (rien ne change sans « Appliquer »)
      if (search) {
        setBusy({ loading: true, searching: search.args.gesture });
        const { program, reply } = await researchGesture(gameState, search.args);
        const out = program ? goalPushedOut(gameState, gestureGoal(program, today)) : null;
        const label = program ? `Ajouter ces ${program.items.length} exercices et leur donner la priorité dans tes séances (objectif « ${program.title} »)${out ? `. Remplace ton objectif en plus « ${out.text} »` : ''}` : '';
        setMsgs(m => [...m, { id: newId(), role: 'assistant', content: reply, sources: program ? program.sources : [], ...(program ? { actions: [{ type: 'gesture_program', label, args: { program } }], status: 'pending' } : {}) }]);
      }
    } catch (e) {
      setMsgs(m => [...m, { role: 'assistant', content: e.message || 'Le coach intelligent ne répond pas, réessaie.', error: true }]);
    } finally {
      setBusy({ loading: false, searching: '' });
      if (!live) unseen = true;
    }
  };
  const decide = async (i, ok) => {
    const m = msgs[i];
    if (!m || m.status !== 'pending') return;
    let actions = m.actions;
    const mine = (x, j) => (m.id ? x.id === m.id : j === i);
    const notes = [];
    // exercice nouveau : le coach le décrit, il rejoint le catalogue commun, puis il est ajouté comme un exercice du catalogue
    if (ok && actions.some(a => a.type === 'create_exercise')) {
      setMsgs(list => list.map((x, j) => (mine(x, j) ? { ...x, status: 'working' } : x)));
      const out = [];
      working += 1;
      for (const a of actions) {
        if (a.type !== 'create_exercise') { out.push(a); continue; }
        try {
          const r = await createExerciseWithAi(gameState, `${a.args.name}${a.args.details ? ` (${a.args.details})` : ''}`);
          notes.push(r.created ? `« ${r.entry.name} » ajouté au catalogue de tous les utilisateurs.` : `« ${r.entry.name} » existait déjà dans le catalogue.`);
          if (!(gameState.quests || []).some(q => q.catalogId === r.entry.id)) out.push({ type: 'add_exercise', label: `Ajouter « ${r.entry.name} »`, args: { catalogId: r.entry.id } });
        } catch (e) { notes.push(`« ${a.args.name} » : ${e.message || 'pas pu être créé.'}`); }
      }
      working -= 1;
      actions = out;
    }
    // 4.74 : programme trouvé par la recherche : les exercices nouveaux rejoignent le catalogue maintenant, leur animation est demandée
    if (ok && actions.some(a => a.type === 'gesture_program')) {
      setMsgs(list => list.map((x, j) => (mine(x, j) ? { ...x, status: 'working' } : x)));
      const out = [];
      for (const a of actions) {
        if (a.type !== 'gesture_program') { out.push(a); continue; }
        working += 1;
        try {
          const r = await saveProgram(a.args.program);
          notes.push(...r.notes);
          out.push({ ...a, args: { program: r.program } });
        } catch (e) {
          // rien n'est perdu : la proposition reste là, avec ses exercices nouveaux, à accepter de nouveau
          setMsgs(list => list.map((x, j) => (mine(x, j) ? { ...x, status: 'pending', notes: [`Rien n’a été changé : ${e.message || 'connexion perdue.'} Touche « Appliquer » pour réessayer.`] } : x)));
          return;
        } finally { working -= 1; }
      }
      actions = out;
    }
    // séance à deux (4.51) : l'invitation part maintenant ; le reste s'applique normalement
    if (ok && actions.some(a => a.type === 'duo')) {
      for (const a of actions.filter(x => x.type === 'duo')) {
        const r = duo && duo.available ? await duo.inviteByName(a.args.friend, a.args.date, a.args.theme, a.args.minutes) : { ok: false, message: 'Active les amis (onglet Amis) et connecte-toi pour inviter un ami.' };
        notes.push(r.ok ? `Invitation envoyée à ${a.args.friend} : la séance s’ajoutera chez vous deux dès qu’il aura accepté.` : r.message);
      }
      actions = actions.filter(a => a.type !== 'duo');
    }
    // anciennes valeurs gardées avec le message : « Annuler » les remet
    const undo = ok ? undoSnapshot(gameState, actions) : null;
    // 4.62 : vérification : la demande se voit-elle vraiment dans la séance ? (avant : appliqué sans contrôle, ex. dips 6-6-6-6)
    let check = [];
    let diff = [];
    if (ok) {
      const day = getTodayISODate();
      try { const nextState = applyActions(gameState, actions, day); check = verifyActions(gameState, nextState, actions, day); diff = (previewOf(gameState, actions, day) || { diff: [] }).diff; } catch (e) { check = []; }
      setGameState(prev => applyActions(prev, actions, day));
    }
    const changeId = ok ? `c${Date.now().toString(36)}` : null;
    if (ok) setLog(l => [...l, { id: changeId, at: new Date().toISOString(), labels: actions.map(a => a.label), undo, status: 'applied', check, diff: diff.map(d => d.text) }]);
    setMsgs(list => list.map((x, j) => (mine(x, j) ? { ...x, actions, status: ok ? 'applied' : 'declined', undo, changeId, check, notes } : x)));
  };
  const undoChange = id => {
    const c = log.find(x => x.id === id);
    if (!c || !canUndo(id)) return;
    setGameState(prev => applyUndo(prev, c.undo));
    setLog(l => l.map(x => (x.id === id ? { ...x, status: 'undone' } : x)));
    setMsgs(list => list.map(x => (x.changeId === id ? { ...x, status: 'undone' } : x)));
  };
  const undoAt = i => {
    const m = msgs[i];
    if (!m || m.status !== 'applied' || !m.undo) return;
    if (m.changeId) { undoChange(m.changeId); return; }
    setGameState(prev => applyUndo(prev, m.undo));
    setMsgs(list => list.map((x, j) => (j === i ? { ...x, status: 'undone' } : x)));
  };
  const lastApplied = msgs.reduce((k, m, j) => (m.status === 'applied' && m.undo ? j : k), -1);
  const upcoming = (() => { try { return upcomingSessions(gameState, today, overview, 3); } catch { return []; } })();
  const lessons = liveLessons(getCoachSettings(gameState)); // 5.8 : règles que l'appli applique seule
  const dropRule = id => setGameState(prev => ({ ...prev, coach: dropLesson(getCoachSettings(prev), id) }));
  const dropInsight = id => setGameState(prev => ({ ...prev, coach: { ...getCoachSettings(prev), insights: (getCoachSettings(prev).insights || []).filter(x => x.id !== id) } }));
  const forget = id => setGameState(prev => ({ ...prev, coach: { ...getCoachSettings(prev), memory: (getCoachSettings(prev).memory || []).filter(x => x.id !== id) } }));
  const shown = msgs.slice(-8);
  const offset = msgs.length - shown.length;

  const waiting = msgs.slice(-8).filter(m => m.status === 'pending');
  const greet = home && view === 'talk';
  const thinking = loading && <p className="text-sm c-neon font-bold animate-pulse" role="status"><Art name="sparkle" size={16} />{searching ? 'Ton coach cherche les meilleurs exercices sur internet (1 à 2 min)…' : 'Ton coach réfléchit…'}</p>;
  const tab = (id, label, testid, n = 0) => (
    <button type="button" className="talk-tab" aria-pressed={view === id} data-testid={testid} onClick={() => setView(id)}>{label}{n > 0 ? ` (${n})` : ''}</button>
  );

  const proposal = (m, i) => (
    <div className="space-y-2.5" data-testid="coach-chat-actions">
      <ul className="text-sm font-bold text-slate-100 space-y-1">
        {m.actions.map((a, j) => <li key={j} className="flex gap-1.5"><Art name={m.status === 'applied' ? 'check' : 'pencil'} size={15} /><span className="min-w-0">{cleanText(a.label)}</span></li>)}
      </ul>
      {m.status === 'pending' ? (
        <>
          <Preview state={gameState} actions={m.actions} today={today} />
          {(m.notes || []).map((t, k) => <p key={k} className="text-xs text-amber-200" data-testid="coach-chat-retry">{t}</p>)}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => decide(i, false)} className="px-4 rounded-xl bg-slate-800 text-slate-200 text-sm font-bold">Non merci</button>
            <button type="button" data-key data-testid="coach-chat-apply" onClick={() => decide(i, true)} className="flex-1 py-3 rounded-xl bg-pink-600 text-white disp text-xl">Appliquer</button>
          </div>
        </>
      ) : (
        <div className="space-y-1.5">
          <p className={`text-sm font-bold ${m.status === 'applied' ? 'c-neon' : 'text-slate-400'}`}>{m.status === 'working' ? 'Je mets tout en place…' : m.status === 'applied' ? 'C’est réglé.' : m.status === 'undone' ? 'Annulé : tout est revenu comme avant.' : 'Rien n’a été changé.'}</p>
          {(m.notes || []).map((t, k) => <p key={k} className="text-xs text-slate-200" data-testid="coach-chat-note">{t}</p>)}
          {m.status === 'applied' && (m.check || []).length > 0 && (
            <div className="space-y-0.5" data-testid="coach-chat-check">
              {m.check.map((c, k) => <p key={k} className={`text-xs ${c.ok === false ? 'text-amber-200 font-bold' : c.ok ? 'text-slate-200' : 'text-slate-400'}`} data-testid={c.ok === false ? 'coach-chat-check-bad' : 'coach-chat-check-ok'}>{c.ok === false ? '⚠ ' : c.ok ? '✓ ' : ''}{c.text}</p>)}
              {m.check.some(c => c.ok === false) && <p className="text-xs text-amber-200">Ce n’est pas appliqué comme demandé : dis-le au coach, ou règle-le au crayon de l’exercice.</p>}
            </div>
          )}
          {i === lastApplied && (!m.changeId || canUndo(m.changeId)) && (
            <>
              {upcoming.length > 0 && <p className="text-xs text-slate-300" data-testid="coach-chat-upcoming">Prochaines séances : {upcoming.map(d => formatDayFr(d)).join(', ')}</p>}
              <button type="button" data-testid="coach-chat-undo" onClick={() => undoAt(i)} className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-100 text-sm font-black"><Art name="undo" size={14} />Annuler ce changement</button>
            </>
          )}
        </div>
      )}
    </div>
  );

  const talk = (
    <div className="space-y-3 pb-2" data-testid="coach-chat-log">
      {shown.map((m, k) => {
        const i = offset + k;
        if (m.role === 'user') return <div key={i} className="flex justify-end"><p className="talk-me max-w-[85%] px-3.5 py-2.5 text-sm whitespace-pre-wrap">{cleanText(m.content)}</p></div>;
        return (
          <div key={i} className="space-y-3" data-testid="coach-chat-reply">
            <div className={`talk-him w-fit max-w-[92%] px-3.5 py-2.5 text-sm whitespace-pre-wrap ${m.error ? '!border-amber-500/50 !text-amber-200' : ''}`}>
              {cleanText(m.content)}
              {(m.sources || []).length > 0 && (
                <details className="mt-2 text-xs" data-testid="coach-chat-sources">
                  <summary className="font-bold text-sky-300 cursor-pointer">Pages consultées ({m.sources.length})</summary>
                  <ul className="mt-1 space-y-1.5">
                    {m.sources.map((s, j) => <li key={j}><a href={s.url} target="_blank" rel="noreferrer" className="text-sky-300 underline">{s.title}</a> : {s.finding}</li>)}
                  </ul>
                  <p className="mt-1 text-slate-500">Résumées par le coach IA : ouvre la page pour vérifier.</p>
                </details>
              )}
            </div>
            {m.actions && m.actions.length > 0 && proposal(m, i)}
          </div>
        );
      })}
      {thinking}
      <div ref={endRef} />
    </div>
  );

  const memoryPage = (
    <div className="space-y-4">
      <ul className="text-sm space-y-2" data-testid="coach-memory">
        {memory.length === 0 && <li className="text-slate-400">Rien pour l’instant : parle-lui de tes contraintes (blessure, matériel, horaires), il s’en souviendra.</li>}
        {memory.map(m => (
          <li key={m.id} className="flex items-start justify-between gap-2 text-slate-100 rounded-xl border border-slate-700 bg-slate-900 pl-3 py-2">
            <span>{cleanText(m.text)}</span>
            <button type="button" onClick={() => forget(m.id)} aria-label="Oublier" className="text-slate-400 font-bold px-3">✕</button>
          </li>
        ))}
      </ul>
      {lessons.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-black text-white">Ce que l’appli applique toute seule</p>
          <ul className="text-sm space-y-2" data-testid="coach-lessons">
            {lessons.map(l => (
              <li key={l.id} className="flex items-start justify-between gap-2 text-slate-100 rounded-xl border border-slate-700 bg-slate-900 pl-3 py-2">
                <span>{lessonText(l, gameState.quests)}{l.why && <span className="block text-xs text-slate-400">{cleanText(l.why)}</span>}</span>
                <button type="button" onClick={() => dropRule(l.id)} aria-label="Oublier" className="text-slate-400 font-bold px-3">✕</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {insights.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-black text-white">Ses conclusions sur ton entraînement</p>
          <ul className="text-sm space-y-2" data-testid="coach-insights">
            {insights.map(m => (
              <li key={m.id} className="flex items-start justify-between gap-2 text-slate-100 rounded-xl border border-slate-700 bg-slate-900 pl-3 py-2">
                <span>{cleanText(m.text)}</span>
                <button type="button" onClick={() => dropInsight(m.id)} aria-label="Oublier" className="text-slate-400 font-bold px-3">✕</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2 text-xs">
        {msgs.length > 0 && <button type="button" onClick={() => setMsgs([])} className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold">Effacer la discussion</button>}
        <button type="button" onClick={() => { if (window.confirm('Couper le coach intelligent ? Plus rien ne lui sera envoyé.')) setGameState(prev => ({ ...prev, aiConsent: false })); }} className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold">Couper le coach intelligent</button>
      </div>
    </div>
  );

  const foot = (
    <>
      {!loading && view === 'talk' && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4">
          {greet && msgs.length > 0 && <button type="button" onClick={() => setHome(false)} data-testid="coach-chat-resume" className="shrink-0 px-3.5 py-2 rounded-full bg-slate-900 border-2 border-pink-400 text-sm font-bold text-white whitespace-nowrap">Notre discussion</button>}
          {CHIPS.map(([label, prompt]) => (
            <button key={label} type="button" onClick={() => (prompt.endsWith(': ') ? setText(prompt) : send(prompt))} className="shrink-0 px-3.5 py-2 rounded-full bg-slate-900 border border-slate-700 text-sm font-bold text-slate-200 whitespace-nowrap">{label}</button>
          ))}
        </div>
      )}
      <div className="flex items-end gap-2.5">
        <textarea
          ref={inputRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }}
          rows={1}
          placeholder={speech.listening ? 'Je t’écoute…' : 'Écris à ton coach'}
          aria-label="Message à ton coach"
          data-testid="coach-chat-input"
          className="flex-1 min-w-0 min-h-[3.25rem] resize-none bg-slate-900 border border-slate-700 rounded-3xl px-4 py-3.5 text-base leading-snug text-white focus:outline-none focus:border-pink-400"
        />
        {(text.trim() || !speech.supported) && <button type="button" onClick={() => send(text)} disabled={!text.trim() || loading} data-testid="coach-chat-send" className="talk-send disabled:opacity-40">Envoyer</button>}
        {speech.supported && <button type="button" onClick={speech.toggle} data-testid="coach-chat-mic" aria-pressed={speech.listening} aria-label={speech.listening ? 'Arrêter le micro' : 'Parler'} className="talk-mic">{speech.listening ? <span className="w-5 h-5 rounded bg-current" /> : <Art name="mic" size={30} bare />}</button>}
      </div>
      {speech.error && <p className="text-xs text-amber-300" role="alert" data-testid="mic-error">{speech.error}</p>}
    </>
  );

  return card(view === 'road' ? <DecisionRoad log={log} waiting={waiting} canUndo={canUndo} onUndo={undoChange} onOpen={() => { setHome(false); setView('talk'); }} /> : view === 'memory' ? memoryPage : talk, {
    hello: greet ? helloText(gameState, today) : '',
    foot,
    tabs: <div className="flex gap-1.5 px-4 pb-2" data-swipe-tabs="talk">{tab('talk', 'Discuter', 'coach-talk-open')}{tab('road', 'Changements', 'coach-changes-open', log.length)}{tab('memory', 'Mémoire', 'coach-memory-open', memory.length)}</div>,
  });
}

// « Parle à ton coach » : un simple bouton ; la discussion s'ouvre dans une fenêtre (gardée sur l'appareil entre deux ouvertures).
export function CoachChat(props) {
  const [open, setOpen] = useState(false);
  if (aiStatus(props.gameState) === 'no_service') return null;
  return (
    <>
      {props.compact ? (
        <button type="button" onClick={() => setOpen(true)} data-testid="coach-chat-open" aria-label="Parle à ton coach"
          className="tap-free flex-1 min-w-0 py-2.5 px-3 rounded-xl border border-pink-400/50 bg-slate-900 text-xs font-black text-white truncate">
          <Art name="coach" size={16} />{props.label || 'Discuter'}
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} data-testid="coach-chat-open"
          className={`w-full flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-4 text-left ${props.slim ? 'py-1.5' : 'py-3'}`}>
          <span className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center shrink-0"><Art name="coach" size={26} bare /></span>
          <span className="flex-1 font-black text-white">Parle à ton coach</span>
          <span className="text-pink-300 font-black" aria-hidden="true">›</span>
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[60] bg-slate-950 sm:bg-slate-950/85 flex justify-center sm:py-6" onClick={() => setOpen(false)}>
          <div className="w-full max-w-xl h-full" onClick={e => e.stopPropagation()} role="dialog" aria-label="Parle à ton coach">
            <CoachChatBody {...props} onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
