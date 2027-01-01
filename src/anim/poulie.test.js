// 5.4 (demande de Gabin : « les exercices à la poulie, il faut vraiment qu'ils soient bien présentés »).
import { describe, expect, it } from 'vitest';
import { ALL_SCENES } from './registry';
import { poseAt, solvePose } from './skeleton';

const E = id => ALL_SCENES.find(e => e.id === id);
const cabled = sc => (sc.follow || []).some(f => f.k === 'cable' || (f.k === 'hbar' && f.cable));
const views = e => [e.scene, ...e.alts.map(a => a.scene)];
const ids = ALL_SCENES.filter(e => views(e).some(cabled) && e.id !== 'fp_belt_squat').map(e => e.id);

describe('exercices à la poulie', () => {
  it('on en contrôle bien plus de 50', () => {
    expect(ids.length).toBeGreaterThan(50);
  });
  it('la vue principale montre le câble, sauf le tirage horizontal large (câble caché par le corps, visible de côté)', () => {
    expect(ids.filter(id => !cabled(E(id).scene))).toEqual(['x_row_seated_wide']);
  });
  it('tirages verticaux et crunch : la personne est FACE à la pile', () => {
    for (const id of ['lat_pulldown', 'fp_close_pulldown', 'x_pulldown_wide', 'x_pulldown_neutral', 'x_pulldown_single', 'cable_crunch']) {
      const sc = views(E(id)).find(v => !v.view);
      const stack = sc.equip.find(q => q.k === 'stack');
      expect(stack.x, id).toBeGreaterThan(solvePose(poseAt(sc.keys, 0)).hip[0] + 30);
    }
  });
  it('tirages : une vue de dos ; développés, Pallof et rotation externe : une vue de dessus', () => {
    for (const id of ['lat_pulldown', 'fp_close_pulldown', 'x_pulldown_wide', 'x_pulldown_neutral', 'x_pulldown_single', 'fp_seated_row', 'x_row_seated_wide', 'x_cable_ext_rotation_90']) expect(views(E(id)).some(v => v.back), id).toBe(true);
    for (const id of ['x_cable_press_stand', 'x_cable_press_single', 'x_cable_press_seated', 'fp_pallof', 'fp_ext_rotation']) expect(views(E(id)).some(v => v.view === 'top'), id).toBe(true);
  });
  it('tirage menton : les coudes ne dépassent pas les épaules', () => {
    for (const id of ['fp_upright_row', 'x_cable_upright_row']) {
      const sc = views(E(id)).find(v => !v.view);
      for (let i = 0; i <= 20; i++) { const j = solvePose(poseAt(sc.keys, i / 20)); expect(j.elbow[1], id).toBeGreaterThanOrEqual(j.shoulder[1] - 1); }
    }
  });
});
