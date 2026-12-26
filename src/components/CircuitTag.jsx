import React from 'react';
import { Art } from './Art';
import { circuitText } from '../lib/circuit';

/** Bandeau d'un circuit (4.70) : « Circuit 5 tours : Pompes + Tractions + Dips » (aperçu de la dictée, Journal). */
export function CircuitTag({ group }) {
  return (
    <p className="text-xs font-bold text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2" data-testid="circuit-tag">
      <Art name="repeat" size={15} /><strong>{circuitText(group)}</strong> : {group.names.join(' + ')}
    </p>
  );
}
