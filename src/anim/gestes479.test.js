// 4.79 : les 4 exercices qui restaient de profil s'ouvrent de face, et le geste y est visible.
import { describe, expect, it } from 'vitest';
import { FACES } from './lib/faces';
import { poseAt } from './skeleton';

const at = (id, t) => poseAt(FACES[id].scene.keys, t);
const range = (id, k) => { const v = Array.from({ length: 41 }, (_, i) => at(id, i / 40)[k] || 0); return [Math.min(...v), Math.max(...v)]; };

describe('vues de face 4.79', () => {
  it('curl Zottman : paumes vers le haut en montant, vers le bas en descendant', () => {
    const [a, b] = range('x_curl_zottman', 'turn');
    expect(a).toBeLessThan(5); expect(b).toBeGreaterThan(175);
  });
  it('cheville : la plante du pied passe de l’intérieur à l’extérieur', () => {
    const [a, b] = range('x_mob_ankle_eversion', 'evert');
    expect(a).toBeLessThan(-15); expect(b).toBeGreaterThan(10);
  });
  it('à quatre pattes : le buste tourne des deux côtés', () => {
    for (const id of ['x_mob_quad_rotation', 'x_mob_needle']) {
      const [a, b] = range(id, 'lean');
      expect(a, id).toBeLessThan(-40); expect(b, id).toBeGreaterThan(15);
    }
  });
});
