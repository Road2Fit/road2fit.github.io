import { describe, expect, it } from 'vitest';
import { FINE_GROUPS } from '../data/muscles';
import { muscleNames } from './muscleNames';

describe('noms des muscles sous le grand rond', () => {
  it('court, dans l’ordre, regroupé seulement s’il y en a trop', () => {
    expect(muscleNames(['Pectoraux', 'Dos', 'Épaules', 'Biceps'])).toEqual(['Pecs', 'Dos', 'Épaules', 'Biceps']);
    expect(muscleNames(['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps'])).toEqual(['Pecs', 'Dos', 'Épaules', 'Bras']);
    expect(muscleNames(['Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Mollets'])).toEqual(['Cuisses', 'Ischios', 'Fessiers', 'Mollets']);
  });
  it('tous les muscles à la fois : aucun oublié, 6 noms au plus', () => {
    const all = muscleNames(FINE_GROUPS.map(g => g.id));
    expect(all).toEqual(['Pecs', 'Dos', 'Épaules', 'Jambes', 'Bras', 'Abdos']);
    expect(muscleNames([])).toEqual([]);
  });
});
