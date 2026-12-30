import { useState } from 'react';
import { createPortal } from 'react-dom';
import { DUO_MINUTES, DUO_THEMES, cleanDuoPlan, cleanMinutes, duoDiff, duoPlanFrom, duoThemeLabel, sameDuo } from '../coach/duo';
import { addDaysISO, formatDayFr, getTodayISODate } from '../lib/dates';
import { cleanText } from '../edition';

// Séance à deux (4.51) : invitations reçues (Accepter / Refuser), envoyées et acceptées (Annuler).
// Affiché en haut du Coach (page Séance) et de l'onglet Amis.
const nameOf = r => cleanText(r.other_name || '') || 'Ton ami';

export function DuoCards({ duo, compact = false }) {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  if (!duo || !duo.available) return null;
  const changes = duo.changes || [];
  const rows = [...duo.incoming, ...(compact ? [] : duo.outgoing), ...(compact ? [] : duo.accepted)];
  if (!rows.length && !changes.length && !msg) return null;
  const act = async (fn, row, ok) => {
    setBusy(row.id); setMsg(null);
    const r = await fn(row);
    setBusy('');
    setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.message });
  };
  return (
    <div className="space-y-2" data-testid="duo-cards">
      {changes.map(r => {
        const pains = duo.pains ? duo.pains(r) : [];
        const readable = !!cleanDuoPlan(r.change); // exercices trop récents pour cette version de l'appli
        return (
          <section key={`c${r.id}`} data-testid="duo-change-in" className="notice notice-col" data-tone="todo">
            <p className="text-sm font-black text-white leading-tight">{nameOf(r)} propose de modifier votre séance, {formatDayFr(r.date)}</p>
            {readable ? <DuoDiff from={r.plan} to={r.change} /> : <p className="text-[11px] text-amber-300">Mets l’appli à jour pour voir cette version.</p>}
            {pains.length > 0 && <p className="text-[11px] text-amber-300" data-testid="duo-change-pain">À ménager pour toi : {pains.join(', ')}.</p>}
            <div className="flex gap-2">
              <button type="button" disabled={!!busy || !readable} onClick={() => act(duo.acceptChange, r, 'Accepté : vous avez de nouveau la même séance.')} data-testid="duo-change-yes" className="notice-btn flex-1 disabled:opacity-40">{busy === r.id ? '…' : 'Accepter'}</button>
              <button type="button" disabled={!!busy} onClick={() => act(duo.refuseChange, r, 'Refusé : la séance commune reste comme avant.')} data-testid="duo-change-no" className="notice-btn notice-no flex-1 disabled:opacity-40">Refuser</button>
            </div>
          </section>
        );
      })}
      {rows.map(r => {
        const who = nameOf(r);
        const when = formatDayFr(r.date);
        const head = r.status === 'accepted' ? `Séance à deux avec ${who}, ${when}` : r.mine ? `Invitation envoyée à ${who} pour ${when}` : `${who} t’invite à une séance à deux, ${when}`;
        return (
          <section key={r.id} data-testid={`duo-${r.status === 'accepted' ? 'accepted' : r.mine ? 'out' : 'in'}`} className="notice notice-col">
            <p className="text-sm font-black text-white leading-tight">{head}</p>
            <p className="text-[11px] text-slate-300">{duoThemeLabel(r.theme)}{r.status === 'accepted' ? ` · ${(r.plan && r.plan.ex ? r.plan.ex.length : 0)} exercices en commun${cleanMinutes(r.plan && r.plan.min) ? `, environ ${cleanMinutes(r.plan.min)} min` : ''}` : r.mine ? ' · en attente de sa réponse' : `${cleanMinutes(r.part && r.part.min) ? ` · ${cleanMinutes(r.part.min)} min` : ''} · mêmes exercices, chacun ses répétitions et ses charges`}</p>
            <div className="flex gap-2">
              {!r.mine && r.status === 'pending' && (
                <>
                  <button type="button" disabled={!!busy} onClick={() => act(duo.accept, r, 'Accepté : la séance à deux est dans ton Coach ce jour-là.')} data-testid="duo-accept" className="notice-btn flex-1 disabled:opacity-40">{busy === r.id ? '…' : 'Accepter'}</button>
                  <button type="button" disabled={!!busy} onClick={() => act(duo.decline, r, 'Invitation refusée.')} data-testid="duo-decline" className="notice-btn notice-no flex-1 disabled:opacity-40">Refuser</button>
                </>
              )}
              {(r.mine || r.status === 'accepted') && (
                <button type="button" disabled={!!busy} onClick={() => act(duo.cancel, r, 'Séance à deux annulée.')} data-testid="duo-cancel" className="notice-btn notice-no disabled:opacity-40">Annuler</button>
              )}
            </div>
          </section>
        );
      })}
      {msg && <p className={`text-xs font-bold ${msg.ok ? 'text-emerald-300' : 'text-rose-300'}`} data-testid="duo-msg">{msg.text}</p>}
    </div>
  );
}

