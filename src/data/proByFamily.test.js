import { describe, it, expect } from 'vitest';
import { FAMILIES, INFO_FAMILY } from '../anim/info.js';
import { PRO_BY_FAMILY } from './proByFamily.js';
import { PRO_IDS, proInfo } from './proMuscles.js';
import { EXERCISE_CATALOG } from './catalog.js';
import { fineGroupOf } from './muscles.js';

// Exceptions assumées : le mode avancé range les abducteurs machine dans « Hanches » (seule portion : adducteurs),
// alors que l'anatomie dit moyen fessier (parent « Fessiers »). On garde l'anatomie.
const EXCEPTIONS = new Set([]); // 4.66 : le moyen fessier est rangé sous « Hanches » (abducteurs), plus d'exception

describe('PRO_BY_FAMILY (mode Pro)', () => {
  it('a une entrée pour chaque famille, et aucune en trop', () => {
    const fam = Object.keys(FAMILIES).sort();
    const pro = Object.keys(PRO_BY_FAMILY).sort();
    expect(pro.filter(k => !fam.includes(k))).toEqual([]);
    expect(fam.filter(k => !pro.includes(k))).toEqual([]);
  });

  it('valeurs 1 ou 0.5, ids connus, au moins un 1, bornes de nombre', () => {
    for (const [fam, row] of Object.entries(PRO_BY_FAMILY)) {
      const vals = Object.entries(row);
      for (const [id, v] of vals) {
        expect(PRO_IDS.has(id), `${fam}: id inconnu ${id}`).toBe(true);
        expect([1, 0.5], `${fam}.${id}`).toContain(v);
      }
      const main = vals.filter(([, v]) => v === 1).length;
      const sec = vals.filter(([, v]) => v === 0.5).length;
      expect(main, `${fam}: aucune portion principale`).toBeGreaterThanOrEqual(1);
      expect(main, `${fam}: trop de portions principales`).toBeLessThanOrEqual(3);
      expect(sec, `${fam}: trop de secondaires`).toBeLessThanOrEqual(4);
    }
  });

  it('couvre le muscle principal du mode avancé de chaque exercice de musculation', () => {
    const bad = [];
    for (const ex of EXERCISE_CATALOG) {
      if (ex.type !== 'strength') continue;
      const fam = INFO_FAMILY[ex.id || ex.catalogId];
      if (!fam || !PRO_BY_FAMILY[fam] || EXCEPTIONS.has(ex.id || ex.catalogId)) continue;
      const parent = fineGroupOf({ catalogId: ex.id || ex.catalogId, name: ex.name, category: ex.category, type: ex.type });
      const ok = Object.entries(PRO_BY_FAMILY[fam]).some(([id, v]) => v === 1 && proInfo(id).parent === parent);
      if (!ok) bad.push(`${ex.id || ex.catalogId} (${fam}) : avancé = ${parent}`);
    }
    expect(bad).toEqual([]);
  });
});
