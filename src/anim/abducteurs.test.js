import { describe, expect, it } from 'vitest';
import { ALL_SCENES } from './registry';
import { musclesOf } from './muscles';

// 5.2.1 (signalé par Gabin) : la machine à abducteurs colorait les cuisses, on croyait voir les adducteurs.
const E = id => ALL_SCENES.find(s => s.id === id);

describe('abducteurs et adducteurs', () => {
  it('ne colorent pas les mêmes muscles', () => {
    const abd = musclesOf('Abducteurs, fessiers (sur le côté)').map(m => m.z);
    const add = musclesOf('Adducteurs (intérieur des cuisses)').map(m => m.z);
    expect(abd).toEqual(['abductors', 'glutes']);
    expect(add[0]).toBe('adductors');
    expect(abd).not.toContain('quads');
  });
  it('abducteurs : vue de dos, genoux qui s’écartent, coussins à l’extérieur ; adducteurs : l’inverse', () => {
    const abd = E('fp_abductors'); const add = E('fp_adductors');
    expect(abd.scene.back).toBe(true);
    expect(abd.alts[0].scene.back).toBe(false);
    for (const s of [abd.scene, abd.alts[0].scene]) {
      expect(s.keys[1].knee[0]).toBeGreaterThan(s.keys[0].knee[0]);
      expect(s.follow[0].lat).toBeGreaterThan(0);
    }
    expect(add.scene.keys[1].knee[0]).toBeLessThan(add.scene.keys[0].knee[0]);
    expect(add.scene.follow[0].lat).toBeLessThan(0);
  });
});