/** Écran Séance : une demande reçue = UNE ligne (la page ne doit pas défiler) ; « Voir » ouvre la demande entière. */
export function DuoNotice({ duo }) {
  const [open, setOpen] = useState(false);
  const change = duo && duo.available && (duo.changes || [])[0];
  const first = change || (duo && duo.available && duo.incoming[0]);
  if (!first && !open) return null;
  return (
    <>
      {first && (
        <section className="notice" data-tone="todo" data-testid="duo-notice">
          <span className="notice-t">{change ? `${nameOf(first)} veut modifier votre séance à deux` : `${nameOf(first)} t’invite à une séance à deux`}</span>
          <button type="button" onClick={() => setOpen(true)} data-testid="duo-notice-open" className="notice-btn">Voir</button>
        </section>
      )}
      {open && createPortal(
        <div className="fixed inset-0 z-50 bg-black/80 overflow-y-auto" onClick={() => setOpen(false)} data-testid="duo-window">
          <div className="min-h-full flex items-center justify-center p-3">
            <div className="w-full max-w-md space-y-2" role="dialog" aria-label="Séance à deux" onClick={e => e.stopPropagation()}>
              <DuoCards duo={duo} compact />
              <button type="button" onClick={() => setOpen(false)} data-testid="duo-window-close" style={{ background: '#1c1d1e' }} className="tap-free w-full py-3 rounded-xl bg-slate-800 border border-slate-600 text-sm font-bold text-slate-100">Fermer</button>
            </div>
          </div>
        </div>, document.body)}
    </>
  );
}

/** Ce qui change entre deux plans : ajouts, retraits, séries, ordre. */
function DuoDiff({ from, to }) {
  const s = n => `${n} série${n > 1 ? 's' : ''}`;
  return (
    <ul className="text-xs font-bold space-y-0.5" data-testid="duo-diff">
      {duoDiff(from, to).map((d, i) => (
        <li key={i} className={d.t === 'add' ? 'text-emerald-300' : d.t === 'del' ? 'text-rose-300' : 'text-slate-200'}>
          {d.t === 'add' ? `+ ${d.name}, ${s(d.sets)}` : d.t === 'del' ? `− ${d.name}` : d.t === 'sets' ? `${d.name} : ${d.was} → ${s(d.sets)}` : 'Ordre des exercices changé'}
        </li>
      ))}
    </ul>
  );
}

/** Dans ma prochaine séance (4.99) : ma version n'est plus celle de l'autre → l'envoyer, attendre sa réponse, ou revenir. */
export function DuoChange({ duo, gameState, session, onReset }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!duo || !duo.available || !session || !session.duo) return null;
  const row = duo.accepted.find(r => r.id === session.duo.id);
  const mine = row && duoPlanFrom(gameState, session, row.plan);
  if (!mine) return null;
  const changed = !sameDuo(mine.plan, row.plan);
  const waiting = row.change_state === 'pending' && row.change_mine;
  const theirs = row.change_state === 'pending' && !row.change_mine;
  if (!changed && !waiting && !mine.alone.length) return null;
  const who = nameOf(row);
  const sent = waiting && sameDuo(mine.plan, row.change);
  const refused = row.change_state === 'refused' && row.change_mine;
  const go = async fn => { setBusy(true); setErr(''); const r = await fn(); setBusy(false); if (!r.ok) setErr(r.message); };
  return (
    <section className="notice notice-col" data-tone={sent ? undefined : 'todo'} data-testid="duo-change">
      <p className="text-sm font-black text-white leading-tight">
        {sent ? `Envoyé à ${who} : en attente de sa réponse` : refused ? `${who} préfère garder la séance d’avant` : changed ? `Ta séance n’est plus la même que celle de ${who}` : `Séance à deux avec ${who}`}
      </p>
      {changed && <DuoDiff from={row.plan} to={mine.plan} />}
      {mine.alone.length > 0 && <p className="text-[11px] text-slate-300">Seulement pour toi (pas partageable) : {mine.alone.join(', ')}.</p>}
      {theirs && <p className="text-[11px] text-slate-300">{who} t’a aussi proposé une version : réponds-lui, ou envoie la tienne à la place.</p>}
      <div className="flex gap-2">
        {changed && !sent && <button type="button" disabled={busy} onClick={() => go(() => duo.propose(row, mine.plan))} data-testid="duo-change-send" className="notice-btn flex-1 disabled:opacity-40">{busy ? '…' : waiting || refused ? 'Envoyer cette version' : `Envoyer à ${who}`}</button>}
        {waiting && <button type="button" disabled={busy} onClick={() => go(() => duo.refuseChange(row))} data-testid="duo-change-withdraw" className="notice-btn notice-no disabled:opacity-40">Retirer ma demande</button>}
        {changed && !waiting && <button type="button" disabled={busy} onClick={onReset} data-testid="duo-change-reset" className="notice-btn notice-no">Séance commune</button>}
      </div>
      {err && <p className="text-xs font-bold text-rose-300" data-testid="duo-change-err">{err}</p>}
    </section>
  );
}

