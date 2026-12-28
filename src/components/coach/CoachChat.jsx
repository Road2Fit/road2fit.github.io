import { useEffect, useRef, useState, useLayoutEffect } from 'react';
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
import { diffSessions, nextSessionOf, sessionView, verifyActions } from '../../coach/sessionDiff';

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

/** Aperçu : ce que les propositions changeraient dans la prochaine séance (texte par ligne). null si rien à montrer. */
function previewOf(state, actions, today) {
  if (!actions || !actions.some(a => SESSION_TYPES.has(a.type))) return null;
  try {
    const before = sessionView(nextSessionOf(state, today));
    const after = sessionView(nextSessionOf(applyActions(state, actions, today), today));
    return diffSessions(before, after);
  } catch (e) { return null; }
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

/** Historique envoyé au coach : on lui dit aussi ce que la personne a fait de ses propositions. */
const historyForAi = msgs => msgs.filter(m => !m.error).map(m => ({
  role: m.role,
  content: m.content + (m.actions && m.actions.length ? `\n[Propositions : ${m.actions.map(a => a.label).join(' ; ')} → ${m.status === 'applied' ? 'appliquées' : m.status === 'undone' ? 'appliquées puis annulées' : m.status === 'declined' ? 'refusées' : 'sans réponse'}]` : ''),
}));

/** « Parle à ton coach » : discussion en langage courant avec le coach intelligent, qui peut régler l'appli après accord. */
function CoachChatBody({ gameState, setGameState, overview, duo = null, ask = '' }) {
  const status = aiStatus(gameState);
  const [msgs, showMsgs] = useState(openChat);
  const [text, setText] = useState(ask || ''); // 4.61 : question déjà écrite (« Demander un plan au coach »)
  const [{ loading, searching }, showBusy] = useState(busy); // searching : recherche web en cours (le geste)
  const [showMem, setShowMem] = useState(false);
  const [log, showLogList] = useState(readLog);
  const [showLog, setShowLog] = useState(false);
  const now = useRef(null);
  now.current = { msgs, log };
  useLayoutEffect(() => {
    const me = {
      msgs: () => now.current.msgs, log: () => now.current.log, setBusy: showBusy,
      setMsgs: v => { now.current = { ...now.current, msgs: v }; showMsgs(v); }, setLog: v => { now.current = { ...now.current, log: v }; showLogList(v); },
    };
    live = me;
    showBusy(busy);
    return () => { if (live === me) live = null; };
  }, []);
  const endRef = useRef(null);
  const speech = useSpeech(t => setText(prev => (prev ? `${prev} ${t}` : t)));
  useEffect(() => { if (endRef.current && endRef.current.scrollIntoView && msgs.length) endRef.current.scrollIntoView({ block: 'nearest' }); }, [msgs.length, loading]);

  if (status === 'no_service') return null;
  const today = getTodayISODate();
  const memory = getCoachSettings(gameState).memory || [];

  const card = children => (
    <section data-testid="coach-chat" className="rounded-2xl border border-pink-400/50 bg-gradient-to-br from-pink-500/15 to-violet-500/15 p-4 space-y-3">
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center shrink-0"><Art name="coach" size={28} bare /></span>
        <div className="min-w-0 flex-1">
          <h3 className="font-black text-white">Parle à ton coach</h3>
        </div>
      </div>
      {children}
    </section>
  );

  if (status === 'no_account') {
    return card(
      <div className="space-y-2">
        <p className="text-xs text-slate-300">Le coach intelligent fonctionne avec ton compte (sauvegarde en ligne).</p>
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('rondoufit-account'))} className="w-full py-3 rounded-xl bg-pink-600 text-white text-sm font-black">Me connecter</button>
      </div>
    );
  }
  if (status === 'no_consent') {
    return card(
      <div className="space-y-2">
        <p className="text-xs text-slate-300">Pour te répondre, le coach IA reçoit tes exercices, tes séances récentes et les réglages du coach. Jamais tes photos, ton e-mail, ton mot de passe ni tes notes de pesée. Tu peux le couper quand tu veux.</p>
        <button type="button" data-testid="ai-consent" onClick={() => setGameState(prev => ({ ...prev, aiConsent: true }))} className="w-full py-3 rounded-xl bg-pink-600 text-white text-sm font-black"><Art name="sparkle" size={18} />Activer le coach intelligent</button>
      </div>
    );
  }
  if (status === 'offline') return card(<p className="text-xs text-amber-200">Hors ligne : le coach intelligent revient dès que tu as internet. Le reste de l’appli marche normalement.</p>);

  const send = async raw => {
    const t = String(raw || '').trim();
    if (!t || busy.loading) return;
    if (speech.listening) speech.toggle();
    const next = [...msgs, { role: 'user', content: t }];
    setMsgs(next);
    setText('');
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
        const r = duo && duo.available ? await duo.inviteByName(a.args.friend, a.args.date, a.args.theme) : { ok: false, message: 'Active les amis (onglet Amis) et connecte-toi pour inviter un ami.' };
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
      try { const nextState = applyActions(gameState, actions, day); check = verifyActions(gameState, nextState, actions, day); diff = previewOf(gameState, actions, day) || []; } catch (e) { check = []; }
      setGameState(prev => applyActions(prev, actions, day));
    }
    const changeId = ok ? `c${Date.now().toString(36)}` : null;
    if (ok) setLog(l => [...l, { id: changeId, at: new Date().toISOString(), labels: actions.map(a => a.label), undo, status: 'applied', check, diff: diff.map(d => d.text) }]);
    setMsgs(list => list.map((x, j) => (mine(x, j) ? { ...x, actions, status: ok ? 'applied' : 'declined', undo, changeId, check, notes } : x)));
  };
  // un changement remplacé par un changement plus récent sur les mêmes réglages ne peut plus être annulé seul
  const canUndo = id => {
    const k = log.findIndex(c => c.id === id);
    if (k < 0 || log[k].status !== 'applied' || !log[k].undo) return false;
    const keys = new Set(undoKeys(log[k].undo));
    return !log.slice(k + 1).some(c => c.status === 'applied' && undoKeys(c.undo).some(x => keys.has(x)));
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
  const forget = id => setGameState(prev => ({ ...prev, coach: { ...getCoachSettings(prev), memory: (getCoachSettings(prev).memory || []).filter(x => x.id !== id) } }));
  const shown = msgs.slice(-8);
  const offset = msgs.length - shown.length;

  return card(
    <div className="space-y-3">
      {shown.length > 0 && (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1" data-testid="coach-chat-log">
          {shown.map((m, k) => {
            const i = offset + k;
            return (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-pink-600 text-white' : m.error ? 'bg-slate-900 border border-amber-500/40 text-amber-200' : 'bg-slate-900 border border-slate-700 text-slate-100'}`} data-testid={m.role === 'assistant' ? 'coach-chat-reply' : undefined}>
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
                  {m.actions && m.actions.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-700 space-y-1.5" data-testid="coach-chat-actions">
                      <p className="text-xs font-black text-slate-300 uppercase tracking-wide">Je te propose :</p>
                      <ul className="text-xs space-y-1">
                        {m.actions.map((a, j) => <li key={j} className="flex gap-1.5"><Art name={m.status === 'applied' ? 'check' : 'pencil'} size={14} />{cleanText(a.label)}</li>)}
                      </ul>
                      {m.status === 'pending' && (() => {
                        const pv = previewOf(gameState, m.actions, today);
                        if (!pv) return null;
                        return (
                          <div className="rounded-lg bg-slate-950 border border-slate-700 p-2 space-y-0.5" data-testid="coach-chat-preview">
                            <p className="text-[11px] font-black text-sky-200">Dans ta prochaine séance :</p>
                            {pv.length ? pv.map((d, k) => <p key={k} className="text-xs text-slate-200">{d.text}</p>) : <p className="text-xs text-amber-200" data-testid="coach-chat-preview-none">Rien ne change dans ta prochaine séance.</p>}
                          </div>
                        );
                      })()}
                      {m.status === 'pending' && (m.notes || []).map((t, k) => <p key={k} className="text-xs text-amber-200" data-testid="coach-chat-retry">{t}</p>)}
                      {m.status === 'pending' ? (
                        <div className="flex gap-2 pt-1">
                          <button type="button" data-testid="coach-chat-apply" onClick={() => decide(i, true)} className="flex-1 py-2 rounded-xl bg-pink-600 text-white text-xs font-black">Appliquer</button>
                          <button type="button" onClick={() => decide(i, false)} className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Non merci</button>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <p className={`text-xs font-bold ${m.status === 'applied' ? 'text-emerald-300' : 'text-slate-500'}`}>{m.status === 'working' ? 'Je mets tout en place…' : m.status === 'applied' ? 'C’est réglé.' : m.status === 'undone' ? 'Annulé : tout est revenu comme avant.' : 'Rien n’a été changé.'}</p>
                          {(m.notes || []).map((t, k) => <p key={k} className="text-xs text-sky-200" data-testid="coach-chat-note">{t}</p>)}
                          {m.status === 'applied' && (m.check || []).length > 0 && (
                            <div className="space-y-0.5" data-testid="coach-chat-check">
                              {m.check.map((c, k) => <p key={k} className={`text-xs ${c.ok === false ? 'text-amber-200 font-bold' : c.ok ? 'text-emerald-200' : 'text-slate-400'}`} data-testid={c.ok === false ? 'coach-chat-check-bad' : 'coach-chat-check-ok'}>{c.ok === false ? '⚠ ' : c.ok ? '✓ ' : ''}{c.text}</p>)}
                              {m.check.some(c => c.ok === false) && <p className="text-xs text-amber-200">Ce n’est pas appliqué comme demandé : dis-le au coach, ou règle-le au crayon de l’exercice.</p>}
                            </div>
                          )}
                          {i === lastApplied && (!m.changeId || canUndo(m.changeId)) && (
                            <>
                              {upcoming.length > 0 && <p className="text-xs text-slate-300" data-testid="coach-chat-upcoming">Prochaines séances : {upcoming.map(d => formatDayFr(d)).join(', ')}</p>}
                              <button type="button" data-testid="coach-chat-undo" onClick={() => undoAt(i)} className="w-full py-2 rounded-xl bg-slate-800 text-slate-100 text-xs font-black"><Art name="undo" size={14} />Annuler ce changement</button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {loading && <p className="text-xs text-sky-300 font-bold animate-pulse"><Art name="sparkle" size={16} />{searching ? 'Ton coach cherche les meilleurs exercices sur internet (1 à 2 min)…' : 'Ton coach réfléchit…'}</p>}
          <div ref={endRef} />
        </div>
      )}
      {!loading && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          {CHIPS.map(([label, prompt]) => (
            <button key={label} type="button" onClick={() => (prompt.endsWith(': ') ? setText(prompt) : send(prompt))} className="shrink-0 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 whitespace-nowrap">{label}</button>
          ))}
        </div>
      )}
      {loading && !shown.length && <p className="text-xs text-sky-300 font-bold animate-pulse"><Art name="sparkle" size={16} />{searching ? 'Ton coach cherche les meilleurs exercices sur internet (1 à 2 min)…' : 'Ton coach réfléchit…'}</p>}
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }}
        rows={2}
        placeholder="Ex. : je peux venir lundi et jeudi, 45 min ; mon épaule droite tire un peu"
        aria-label="Message à ton coach"
        data-testid="coach-chat-input"
        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-pink-400"
      />
      <div className="flex gap-2">
        {speech.supported && (
          <button type="button" onClick={speech.toggle} data-testid="coach-chat-mic" className={`px-4 h-11 rounded-xl flex items-center justify-center gap-1.5 shrink-0 text-sm font-bold text-white ${speech.listening ? 'bg-rose-600 animate-pulse' : 'bg-slate-800'}`}><Art name="mic" size={20} bare />{speech.listening ? 'Stop' : 'Parler'}</button>
        )}
        <button type="button" onClick={() => send(text)} disabled={!text.trim() || loading} data-testid="coach-chat-send" className="flex-1 h-11 rounded-xl bg-pink-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-black">Envoyer</button>
      </div>
      {speech.error && <p className="text-xs text-amber-300" role="alert" data-testid="mic-error">{speech.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex gap-3">
          <button type="button" onClick={() => setShowMem(v => !v)} className="text-slate-400 font-bold underline-offset-2 hover:underline">Ce que je retiens de toi ({memory.length})</button>
          {log.length > 0 && <button type="button" onClick={() => setShowLog(v => !v)} data-testid="coach-changes-open" className="text-slate-400 font-bold underline-offset-2 hover:underline">Changements faits ({log.length})</button>}
        </div>
        <div className="flex gap-3">
          {msgs.length > 0 && <button type="button" onClick={() => setMsgs([])} className="text-slate-500 hover:text-slate-300">Effacer la discussion</button>}
          <button type="button" onClick={() => { if (window.confirm('Couper le coach intelligent ? Plus rien ne lui sera envoyé.')) setGameState(prev => ({ ...prev, aiConsent: false })); }} className="text-slate-500 hover:text-slate-300">Couper</button>
        </div>
      </div>
      {showLog && (
        <ul className="text-xs space-y-2 bg-slate-950 border border-slate-800 rounded-xl p-3 max-h-72 overflow-y-auto" data-testid="coach-changes">
          {log.slice().reverse().map(c => (
            <li key={c.id} className="space-y-1" data-testid="coach-change">
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400">{new Date(c.at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} {new Date(c.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                {c.status === 'undone' ? <span className="text-slate-500 font-bold">Annulé</span>
                  : canUndo(c.id) ? <button type="button" onClick={() => undoChange(c.id)} data-testid="coach-change-undo" className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-100 font-bold">Annuler</button>
                    : <span className="text-slate-500">remplacé depuis</span>}
              </div>
              {c.labels.map((l, k) => <p key={k} className={c.status === 'undone' ? 'text-slate-500 line-through' : 'text-slate-200'}>{cleanText(l)}</p>)}
              {(c.check || []).filter(x => x.ok === false).map((x, k) => <p key={k} className="text-amber-200">⚠ {x.text}</p>)}
            </li>
          ))}
        </ul>
      )}
      {showMem && (
        <ul className="text-xs space-y-1 bg-slate-950 border border-slate-800 rounded-xl p-3" data-testid="coach-memory">
          {memory.length === 0 && <li className="text-slate-500">Rien pour l’instant : parle-lui de tes contraintes (blessure, matériel, horaires), il s’en souviendra.</li>}
          {memory.map(m => (
            <li key={m.id} className="flex items-start justify-between gap-2 text-slate-200">
              <span>{cleanText(m.text)}</span>
              <button type="button" onClick={() => forget(m.id)} aria-label="Oublier" className="text-slate-500 hover:text-rose-300 font-bold tap-free px-1">✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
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
          className={`w-full flex items-center gap-3 rounded-2xl border border-pink-400/50 bg-slate-900 px-4 text-left ${props.slim ? 'py-1.5' : 'py-3'}`}>
          <span className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0"><Art name="coach" size={26} bare /></span>
          <span className="flex-1 font-black text-white">Parle à ton coach</span>
          <span className="text-slate-400 font-black">›</span>
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-sm flex items-start justify-center px-3 pt-14 pb-4 overflow-y-auto" onClick={() => setOpen(false)}>
          <div className="relative w-full max-w-xl" onClick={e => e.stopPropagation()} role="dialog" aria-label="Parle à ton coach">
            <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="absolute -top-11 right-0 w-9 h-9 rounded-lg bg-slate-800 text-slate-300 font-black">✕</button>
            <CoachChatBody {...props} />
          </div>
        </div>
      )}
    </>
  );
}
