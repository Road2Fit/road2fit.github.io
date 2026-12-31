import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Art } from './Art';
import { X } from '../icons';
import { machineParts, machineValues, shortPart, stepValue } from '../data/machines';

// Réglages de la machine (5.2, demande de Gabin) : notés la première fois, relus d'un coup d'œil en s'installant.

function Sheet({ quest, onSave, onClose }) {
  const parts = machineParts(quest) || [];
  const [rows, setRows] = useState(() => {
    const got = machineValues(quest);
    return [...parts.map(p => ({ ...p, value: (got.find(g => g.id === p.id) || {}).value || '' })),
      ...got.filter(g => !parts.some(p => p.id === g.id)).map(g => ({ ...g, own: true }))];
  });
  const set = (id, patch) => setRows(rs => rs.map(r => (r.id === id ? { ...r, ...patch } : r)));
  const save = list => { onSave(list); onClose(); };
  const field = 'rounded-xl bg-slate-950 border border-slate-700 text-white';
  return createPortal(
    <div className="fixed inset-0 z-[85] bg-slate-950/80 flex items-end sm:items-center" onClick={onClose} style={{ margin: 0 }}>
      <div className="w-full max-w-md mx-auto max-h-[90dvh] overflow-y-auto bg-slate-900 border-t border-slate-700 rounded-t-3xl sm:rounded-3xl p-4 pb-6 space-y-3" onClick={e => e.stopPropagation()} role="dialog" aria-label="Réglages de la machine" data-testid="machine-sheet">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="disp text-3xl leading-none text-white">Réglages machine</h3>
            <p className="mt-1 text-sm text-slate-300">{quest.name} · note le numéro ou la lettre du cran</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="w-11 h-11 shrink-0 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center"><X className="w-5 h-5" /></button>
        </div>
        {rows.map(r => (
          <div key={r.id} className="flex items-center gap-2" data-testid="machine-row">
            {r.own
              ? <input type="text" value={r.label} maxLength={30} placeholder="Nom du réglage" aria-label="Nom du réglage" onChange={e => set(r.id, { label: e.target.value })} className={`${field} flex-1 min-w-0 h-11 px-3 text-sm font-bold`} />
              : <span className="flex-1 min-w-0 text-base font-bold text-white leading-tight">{r.label}</span>}
            <button type="button" onClick={() => set(r.id, { value: stepValue(r.value, -1) })} aria-label={`${r.label || 'Réglage'} : un cran de moins`} className="w-11 h-11 shrink-0 rounded-xl bg-slate-800 text-white text-2xl font-black">−</button>
            <input type="text" value={r.value} maxLength={16} placeholder="–" aria-label={r.label || 'Valeur'} data-testid={`machine-${r.id}`} onFocus={e => e.target.select()} onChange={e => set(r.id, { value: e.target.value })} className={`${field} disp w-16 h-11 text-center text-2xl`} />
            <button type="button" onClick={() => set(r.id, { value: stepValue(r.value, 1) })} aria-label={`${r.label || 'Réglage'} : un cran de plus`} className="w-11 h-11 shrink-0 rounded-xl bg-slate-800 text-white text-2xl font-black">+</button>
          </div>
        ))}
        <button type="button" onClick={() => setRows(rs => [...rs, { id: `r_${Date.now()}_${rs.length}`, label: '', value: '', own: true }])} className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-100 text-sm font-bold" data-testid="machine-add">+ Autre réglage</button>
        <button type="button" onClick={() => save(rows)} data-hero data-key className="w-full py-3.5 rounded-2xl bg-pink-600 text-white text-xl font-black" data-testid="machine-save">Enregistrer</button>
        {!Array.isArray(quest.machine) && <button type="button" onClick={() => save([])} className="w-full py-1 text-sm font-bold text-slate-400" data-testid="machine-none">Rien à régler sur ma machine</button>}
      </div>
    </div>,
    document.body,
  );
}

/** Ligne à toucher : les réglages notés, ou l'invitation à les noter. `quiet` : rien si la personne a dit « rien à régler ». */
export function MachineSettings({ quest, onSave, quiet = false, className = '' }) {
  const [open, setOpen] = useState(false);
  if (!quest || !onSave || !machineParts(quest)) return null;
  const got = machineValues(quest);
  if (quiet && !got.length && Array.isArray(quest.machine)) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid="machine-open" data-set={got.length ? '1' : undefined} className={`machine-bar ${className}`}
        aria-label={got.length ? `Réglages de la machine : ${got.map(x => `${x.label} ${x.value}`).join(', ')}. Modifier` : 'Noter les réglages de la machine'}>
        <Art name="gear" size={20} bare />
        {got.length
          ? <span className="machine-list">{got.map(x => <span key={x.id}>{shortPart(x.label)} <b className="disp">{x.value}</b></span>)}</span>
          : <span className="machine-list"><span>{quest.machine ? 'Réglages de la machine' : 'Note les réglages de ta machine'}</span></span>}
        <Art name="pencil" size={16} bare />
      </button>
      {open && <Sheet quest={quest} onSave={onSave} onClose={() => setOpen(false)} />}
    </>
  );
}
