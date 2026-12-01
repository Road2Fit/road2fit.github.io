// 4.60.4 (Gabin : « soulevé roumain : la barre ne reste pas collée aux jambes, et l'angle des jambes rend l'équilibre
// impossible ») : à chaque image, la barre (poignets) touche le devant des jambes et le genou ne passe jamais derrière
// la cheville.
import { describe, expect, it } from 'vitest';
import { poseAt, solvePose } from './skeleton';
import { deadlift } from './scenes-legs';

const segDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};

describe('soulevé de terre roumain', () => {
  it('barre collée aux jambes, genou au-dessus du pied, à chaque image', () => {
    const s = deadlift({ kind: 'rdl' });
    for (let i = 0; i <= 40; i++) {
      const j = solvePose(poseAt(s.keys, i / 40));
      const d = Math.min(segDist(j.wrist, j.hip, j.knee), segDist(j.wrist, j.knee, j.ankle));
      expect(d, `image ${i}`).toBeLessThanOrEqual(8); // rayon de la jambe (4 à 6) + barre
      expect(j.knee[0], `image ${i}`).toBeGreaterThanOrEqual(j.ankle[0]); // jamais derrière la cheville
      expect(j.hip[0], `image ${i}`).toBeLessThan(j.ankle[0] + 1); // hanches en arrière (ou au-dessus) du pied
    }
    // en bas : vraie flexion de hanche (buste penché) et barre au niveau des genoux
    const b = solvePose(poseAt(s.keys, 1));
    expect(b.hip[0]).toBeLessThan(b.ankle[0] - 15);
    expect(b.wrist[1]).toBeGreaterThan(b.knee[1] - 15);
  });
});