/** Inviter un ami : jour (aujourd'hui + 13 jours) et thème. */
export function DuoInvite({ duo, friend }) {
  const today = getTodayISODate();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(addDaysISO(today, 1));
  const [theme, setTheme] = useState('auto');
  const [minutes, setMinutes] = useState(0);
  const [state, setState] = useState(null);
  if (!duo || !duo.available || !friend) return null;
  if (!open) {
    return (
      <div className="space-y-1">
        <button type="button" onClick={() => { setOpen(true); setState(null); }} data-testid="duo-open" className="w-full py-2 rounded-xl bg-sky-600 text-white text-sm font-black">🤝 Séance à deux</button>
        {state && state.ok && <p className="text-xs font-bold text-emerald-300" data-testid="duo-invite-msg">{state.text}</p>}
      </div>
    );
  }
  const days = Array.from({ length: 14 }, (_, i) => addDaysISO(today, i));
  const send = async () => {
    setState({ busy: true });
    const r = await duo.invite(friend.user_id, date, theme, minutes);
    setState(r.ok ? { ok: true, text: 'Invitation envoyée : la séance s’ajoutera chez vous deux dès qu’il aura accepté.' } : { ok: false, text: r.message });
    if (r.ok) setOpen(false);
  };
  return (
    <div className="rounded-xl border border-sky-400/50 bg-slate-950 p-3 space-y-2" data-testid="duo-invite">
      <p className="text-sm font-black text-white">Séance à deux</p>
      <p className="text-[11px] text-slate-400">Une séance qui sert vos deux objectifs : mêmes exercices et même repos, chacun ses répétitions et ses charges. Partagé avec ton ami : tes exercices possibles et les répétitions que tu vises, ceux à éviter à cause d’une douleur signalée, les exercices et muscles liés à tes objectifs, ta durée habituelle, ton niveau, salle ou maison et ton matériel. Jamais tes charges, ton historique ni ton poids.</p>
      <label className="block text-xs text-slate-300">Jour
        <select value={date} onChange={e => setDate(e.target.value)} data-testid="duo-date" className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white">
          {days.map(d => <option key={d} value={d}>{d === today ? 'Aujourd’hui' : formatDayFr(d)}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-1.5">
        {DUO_THEMES.map(t => (
          <button key={t.id} type="button" onClick={() => setTheme(t.id)} aria-pressed={theme === t.id} data-testid={`duo-theme-${t.id}`}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${theme === t.id ? 'bg-sky-600 border-sky-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'}`}>{t.label}</button>
        ))}
      </div>
      <label className="block text-xs text-slate-300">Durée
        <select value={minutes} onChange={e => setMinutes(Number(e.target.value))} data-testid="duo-minutes" className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white">
          {DUO_MINUTES.map(n => <option key={n} value={n}>{n ? `${n} min` : 'Moyenne de vos durées habituelles'}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="flex-1 py-2 rounded-lg bg-slate-800 text-xs font-bold text-slate-200">Fermer</button>
        <button type="button" onClick={send} disabled={state && state.busy} data-testid="duo-send" className="flex-1 py-2 rounded-lg bg-sky-600 text-xs font-black text-white disabled:opacity-40">{state && state.busy ? 'Envoi…' : 'Inviter'}</button>
      </div>
      {state && state.text && <p className={`text-xs font-bold ${state.ok ? 'text-emerald-300' : 'text-rose-300'}`} data-testid="duo-invite-msg">{state.text}</p>}
    </div>
  );
}
