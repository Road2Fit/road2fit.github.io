import React from 'react';
import { Art } from './Art';
import { circuitText } from '../lib/circuit';

/** Bandeau d'un circuit (4.70) : « Circuit 5 tours : Pompes + Tractions + Dips » (aperçu de la dictée, Journal). */
export function CircuitTag({ group }) {
  return (
    <p className="notice notice-txt" data-testid="circuit-tag">
      <Art name="repeat" size={15} /><strong>{circuitText(group)}</strong> : {group.names.join(' + ')}
    </p>
  );
}
