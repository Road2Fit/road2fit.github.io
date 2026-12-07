import { useState } from 'react';
import { Art } from './Art';
import { useSpeech } from '../ai/useSpeech';
import { cleanText } from '../edition';
import { coachFmt } from '../coach/labels';
import { liveLabel } from '../coach/liveSession';

// 4.63 (amélioration n° 1 validée par Gabin) : le coach PENDANT la séance guidée. On lui parle (micro ou texte) ou on touche
// une puce ; il propose des changements sur la séance en cours ; rien ne change sans « Appliquer » ; « Annuler » remet la
// séance comme avant. Composant à part (jamais déclaré dans GuidedSession, qui se redessine toutes les 250 ms).
const loadsOf = d => (Array.isArray(d.loads) && d.loads.length === d.reps.length ? d.loads : d.reps.map(() => Number(d.load) || 0));
const assistsOf = d => (Array.isArray(d.assists) && d.assists.length === d.reps.length ? d.assists : d.reps.map(() => Number(d.assist) || 0));

/** Proposition immédiate (sans IA) : charge ± 5 % (ou aide ± 2,5 kg) sur les séries restantes de l'exercice en cours. */
export function quickLoad(g, it, dir) {
  if (!g || !it) return null;
  const d = g.data[it.questId];
  if (!d) return null;
  const k = d.reps.findIndex((_, i) => !d.done[i]);
  if (k < 0) return null;
  if (it.kind === 'load') {
    const cur = Number(loadsOf(d)[k]) || Number(it.load) || 0;
    if (!cur) return null;
    const step = cur < 10 ? 1 : 2.5;
    const load = Math.max(0, Math.round((cur * (1 + dir * 0.05)) / step) * step || cur + dir * step);
    const v = load === cur ? cur + dir * step : load;
    const args = { questId: it.questId, load: Math.max(0, v) };
    return { type: 'live_load', label: liveLabel('live_load', args, g), args };
  }
  if (it.kind === 'assisted') {
    const cur = Number(assistsOf(d)[k]) || 0;
    const args = { questId: it.questId, assist: cur - dir * 2.5 };
    return { type: 'live_load', label: liveLabel('live_load', args, g), args };
  }
  return null;
}

