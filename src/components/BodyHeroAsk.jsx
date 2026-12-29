import { useState } from 'react';
import { BottomCard, CardButton } from './BottomCard';
import { BodyPic } from './ExoPic';

// 4.80 (Gabin) : personnage terminé → « le montrer sur l'accueil ? », avec « Ne plus me demander »
export function BodyHeroAsk({ onAnswer }) {
  const [never, setNever] = useState(false);
  return (
    <BottomCard rank={3} onClose={() => onAnswer(false, never)} closeLabel="Pas maintenant" testId="body-hero-ask"
      icon={<BodyPic main={['Pectoraux', 'Épaules']} side="front" className="h-16" />} title="Ton personnage sur l’accueil ?"
      action={<CardButton onClick={() => onAnswer(true, never)} data-testid="body-hero-yes">Activer</CardButton>}
      extra={(
        <label className="mt-2 flex items-center gap-2 text-xs font-bold text-slate-300">
          <input type="checkbox" checked={never} onChange={e => setNever(e.target.checked)} data-testid="body-hero-never" className="w-5 h-5" />Ne plus me demander
        </label>
      )}>
      <p className="text-xs text-slate-300 mt-0.5">Il montre les muscles de ta séance.</p>
    </BottomCard>
  );
}
