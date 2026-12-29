import { Art } from './Art';
import { BottomCard, CardButton } from './BottomCard';
import { useEffect, useState } from 'react';

// « Nouvelle version disponible » : s'affiche quand lib/updateCheck.js détecte une mise à jour (événement rondoufit-update,
// ou window.__r2fUpdate si elle a été trouvée avant l'affichage). `detail` = la note de la nouvelle version (version.json).
// Glisser la carte (ou ✕) la réduit en une petite pastille qui reste visible en haut de l'écran, même en faisant défiler la page.
export function UpdateBanner() {
  const [note, setNote] = useState(() => (typeof window !== 'undefined' && window.__r2fUpdate) || null);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const h = e => { setNote(e.detail || {}); setSmall(false); };
    window.addEventListener('rondoufit-update', h);
    if (window.__r2fUpdate) setNote(window.__r2fUpdate);
    return () => window.removeEventListener('rondoufit-update', h);
  }, []);
  if (!note) return null;
  if (small) {
    return (
      <button
        type="button"
        onClick={() => setSmall(false)}
        className="fixed top-2 right-2 z-[90] px-3 py-1.5 rounded-full bg-emerald-500 text-slate-950 text-xs font-black shadow-xl"
        data-testid="update-pill"
      >
        ⬆ Mise à jour à faire
      </button>
    );
  }
  return (
    <BottomCard rank={4} testId="update-banner" icon={<Art name="sparkle" size={28} bare />} title="Une nouvelle version est disponible" closeLabel="Plus tard" onClose={() => setSmall(true)}
      action={<CardButton onClick={() => window.location.reload()}>Rafraîchir</CardButton>}>
      {note.title && <p className="text-xs text-slate-300 mt-0.5 line-clamp-3">{note.version ? `${note.version} : ` : ''}{note.title}</p>}
    </BottomCard>
  );
}