export function LiveCoach({ g, setG, it, liveCoach, onClose, onSwapOpen }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [hist, setHist] = useState([]); // échanges de cette ouverture : { role, content, actions?, status?, before? }
  const speech = useSpeech(t => setText(prev => (prev ? `${prev} ${t}` : t)));

  const ask = async raw => {
    const t = String(raw || '').trim();
    if (!t || busy || !liveCoach || !liveCoach.ask) return;
    if (speech.listening) speech.toggle();
    setText('');
    setHist(h => [...h, { role: 'user', content: t }]);
    setBusy(true);
    try {
      const r = await liveCoach.ask(t, hist.filter(m => !m.error).map(m => ({ role: m.role, content: m.content })));
      setHist(h => [...h, { role: 'assistant', content: r.reply, actions: r.actions, status: r.actions.length ? 'pending' : undefined }]);
    } catch (e) {
      setHist(h => [...h, { role: 'assistant', content: e.message || 'Le coach ne répond pas, réessaie.', error: true }]);
    } finally { setBusy(false); }
  };
  const propose = (reply, actions) => setHist(h => [...h, { role: 'assistant', content: reply, actions, status: 'pending' }]);
  const decide = (i, ok) => {
    const m = hist[i];
    if (!m || m.status !== 'pending') return;
    if (ok) liveCoach.apply(m.actions);
    setHist(h => h.map((x, j) => (j === i ? { ...x, status: ok ? 'applied' : 'declined', before: ok ? g : null } : x)));
  };
  const undo = i => {
    const m = hist[i];
    if (!m || m.status !== 'applied' || !m.before) return;
    setG(m.before); // la séance revient comme avant (les réglages hors séance restent : ils ont leur propre « Annuler »)
    setHist(h => h.map((x, j) => (j === i ? { ...x, status: 'undone' } : x)));
  };
  const d = it ? g.data[it.questId] : null;
  const heavy = it ? quickLoad(g, it, -1) : null;
  const light = it ? quickLoad(g, it, 1) : null;
  const chip = 'shrink-0 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold text-slate-100 whitespace-nowrap disabled:opacity-40';
  const lastApplied = hist.reduce((k, m, j) => (m.status === 'applied' ? j : k), -1);

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/90 backdrop-blur-sm overflow-y-auto" onClick={onClose}>
      <div className="min-h-full flex items-end sm:items-center justify-center px-3 pt-14 pb-3">
        <div className="relative w-full max-w-md bg-slate-900 border border-pink-400/50 rounded-2xl p-4 space-y-3" onClick={e => e.stopPropagation()} role="dialog" aria-label="Ton coach pendant la séance" data-testid="live-coach">
          <button type="button" onClick={onClose} aria-label="Fermer" className="absolute -top-11 right-0 w-9 h-9 rounded-lg bg-slate-800 text-slate-300 font-black">✕</button>
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0"><Art name="coach" size={26} bare /></span>
            <div className="min-w-0">
              <h3 className="font-black text-white">Ton coach, pendant la séance</h3>
              {it && <p className="text-xs text-slate-400 truncate">En cours : {it.name}{d && d.reps.some((_, k) => !d.done[k]) ? '' : ' (terminé)'}</p>}
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            <button type="button" disabled={!heavy} onClick={() => propose('Je baisse un peu pour les séries qui restent.', [heavy])} className={chip} data-testid="live-heavy">Trop lourd</button>
            <button type="button" disabled={!light} onClick={() => propose('Je monte un peu pour les séries qui restent.', [light])} className={chip} data-testid="live-light">Trop facile</button>
            {onSwapOpen && <button type="button" onClick={() => { onClose(); onSwapOpen(); }} className={chip} data-testid="live-swap">Machine prise</button>}
            {liveCoach.ask && <button type="button" onClick={() => setText('J’ai mal à ')} className={chip} data-testid="live-pain">J’ai mal…</button>}
            {liveCoach.ask && <button type="button" onClick={() => ask('Il me reste 20 minutes pour finir la séance : garde l’essentiel.')} className={chip} data-testid="live-time">Plus que 20 min</button>}
          </div>

          {hist.length > 0 && (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1" data-testid="live-log">
              {hist.map((m, i) => (
                <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                  <div className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-pink-600 text-white' : m.error ? 'bg-slate-950 border border-amber-500/40 text-amber-200' : 'bg-slate-950 border border-slate-700 text-slate-100'}`} data-testid={m.role === 'assistant' ? 'live-reply' : undefined}>
                    {cleanText(m.content)}
                    {m.actions && m.actions.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-700 space-y-1.5">
                        <ul className="text-xs space-y-1" data-testid="live-actions">{m.actions.map((a, j) => <li key={j}>• {cleanText(a.label)}</li>)}</ul>
                        {m.status === 'pending' ? (
                          <div className="flex gap-2">
                            <button type="button" onClick={() => decide(i, true)} className="flex-1 py-2 rounded-xl bg-pink-600 text-white text-xs font-black" data-testid="live-apply">Appliquer</button>
                            <button type="button" onClick={() => decide(i, false)} className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Non merci</button>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <p className={`text-xs font-bold ${m.status === 'applied' ? 'text-emerald-300' : 'text-slate-500'}`} data-testid="live-status">{m.status === 'applied' ? 'C’est fait dans ta séance.' : m.status === 'undone' ? 'Annulé : la séance est revenue comme avant.' : 'Rien n’a été changé.'}</p>
                            {i === lastApplied && <button type="button" onClick={() => undo(i)} className="w-full py-1.5 rounded-xl bg-slate-800 text-slate-100 text-xs font-bold" data-testid="live-undo">Annuler</button>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {busy && <p className="text-xs text-sky-300 font-bold animate-pulse"><Art name="sparkle" size={16} />Ton coach réfléchit…</p>}
            </div>
          )}

          {liveCoach.ask ? (
            <>
              <textarea value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(text); } }}
                rows={2} placeholder="Ex. : trop lourd au développé, ou : ajoute du gainage à la fin" aria-label="Message à ton coach" data-testid="live-input"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-pink-400" />
              <div className="flex gap-2">
                {speech.supported && <button type="button" onClick={speech.toggle} data-testid="live-mic" className={`px-4 h-11 rounded-xl flex items-center gap-1.5 shrink-0 text-sm font-bold text-white ${speech.listening ? 'bg-rose-600 animate-pulse' : 'bg-slate-800'}`}><Art name="mic" size={20} bare />{speech.listening ? 'Stop' : 'Parler'}</button>}
                <button type="button" onClick={() => ask(text)} disabled={!text.trim() || busy} data-testid="live-send" className="flex-1 h-11 rounded-xl bg-pink-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-black">Envoyer</button>
              </div>
              {speech.error && <p className="text-xs text-amber-300" role="alert">{speech.error}</p>}
            </>
          ) : (
            <p className="text-xs text-slate-400">Pour lui parler, active le coach IA (Coach → Parle à ton coach) avec un compte connecté. Les boutons au-dessus marchent sans.</p>
          )}
        </div>
      </div>
    </div>
  );
}
